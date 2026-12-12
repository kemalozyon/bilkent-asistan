"""Sync orkestrasyonu: `bilkent sync`, `bilkent brief --notify` ve launchd aynı yolu kullanır.

Kilit (tek sync), kaynak connector'ları ve sync sonrası bildirim burada. Ekrana
bir şey basmaz; sonucu `SyncOutcome` olarak döner, arayüz kendisi anlatır.
"""

from __future__ import annotations

import logging
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import httpx

from bilkent_asistan.config import Settings, ensure_home
from bilkent_asistan.connectors.base import SyncContext, SyncResult
from bilkent_asistan.connectors.mail import ImapFactory, MailConnector
from bilkent_asistan.connectors.moodle import MoodleConnector
from bilkent_asistan.connectors.stars import StarsConnector
from bilkent_asistan.connectors.stars_auto import can_attempt
from bilkent_asistan.connectors.stars_client import make_stars_http_client
from bilkent_asistan.connectors.stars_session import (
    STARS_LOGIN_AT,
    STARS_LOGIN_NEEDED,
    STARS_LOGIN_NOTIFIED,
    LoginError,
    StarsSession,
    has_state,
)
from bilkent_asistan.notify import Notifier, notify_changes
from bilkent_asistan.scheduling.lock import sync_lock
from bilkent_asistan.secrets import IMAP_PASSWORD, SecretStore
from bilkent_asistan.services.drafts import pending_server_drafts, push_draft
from bilkent_asistan.services.mail_tasks import scan_mails
from bilkent_asistan.services.moodle_syllabus import refresh_syllabi
from bilkent_asistan.services.syllabus_rules import RuleSet, model_rules, parse_rules
from bilkent_asistan.services.triage import run_rules, run_triage
from bilkent_asistan.store import read
from bilkent_asistan.store.db import connect
from bilkent_asistan.store.repo import Store
from bilkent_asistan.timeutil import Clock, from_iso, to_iso, utc_now

log = logging.getLogger(__name__)

# STARS verisi bundan yeniyse yeniden okunmaz (aynı oturumda tekrar tekrar istek atılmasın).
STARS_MIN_AGE = timedelta(minutes=30)
# "STARS girişi gerekli" bildirimi yalnızca veri bundan eskiyse (oturum her gün bittiği için).
STARS_NOTIFY_AFTER = timedelta(days=3)
STARS_AUTO_BG_DAY = "stars_auto_bg_day"   # arka planın otomatik girişi denediği yerel gün

AutoLogin = Callable[[Store], None]


@dataclass
class SyncOutcome:
    locked: bool = False                                     # başka bir sync sürüyordu, hiçbir şey yapılmadı
    results: dict[str, SyncResult] = field(default_factory=dict)
    problems: dict[str, str] = field(default_factory=dict)  # kaynak → kod (ör. no_token)
    skipped: dict[str, str] = field(default_factory=dict)   # kaynak → neden (fresh, no_session, ...)
    notified: int = 0
    auto_login_failure: str | None = None                   # M2b denendi ama olmadı (kod)

    @property
    def ok(self) -> bool:
        return not self.locked and not self.problems and all(r.ok for r in self.results.values())


def run_sync(settings: Settings, *, secrets: SecretStore, http_factory: Callable[[], httpx.Client],
             notifier: Notifier | None = None, clock: Clock = utc_now, moodle: bool = True,
             stars: str = "auto", background: bool = False,
             stars_http_factory: Callable[[httpx.Cookies | None], httpx.Client] = make_stars_http_client,
             auto_login: AutoLogin | None = None, mail: bool = True,
             imap_factory: ImapFactory | None = None, gate: bool = False) -> SyncOutcome:
    """Kilidi alır, kaynakları sync eder; `notifier` verilirse önemli değişiklikleri bildirir.

    `stars`: "auto" (kayıtlı oturum varsa, giriş gerekli işaretli değilse ve veri yeterince
    eskiyse), "force" (`bilkent stars sync`: her koşulda dener), "off". STARS oturumu bir saatten
    kısa sürdüğü için "auto" yalnızca son girişin üzerinden `[stars] session_minutes` geçmediyse
    okur; geçtiyse istek atmaz. Giriş yalnızca `auto_login` verilmişse ve otomatik giriş açıksa
    yapılır (M2b; elle denemede sınır yok, arka planda günde 1; STARS şifreyi reddederse durur); başarısız giriş tekrarlanmaz.

    `mail`: `[mail] address` ve keychain'de mail şifresi varsa okul maili salt okunur, artımlı okunur
    (M3). Kurulmamışsa sessizce atlanır; mail hatası diğer kaynakları etkilemez.

    `gate`: zamanlayıcının uyanışı (`bilkent sync --background`). Zamanlayıcı sınav günleri için
    `[sync] exam_day_minutes`'ta bir uyanır; sync zamanı gelmediyse (`moodle_due`) hiçbir kaynağa
    istek atılmaz, `skipped["moodle"] = "not_due"` döner.
    """
    if not settings.stars.auto_login:
        auto_login = None
    ensure_home(settings.home)
    out = SyncOutcome()
    with sync_lock(settings.home) as acquired:
        if not acquired:
            out.locked = True
            return out
        store = Store(connect(settings.db_path))
        if gate and moodle and not moodle_due(settings, store, clock()):
            out.skipped["moodle"] = "not_due"
            return out
        if moodle:
            with http_factory() as http:
                connector = MoodleConnector(settings.moodle_base_url, secrets, http)
                if not connector.client.has_token:
                    out.problems["moodle"] = "no_token"
                else:
                    out.results["moodle"] = connector.sync(SyncContext(
                        store=store, clock=clock,
                        me_ids=tuple(x for x in (settings.me.student_id, settings.stars.username) if x),
                        me_names=settings.me.names,
                        after_index=_syllabus_hook(settings, secrets)))

        reason = _stars_skip_reason(settings, store, clock(), stars, background, auto=auto_login is not None)
        if reason is None:
            _sync_stars(settings, store, secrets, out, clock, stars_http_factory, auto_login, background)
        elif stars == "force":
            out.problems["stars"] = reason
        else:
            out.skipped["stars"] = reason

        if mail:
            _sync_mail(settings, store, secrets, out, clock, imap_factory)

        if out.results:
            # Moodle notu STARS kopyasından sonra geldiyse eski STARS olayı yinelenen olarak işaretlenir (madde 1).
            from bilkent_asistan.services.grades import reconcile_grade_events

            with store.transaction():
                reconcile_grade_events(store)

        if notifier is not None and settings.notify.enabled:
            out.notified = notify_changes(store, notifier, clock(), settings.timezone)
            _notify_login_needed(settings, store, notifier, clock())
    return out


# Zamanlayıcı birkaç dakika erken uyanabilir; aralığın bu kadarı eksik olsa da sync zamanı gelmiştir.
DUE_SLACK = timedelta(minutes=5)
# Bu pencerede sınav (ya da açılacak quiz) varsa sync exam_day_minutes'ta bir yapılır.
EXAM_LOOKAHEAD = timedelta(hours=24)
EXAM_LOOKBACK = timedelta(hours=3)


def _syllabus_hook(settings: Settings, secrets: SecretStore) -> Callable[[Store, str, bool], dict[str, int]]:
    """Moodle syllabus'ı sync'te ayrıştırılır. Model ayarlıysa önce model denenir; hata kurallıya düşer."""
    parser: Callable[[str], RuleSet] | None = None
    if settings.llm.model:
        def parser(text: str) -> RuleSet:
            from bilkent_asistan.harness.llm import (
                OpenAICompatModel,
                make_llm_http_client,
            )

            try:
                with make_llm_http_client(settings.llm) as http:
                    return model_rules(OpenAICompatModel(settings.llm, http, secrets), text)
            except Exception:
                log.info("syllabus: model okuyamadı, kurallı ayrıştırıcı")
                return parse_rules(text)

    def hook(store: Store, now: str, baseline: bool) -> dict[str, int]:
        return refresh_syllabi(store, now, baseline=baseline, parser=parser)

    return hook


def exam_soon(store: Store, now: datetime) -> bool:
    lo, hi = to_iso(now - EXAM_LOOKBACK), to_iso(now + EXAM_LOOKAHEAD)
    row = store.conn.execute(
        """SELECT 1 FROM items WHERE removed_at IS NULL AND (
               (kind = 'exam' AND due_at BETWEEN ? AND ?)
            OR (kind = 'quiz' AND COALESCE(opens_at, due_at) BETWEEN ? AND ?)) LIMIT 1""",
        (lo, hi, lo, hi)).fetchone()
    return row is not None


def moodle_due(settings: Settings, store: Store, now: datetime) -> bool:
    """Arka plan sync'inin zamanı geldi mi: son başarılı sync `interval_minutes`'tan eskiyse,
    ya da sınav yaklaşıyorsa `exam_day_minutes`'tan eskiyse."""
    last = read.freshness(store.conn, "moodle").last_ok_at
    if last is None:
        return True
    age = now - from_iso(last)
    if age >= timedelta(minutes=settings.sync.interval_minutes) - DUE_SLACK:
        return True
    minutes = settings.sync.exam_day_minutes
    return bool(minutes) and age >= timedelta(minutes=minutes) - DUE_SLACK and exam_soon(store, now)


def model_triage_enabled(settings: Settings) -> bool:
    """Model süzmesi sync'te çalışsın mı: model ayarlı VE `[mail] model_triage = true` (varsayılan kapalı)."""
    return bool(settings.llm.model) and settings.mail.model_triage


def _model_triage(settings: Settings, store: Store, secrets: SecretStore) -> None:
    from bilkent_asistan.harness.llm import LLMError, OpenAICompatModel, make_llm_http_client

    try:
        with make_llm_http_client(settings.llm) as http:
            out = run_triage(store, OpenAICompatModel(settings.llm, http, secrets), settings.mail.address,
                             settings.me.names)
        if out.model_error:
            log.info("mail süzme: model yarıda kaldı (%s)", out.model_error)
    except LLMError as exc:   # RemoteLLMNotAllowed dahil
        log.info("mail süzme: model çalışmadı (%s); yalnızca kurallar", type(exc).__name__)
        run_rules(store, settings.mail.address, settings.me.names)


def mail_configured(settings: Settings, secrets: SecretStore) -> bool:
    return bool(settings.mail.address) and bool(secrets.get(IMAP_PASSWORD))


def _sync_mail(settings: Settings, store: Store, secrets: SecretStore, out: SyncOutcome, clock: Clock,
               imap_factory: ImapFactory | None) -> None:
    password = secrets.get(IMAP_PASSWORD) if settings.mail.address else None
    if not password or not settings.mail.address:
        return
    connector = MailConnector(settings.mail.address, password, host=settings.mail.imap_host,
                              port=settings.mail.imap_port, imap_factory=imap_factory)
    out.results["mail"] = connector.sync(SyncContext(store=store, clock=clock))
    # Süzme: kurallar her zaman (yerel). Model aşaması yalnızca `[mail] model_triage = true` ise (madde 7);
    # kapalıysa `bilkent mail --triage` ile elle.
    try:
        if model_triage_enabled(settings):
            _model_triage(settings, store, secrets)
        else:
            run_rules(store, settings.mail.address, settings.me.names)
    except Exception:
        log.exception("mail süzme çalışmadı")
    # Hoca maillerinden görev/iptal (kural tabanlı; get_week/list_upcoming/get_schedule kullanır).
    try:
        scan_mails(store, settings.timezone, clock())
    except Exception:
        log.exception("mail görev çıkarma çalışmadı")
    # Sunucuya yazılamamış taslaklar (server_drafts açıksa) yeniden denenir. Gönderme yok.
    push = draft_pusher(settings, store, secrets, imap_factory=imap_factory, clock=clock)
    if push is not None:
        for did in pending_server_drafts(store):
            push(did)


def draft_pusher(settings: Settings, store: Store, secrets: SecretStore, *, imap_factory: ImapFactory | None = None,
                 clock: Clock = utc_now) -> Callable[[int], dict[str, str]] | None:
    """`[mail] server_drafts = true` ve IMAP şifresi varsa taslağı Drafts klasörüne yazan çağrı; yoksa None."""
    from keyring.errors import KeyringError

    if not settings.mail.server_drafts or not settings.mail.address:
        return None
    try:
        password = secrets.get(IMAP_PASSWORD)
    except KeyringError:
        return None
    if not password:
        return None
    address = settings.mail.address

    def push(draft_id: int) -> dict[str, str]:
        status = push_draft(store, draft_id, address=address, password=password, host=settings.mail.imap_host,
                            port=settings.mail.imap_port, folder=settings.mail.drafts_folder, now=clock(),
                            imap_factory=imap_factory)
        return {"server_drafts": status}

    return push


def session_fresh(settings: Settings, store: Store, now: datetime) -> bool:
    """Son giriş `[stars] session_minutes`ten yeni mi ve o zamandan beri bitmiş görülmedi mi?"""
    at = store.get_meta(STARS_LOGIN_AT)
    if not at or not has_state(settings) or store.get_meta(STARS_LOGIN_NEEDED):
        return False
    return now - from_iso(at) < timedelta(minutes=settings.stars.session_minutes)


def _stars_skip_reason(settings: Settings, store: Store, now: datetime, mode: str,
                       background: bool, *, auto: bool = False) -> str | None:
    if mode == "off":
        return "off"
    if not has_state(settings) and not auto:
        return "no_session"
    if mode == "force":
        return None
    if not session_fresh(settings, store, now):
        if not auto:
            return "login_needed" if store.get_meta(STARS_LOGIN_NEEDED) else "session_old"
        return None  # otomatik giriş açık: önce giriş, sonra okuma
    if not is_stale(store, "stars", now, STARS_MIN_AGE):
        return "fresh"
    return None


def _sync_stars(settings: Settings, store: Store, secrets: SecretStore, out: SyncOutcome, clock: Clock,
                http_factory: Callable[[httpx.Cookies | None], httpx.Client], auto_login: AutoLogin | None,
                background: bool) -> None:
    def read_once() -> SyncResult:
        with StarsSession(settings, http_factory) as sess:
            return StarsConnector(sess.client, settings.timezone, settings.stars_dir / "syllabi").sync(SyncContext(store=store, clock=clock))

    tried_auto = False
    if auto_login is not None and not session_fresh(settings, store, clock()):
        tried_auto = True
        failure = _try_auto(settings, store, secrets, clock, auto_login, background)
        if failure is not None:
            out.problems["stars"] = failure
            return
    result = read_once()
    if "session_expired" in result.errors and auto_login is not None and not tried_auto:
        failure = _try_auto(settings, store, secrets, clock, auto_login, background)
        if failure is None:
            result = read_once()
        else:
            out.auto_login_failure = failure
    out.results["stars"] = result
    with store.transaction():
        if "session_expired" in result.errors:
            out.problems["stars"] = "session_expired"
            if not store.get_meta(STARS_LOGIN_NEEDED):
                store.set_meta(STARS_LOGIN_NEEDED, to_iso(clock()))
        else:
            store.conn.execute("DELETE FROM meta WHERE key = ?", (STARS_LOGIN_NEEDED,))


def _try_auto(settings: Settings, store: Store, secrets: SecretStore, clock: Clock, auto_login: AutoLogin,
              background: bool) -> str | None:
    """Otomatik girişi bir kez dener. None: başarılı. Değilse 'auto_<neden>'."""
    now = clock()
    reason = can_attempt(settings, store, secrets, now)
    if reason is not None:
        return f"auto_{reason}"
    if background:
        today = now.astimezone(ZoneInfo(settings.timezone)).date().isoformat()
        if store.get_meta(STARS_AUTO_BG_DAY) == today:
            return "auto_limit"
        with store.transaction():
            store.set_meta(STARS_AUTO_BG_DAY, today)
    try:
        auto_login(store)
    except LoginError as exc:
        log.warning("STARS otomatik giriş başarısız: %s", exc.code)
        with store.transaction():
            if not store.get_meta(STARS_LOGIN_NEEDED):
                store.set_meta(STARS_LOGIN_NEEDED, to_iso(clock()))
        return f"auto_{exc.code}"
    log.info("STARS otomatik giriş başarılı")
    return None


def _notify_login_needed(settings: Settings, store: Store, notifier: Notifier, now: datetime) -> None:
    """STARS verisi 3 günden eskiyse günde en çok bir bildirim. Oturum her gün bittiği için
    yalnızca 'oturum bitti' diye bildirmek her gün çalardı; STARS hiç okunmadıysa da çalmaz."""
    f = read.freshness(store.conn, "stars")
    if f.last_ok_at is None or now - from_iso(f.last_ok_at) <= STARS_NOTIFY_AFTER:
        return
    today = now.astimezone(ZoneInfo(settings.timezone)).date().isoformat()
    if store.get_meta(STARS_LOGIN_NOTIFIED) == today:
        return
    if notifier.send("Bilkent: STARS girişi gerekli",
                     "STARS verisi 3 günden eski; sınav, not ve devam tazelenmiyor — `bilkent stars login`"):
        with store.transaction():
            store.set_meta(STARS_LOGIN_NOTIFIED, today)


def is_stale(store: Store, source: str, now: datetime, max_age: timedelta) -> bool:
    """Kaynağın son başarılı sync'i `max_age`'den eski mi (ya da hiç yok mu)?"""
    f = read.freshness(store.conn, source)
    return f.last_ok_at is None or now - from_iso(f.last_ok_at) > max_age
