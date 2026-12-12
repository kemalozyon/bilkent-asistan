"""`bilkent` komut satırı arayüzü.

Komutlar: setup, doctor, sync, week, course, people, person, search, download, submit,
features, schedule, model, ask.
"""

from __future__ import annotations

import contextlib
import getpass
import json
import logging
import os
import re
import shlex
import shutil
import stat
import subprocess
import sys
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

import httpx
import typer

from bilkent_asistan.config import (
    Settings,
    ensure_home,
    load_settings,
    write_llm_section,
    write_table_keys,
)
from bilkent_asistan.connectors.imap_code import CodeFetcher, ImapCodeError
from bilkent_asistan.connectors.mail import MailConnector
from bilkent_asistan.connectors.moodle import (
    CANDIDATE_FUNCTIONS,
    REQUIRED_FUNCTIONS,
    MoodleAuthError,
    MoodleClient,
    MoodleConnector,
    MoodleError,
    SiteInfo,
    make_http_client,
)
from bilkent_asistan.connectors.moodle_live import (
    MCP_WINDOW_MINUTES,
    LiveError,
    LiveMoodle,
)
from bilkent_asistan.connectors.moodle_people import role_census, role_kind
from bilkent_asistan.connectors.moodle_people_probe import PeopleProbe
from bilkent_asistan.connectors.moodle_probe import Prober
from bilkent_asistan.connectors.moodle_shapes import ShapeCollector
from bilkent_asistan.connectors.moodle_submit import Decision, SubmissionPlan
from bilkent_asistan.connectors.stars import syllabus_filename
from bilkent_asistan.connectors.stars_auto import (
    BAD_PASSWORD,
    attempts_today,
    auto_login,
)
from bilkent_asistan.connectors.stars_client import StarsError, make_stars_http_client
from bilkent_asistan.connectors.stars_parse import semester_code
from bilkent_asistan.connectors.stars_probe import capture_signin_page, run_probe
from bilkent_asistan.connectors.stars_session import (
    STARS_LOGIN_AT,
    STARS_LOGIN_NEEDED,
    LoginError,
    StarsSession,
    cookie_summary,
    delete_state,
    has_state,
    login_manual,
    verify_state,
)
from bilkent_asistan.harness.agent import Agent
from bilkent_asistan.harness.events import Event
from bilkent_asistan.harness.llm import (
    CLOUD_NAME_RE,
    ChatModel,
    LLMError,
    OpenAICompatModel,
    RemoteLLMNotAllowed,
    list_models,
    make_llm_http_client,
    ollama_remote_host,
)
from bilkent_asistan.harness.providers import PROVIDERS, Provider, get_provider
from bilkent_asistan.harness.tools import Level, ToolContext, ToolError
from bilkent_asistan.harness.trace import Tracer
from bilkent_asistan.interfaces.completion import (
    DescribedGroup,
    TopLevelGroup,
    complete_course,
    complete_day,
    complete_provider,
    complete_role,
    complete_semester,
)
from bilkent_asistan.interfaces.render import (
    render_academic,
    render_attendance,
    render_brief,
    render_changes,
    render_course,
    render_download,
    render_exams,
    render_features,
    render_finalise,
    render_freshness,
    render_grade,
    render_grades,
    render_outcome,
    render_overview,
    render_people,
    render_person,
    render_plan,
    render_schedule,
    render_search,
    render_week,
)
from bilkent_asistan.logs import add_file_handler, redact, setup_logging
from bilkent_asistan.notify import Notifier, StampOnlyNotifier, default_notifier
from bilkent_asistan.osutil import copy_to_clipboard
from bilkent_asistan.scheduling import backend as schedule_backend
from bilkent_asistan.scheduling.common import bilkent_executable, is_ephemeral
from bilkent_asistan.secrets import (
    IMAP_PASSWORD,
    MOODLE_TOKEN,
    STARS_PASSWORD,
    KeyringSecretStore,
    SecretStore,
)
from bilkent_asistan.services import mcp_clients
from bilkent_asistan.services.brief import brief_headline, build_brief, model_brief
from bilkent_asistan.services.changes import build_changes
from bilkent_asistan.services.common import freshness_info as source_freshness
from bilkent_asistan.services.common import humanize
from bilkent_asistan.services.course import build_course
from bilkent_asistan.services.drafts import (
    DraftError,
    draft_view,
    get_draft,
    list_drafts,
    model_draft,
    save_draft,
)
from bilkent_asistan.services.drafts import as_text as draft_as_text
from bilkent_asistan.services.features import build_features
from bilkent_asistan.services.files import download_view, outcome_view, plan_view
from bilkent_asistan.services.gpa import GpaError, project_gpa
from bilkent_asistan.services.grades import build_grades
from bilkent_asistan.services.mail import DEFAULT_DAYS as MAIL_DAYS
from bilkent_asistan.services.mail import MAX_DAYS as MAIL_MAX_DAYS
from bilkent_asistan.services.mail import build_mail_detail, build_mail_list
from bilkent_asistan.services.moodle_syllabus import (
    SyllabusError,
    fetch_syllabus_text,
    syllabus_item,
)
from bilkent_asistan.services.people import build_people, build_person, build_search
from bilkent_asistan.services.planning import (
    TargetError,
    build_grade_plan,
    build_ics,
    grade_components,
)
from bilkent_asistan.services.stars import (
    build_academic,
    build_attendance,
    build_exams,
    build_overview,
    build_schedule,
    build_syllabus,
    parse_day,
)
from bilkent_asistan.services.syllabus_weights import (
    ExtractError,
    Extraction,
    model_weights,
    parse_weight_specs,
    parse_weights,
    save_weights,
)
from bilkent_asistan.services.sync import is_stale, run_sync
from bilkent_asistan.services.triage import run_triage
from bilkent_asistan.services.week import build_week
from bilkent_asistan.store import read
from bilkent_asistan.store.db import connect
from bilkent_asistan.store.read import CourseLookupError, CourseRef, resolve_course
from bilkent_asistan.store.repo import Store, extract_course_code
from bilkent_asistan.timeutil import from_iso, to_iso, utc_now
from bilkent_asistan.tools.read import build_registry, freshness_info

# Locals kapalı: bir çökme tracebacki şifre/token değişkenini ekrana basmasın.
app = typer.Typer(
    help="Bilkent Asistan: Moodle, STARS ve okul mailini tek yerde toplayan lokal asistan.",
    epilog=(
        "Örnekler: bilkent week · bilkent program yarın · bilkent exams --course CTIS365 · "
        "bilkent gpa --letters · bilkent ask \"Bu hafta ne var?\"\n\n"
        "Tab tamamlama (zsh): bir kez `bilkent --install-completion`, sonra yeni terminal. "
        "Tab komutları, ders kodlarını, günleri ve dönemleri açıklamalarıyla önerir (yalnızca lokal depodan). "
        "Yetenekler ve veri kaynakları: `bilkent features`."
    ),
    pretty_exceptions_show_locals=False,
    no_args_is_help=True,
    cls=TopLevelGroup,
)

OK = "✓"
FAIL = "✗"
WARN = "!"


# -- testlerin değiştirebildiği bağımlılık noktaları -----------------------

def _secret_store() -> SecretStore:
    return KeyringSecretStore()


def _http_client() -> httpx.Client:
    return make_http_client()


def _notifier() -> Notifier:
    return default_notifier()


def _stars_http(cookies: httpx.Cookies | None) -> httpx.Client:
    return make_stars_http_client(cookies)


def _stars_login(settings: Settings) -> list:
    return login_manual(settings, verify=lambda state: verify_state(settings, state, _stars_http))


def _code_fetcher(settings: Settings, address: str, password: str) -> CodeFetcher:
    return CodeFetcher(address, password, host=settings.mail.imap_host, port=settings.mail.imap_port)


def _stars_auto_login(settings: Settings, store: Store) -> None:
    auto_login(settings, store, _secret_store(),
               fetcher_factory=lambda a, pw: _code_fetcher(settings, a, pw),
               verify=lambda state: verify_state(settings, state, _stars_http))


def _auto_fn(settings: Settings):
    return (lambda store: _stars_auto_login(settings, store)) if settings.stars.auto_login else None


def _getpass(prompt: str) -> str:
    return getpass.getpass(prompt)


def _llm_http_client(settings: Settings) -> httpx.Client:
    return make_llm_http_client(settings.llm)


def _chat_model(settings: Settings, http: httpx.Client) -> ChatModel:
    return OpenAICompatModel(settings.llm, http, _secret_store())


def _echo_keyring_hint() -> None:
    if sys.platform.startswith("linux"):
        typer.echo("  Linux'ta Secret Service gerekir: GNOME Keyring ya da KWallet açık olmalı "
                   "(ör. `sudo apt install gnome-keyring`, sonra oturumu yeniden aç).")


def _is_interactive() -> bool:
    """Onay sorulabilir mi? (WRITE tool'u yalnızca o zaman modele gösterilir.)"""
    return sys.stdin.isatty()


class _CliConfirm:
    """Teslim onayını öğrenciye düz kod sorar; model bu adımı göremez, etkileyemez. Varsayılan: hayır."""

    def __init__(self, tz: str) -> None:
        self.tz = tz

    def confirm_save(self, plan: SubmissionPlan) -> Decision:
        typer.echo("", err=True)
        for line in render_plan(plan_view(plan, utc_now(), self.tz)):
            typer.echo(line, err=True)
        existing = "replace"
        if plan.existing:
            choice = typer.prompt(
                "Teslimdeki mevcut dosyalar ne olsun? [k]oru ve yenileri ekle / [d]eğiştir (eskiler silinir) / "
                "[i]ptal", default="i", err=True).strip().casefold()
            if choice in ("k", "koru"):
                existing = "keep"
            elif choice not in ("d", "değiştir", "degistir"):
                return Decision(False)
        ok = typer.confirm("Moodle'a yüklensin mi?", default=False, err=True)
        return Decision(ok is True, existing)  # type: ignore[arg-type]

    def confirm_finalise(self, plan: SubmissionPlan) -> bool:
        typer.echo("", err=True)
        for line in render_finalise(plan_view(plan, utc_now(), self.tz)):
            typer.echo(line, err=True)
        return typer.confirm("Notlandırmaya gönderilsin mi? Bu adım geri alınamaz.", default=False,
                             err=True) is True


# -- komutlar -------------------------------------------------------------

@app.callback()
def main(debug: bool = typer.Option(False, "--debug", help="Ayrıntılı (maskelenmiş) log.")) -> None:
    setup_logging(logging.DEBUG if debug else logging.WARNING)


@app.command()
def setup() -> None:
    """Moodle token'ını bir kez alır ve OS keychain'e kaydeder. Şifre saklanmaz."""
    settings = load_settings()
    ensure_home(settings.home)
    store = _secret_store()

    if not store.is_secure():
        typer.echo(f"{FAIL} Güvenli bir keychain bulunamadı ({store.backend_name()}); token kaydedilmedi.")
        _echo_keyring_hint()
        raise typer.Exit(1)

    if store.get(MOODLE_TOKEN) and not typer.confirm(
        "Kayıtlı bir Moodle token'ı var. Yenisiyle değiştirilsin mi?", default=False
    ):
        typer.echo("Değişiklik yapılmadı.")
        raise typer.Exit(0)

    typer.echo(f"Moodle: {settings.moodle_base_url}")
    username = typer.prompt("Moodle kullanıcı adı").strip()
    password = _getpass("Moodle şifresi (ekranda görünmez): ")
    if not username or not password:
        typer.echo(f"{FAIL} Kullanıcı adı ve şifre boş olamaz.")
        raise typer.Exit(1)

    with _http_client() as http:
        client = MoodleClient(settings.moodle_base_url, http)
        try:
            token = client.fetch_token(username, password)
        except MoodleAuthError as exc:
            typer.echo(f"{FAIL} Token alınamadı: {exc.safe_message} [{exc.errorcode}]")
            raise typer.Exit(1) from None
        except MoodleError as exc:
            typer.echo(f"{FAIL} {exc.safe_message}")
            raise typer.Exit(1) from None
        finally:
            del password

        store.set(MOODLE_TOKEN, token)
        del token
        typer.echo(f"{OK} Token keychain'e kaydedildi ({store.backend_name()}).")

        try:
            info = client.get_site_info()
        except MoodleError as exc:
            typer.echo(f"{WARN} Token kaydedildi ama site_info çağrısı başarısız: "
                       f"{exc.safe_message} [{exc.errorcode}]")
            raise typer.Exit(1) from None

    typer.echo(f"{OK} Bağlandı: {info.sitename} — {info.fullname}")
    typer.echo("Şimdi `bilkent doctor` çalıştırın.")


def _run_step(args: list[str]) -> bool:
    """Var olan bir komutu (ör. ["stars", "login"]) kendi argümanlarıyla çalıştırır. Başarılı mı?"""
    import click

    try:
        code = typer.main.get_command(app).main(args=args, prog_name="bilkent", standalone_mode=False)
    except (typer.Exit, click.exceptions.Exit) as exc:
        return exc.exit_code == 0
    except (click.ClickException, click.Abort):
        return False
    return code in (None, 0)


@app.command()
def init() -> None:
    """İlk kurulum sihirbazı: Moodle, isteğe bağlı mail ve STARS, ilk sync, Claude'a kayıt, arka plan işi.

    Her adım var olan komutu çalıştırır (setup, mail --setup, stars login, sync, mcp install,
    schedule install); isteğe bağlı adımlar önce sorulur, yarıda kalırsa yeniden çalıştırılabilir.
    """
    settings = load_settings()
    ensure_home(settings.home)
    typer.echo("Bilkent Asistan kurulumu. Veriler yalnızca bu bilgisayarda tutulur "
               f"({settings.home}); şifreler OS keychain'e gider.\n")

    typer.echo("1/6 Moodle")
    if _secret_store().get(MOODLE_TOKEN):
        typer.echo(f"  {OK} Moodle token'ı zaten kayıtlı.")
    elif not _run_step(["setup"]):
        typer.echo(f"{FAIL} Moodle kurulmadan devam edilemez; yeniden `bilkent init`.")
        raise typer.Exit(1)

    typer.echo("\n2/6 Okul maili (salt okunur; okundu işareti bile değişmez)")
    if _secret_store().get(IMAP_PASSWORD):
        typer.echo(f"  {OK} Mail zaten kayıtlı.")
    elif typer.confirm("  Bilkent mailini eklemek ister misin?", default=True):
        _run_step(["mail", "--setup"])

    typer.echo("\n3/6 STARS (sınav, not, devam; giriş her seferinde elle ve 2FA ile)")
    if typer.confirm("  Şimdi STARS'a giriş yapmak ister misin?", default=False):
        _run_step(["stars", "login"])

    typer.echo("\n4/6 İlk sync")
    _run_step(["sync"])

    typer.echo("\n5/6 MCP istemcilerine kayıt (Claude / Antigravity)")
    if typer.confirm("  Claude Desktop'a eklensin mi?", default=True):
        _run_step(["mcp", "install", "--client", "claude-desktop"])
    if shutil.which("claude") and typer.confirm("  Claude Code'a da eklensin mi?", default=False):
        _run_step(["mcp", "install", "--client", "claude-code"])
    if (shutil.which("agy") or shutil.which("antigravity")) and typer.confirm(
            "  Antigravity'ye de eklensin mi?", default=True):
        _run_step(["mcp", "install", "--client", "antigravity"])

    typer.echo("\n6/6 Arka plan sync'i ve sabah özeti")
    if schedule_backend() is not None and typer.confirm(
            f"  Her {settings.sync.interval_minutes} dakikada sync ve her sabah {settings.brief.time_text} "
            "özeti kurulsun mu?", default=True):
        _run_step(["schedule", "install"])

    typer.echo(f"\n{OK} Kurulum bitti. Claude ya da Antigravity'ye \"Bu hafta ne var?\" diye sorabilir ya da "
               "`bilkent week`, `bilkent brief` çalıştırabilirsin. Neler yapılabildiği: `bilkent features`.")


log = logging.getLogger("bilkent_asistan.cli")


@app.command()
def sync(
    background: bool = typer.Option(
        False, "--background",
        help="Arka plan işi için: ekrana bir şey basmaz, sonucu ~/.bilkent-asistan/logs/sync.log'a yazar.",
    ),
    stars_next: bool = typer.Option(
        False, "--stars-next", hidden=True,
        help="Arkasından `bilkent stars sync` çalışacak (MCP sync source=all): 'stars sync çalıştır' ipucu basılmaz."),
) -> None:
    """Moodle'ı ve (kayıtlı oturum varsa) STARS'ı okuyup lokal depoya yazar. Model gerektirmez.

    STARS'a giriş yapmaz: oturum bitmişse yalnızca söyler. Aynı anda tek sync çalışır.
    """
    settings = load_settings()
    ensure_home(settings.home)
    if background:
        add_file_handler(settings.logs_dir / "sync.log")

    # Elle sync'te değişiklikler terminalde anılır; sonra ayrıca bildirim gelmesin diye damgalanır.
    outcome = run_sync(settings, secrets=_secret_store(), http_factory=_http_client, clock=utc_now,
                       notifier=_notifier() if background else StampOnlyNotifier(),
                       background=background, stars_http_factory=_stars_http, gate=background)
    if outcome.skipped.get("moodle") == "not_due":
        log.debug("sync atlandı: zamanı gelmedi")
        raise typer.Exit(0)
    if outcome.locked:
        if background:
            log.info("sync atlandı: başka bir sync sürüyor")
            raise typer.Exit(0)
        typer.echo(f"{WARN} Başka bir sync sürüyor (ör. arka plandaki); bitince tekrar deneyin.")
        raise typer.Exit(1)
    if outcome.problems.get("moodle") == "no_token":
        if background:
            log.error("sync yapılamadı: Moodle token'ı yok (`bilkent setup`)")
        else:
            typer.echo(f"{FAIL} Moodle token'ı yok — önce `bilkent setup` çalıştırın.")
        raise typer.Exit(1)
    result = outcome.results["moodle"]
    _refresh_calendar(settings)

    c = result.counts
    if background:
        log.log(logging.INFO if result.ok else logging.WARNING,
                "moodle sync %s: %d istek, yeni %d, güncellenen %d, silinen %d, not girilen %d%s",
                "ok" if result.ok else "kısmi", result.requests, c.get("new", 0), c.get("updated", 0),
                c.get("removed", 0), c.get("grades_posted", 0),
                f", hatalar: {', '.join(result.errors)}" if result.errors else "")
        _log_stars(outcome)
        _log_mail(outcome)
        if outcome.notified:
            log.info("bildirim: %d önemli değişiklik", outcome.notified)
        if not result.ok:
            raise typer.Exit(1)
        return

    mark = OK if result.ok else WARN
    kind = "baseline (ilk sync; değişiklik sayılmaz)" if result.baseline else "artımlı"
    typer.echo(f"{mark} Moodle sync: {kind}, {result.requests} istek")
    typer.echo(f"  yeni {c.get('new', 0)} · güncellenen {c.get('updated', 0)} · "
               f"aynı {c.get('unchanged', 0)} · geri gelen {c.get('restored', 0)} · "
               f"silinen {c.get('removed', 0)}")
    typer.echo(f"  notlar: yeni kalem {c.get('grades_new', 0)} · girilen {c.get('grades_posted', 0)} · "
               f"değişen {c.get('grades_updated', 0)} · silinen {c.get('grades_removed', 0)}"
               + (f" · kadro tazelenen ders {c['people_refreshed']}" if c.get("people_refreshed") else ""))
    if c.get("files_indexed") or c.get("files_pending") or c.get("mentions"):
        typer.echo(f"  dosya içerikleri: indekslenen {c.get('files_indexed', 0)} · sırada {c.get('files_pending', 0)}"
                   + (f" · senin adın/numaran geçen yeni metin {c['mentions']}" if c.get("mentions") else ""))
    for label in sorted(result.per_course):
        parts = ", ".join(f"{k} {v}" for k, v in sorted(result.per_course[label].items()))
        typer.echo(f"  {label}: {parts}")
    for err in result.errors:
        typer.echo(f"  {FAIL} {err}")
    _echo_stars(outcome, settings, stars_next=stars_next)
    _echo_mail(outcome)
    _echo_unseen_hint(settings)
    _echo_schedule_hint(settings)
    if not result.ok:
        raise typer.Exit(1)


def _echo_schedule_hint(settings: Settings) -> None:
    """Kurulu launchd işi eski aralıktaysa (sınav günü sıklaştırması öncesi) yeniden kurmayı söyle."""
    if sys.platform != "darwin":
        return
    from bilkent_asistan.scheduling import launchd

    current = launchd.installed_interval()
    if current is not None and current != settings.sync.tick_minutes:
        typer.echo(f"  {WARN} Arka plan sync'i {current} dakikalık eski ayarla kurulu; sınav günü "
                   "sıklaştırması için `bilkent schedule install` çalıştırın.")


_STARS_SKIP_TR = {"no_session": "kayıtlı oturum yok (`bilkent stars login`)",
                  "session_old": "son girişin üzerinden oturum süresi geçti; okumak için `bilkent stars sync`",
                  "login_needed": "oturum bitmiş — `bilkent stars login`",
                  "fresh": "yakın zamanda okundu",
                  "off": "kapalı"}


def _log_stars(outcome) -> None:
    res = outcome.results.get("stars")
    if res is not None:
        c = res.counts
        log.log(logging.INFO if res.ok else logging.WARNING,
                "stars sync %s: %d istek, sınav yeni %d, not girilen %d, devam yeni %d%s",
                "ok" if res.ok else "kısmi", res.requests, c.get("exams_new", 0), c.get("grades_posted", 0),
                c.get("attendance_new", 0), f", hatalar: {', '.join(res.errors)}" if res.errors else "")
    elif outcome.skipped.get("stars") not in (None, "fresh", "no_session", "session_old"):
        log.info("stars atlandı: %s", outcome.skipped["stars"])
    problem = outcome.auto_login_failure or outcome.problems.get("stars")
    if problem:
        log.warning("stars: %s", problem)


def _echo_stars(outcome, settings: Settings, *, stars_next: bool = False) -> None:
    res = outcome.results.get("stars")
    if res is None:
        reason = outcome.skipped.get("stars") or outcome.problems.get("stars")
        if stars_next and reason in ("session_old", "fresh", "no_session"):
            return   # STARS adımı hemen ardından ayrıca çalışıyor (madde 11e)
        if reason and reason != "off":
            typer.echo(f"- STARS: {_STARS_SKIP_TR.get(reason, reason)}")
        return
    if "session_expired" in res.errors:
        typer.echo(f"{WARN} STARS: oturum bitmiş — `bilkent stars login` (veri değişmedi)")
        return
    c = res.counts
    kind = "baseline (ilk okuma; değişiklik sayılmaz)" if res.baseline else "artımlı"
    typer.echo(f"{OK if res.ok else WARN} STARS sync: {kind}, {res.requests} istek")
    typer.echo(f"  dersler {c.get('courses', 0)} · sınav yeni {c.get('exams_new', 0)} · "
               f"güncellenen {c.get('exams_updated', 0)} · kaldırılan {c.get('exams_removed', 0)}")
    typer.echo(f"  notlar: yeni {c.get('grades_new', 0) + c.get('grades_posted', 0)} · "
               f"değişen {c.get('grades_updated', 0)} · devam kaydı yeni {c.get('attendance_new', 0)} · "
               f"program dilimi {c.get('schedule_slots', 0)}")
    if extra := _stars_page_counts(c):
        typer.echo(f"  {extra}")
    for err in res.errors:
        typer.echo(f"  {FAIL} {err}")


_MAIL_ERR_TR = {"connect": "mail sunucusuna bağlanılamadı", "login": "mail şifresi kabul edilmedi",
                "select": "gelen kutusu açılamadı", "search": "arama yapılamadı", "fetch": "mailler okunamadı"}


def _echo_mail(outcome) -> None:
    res = outcome.results.get("mail")
    if res is None:
        return
    c = res.counts
    kind = "ilk okuma (son 30 gün)" if res.baseline else "artımlı"
    typer.echo(f"{OK if res.ok else WARN} Mail sync: {kind}, yeni {c.get('new', 0)}"
               + (f" · sırada bekleyen {c['pending']}" if c.get("pending") else ""))
    for err in res.errors:
        typer.echo(f"  {FAIL} {_MAIL_ERR_TR.get(err, err)}")


def _log_mail(outcome) -> None:
    res = outcome.results.get("mail")
    if res is not None:
        log.log(logging.INFO if res.ok else logging.WARNING, "mail sync %s: yeni %d%s",
                "ok" if res.ok else "sorunlu", res.counts.get("new", 0),
                f", hatalar: {', '.join(res.errors)}" if res.errors else "")


def _stars_page_counts(c: dict[str, int]) -> str:
    """Seyrek okunan sayfalar (müfredat, bilgi kartı, çekilme: günde bir; syllabus: dönemde bir).

    Yalnızca bu sync'te okunanlar yazılır; hiçbiri okunmadıysa boş döner.
    """
    parts = []
    if "curriculum_items" in c:
        parts.append(f"müfredat {c['curriculum_items']} ders")
    if c.get("academic_profile"):
        parts.append("bilgi kartı")
    if c.get("withdraw_info"):
        parts.append("çekilme hakları")
    if c.get("syllabi"):
        parts.append(f"syllabus {c['syllabi']} ders ({c.get('syllabus_assessments', 0)} değerlendirme kalemi)")
    return "okunan: " + " · ".join(parts) if parts else ""


def _echo_unseen_hint(settings: Settings) -> None:
    store = _open_store(settings)
    data = build_changes(store, utc_now(), settings.timezone)
    if data["total"]:
        typer.echo(f"  görülmemiş değişiklik {data['total']} (önemli {data['important']}) — `bilkent changes`")


def _open_store(settings: Settings) -> Store:
    ensure_home(settings.home)
    return Store(connect(settings.db_path))


def _echo_lines(lines: list[str]) -> None:
    for line in lines:
        typer.echo(line)


@app.command()
def week(days: int = typer.Option(7, "--days", min=1, max=60, help="Kaç günlük pencere.")) -> None:
    """Bu haftanın özeti: teslimler, gecikenler, yeni notlar, duyurular, eklenenler. Model gerekmez."""
    settings = load_settings()
    store = _open_store(settings)
    data = build_week(store, utc_now(), settings.timezone, days)
    _echo_lines(render_week(data))
    typer.echo("")
    typer.echo(_freshness_line(ToolContext(store=store, clock=utc_now, tz=settings.timezone)))


@app.command()
def exams(
    all_: bool = typer.Option(False, "--all", help="Geçmiş sınavlar da."),
    course: str | None = typer.Option(None, "--course", help="Yalnızca bu ders, ör. CTIS365.",
                                      autocompletion=complete_course),
) -> None:
    """STARS sınav takvimi: tarih, başlangıç, ayrılan blok, derslik. Model gerekmez."""
    settings = load_settings()
    store = _open_store(settings)
    course_id = _resolve_course_or_exit(store, course).id if course else None
    now = utc_now()
    _echo_lines(render_exams(build_exams(store, now, settings.timezone, include_past=all_, course_id=course_id)))
    _echo_lines(["", *render_freshness({"stars": source_freshness(store, now, settings.timezone, "stars")})])


@app.command()
def gpa(
    letters: bool = typer.Option(False, "--letters", help="Dönem dönem harf notları da."),
    semester: str | None = typer.Option(None, "--semester", help="Tek dönemin harf notları, ör. '2025-2026 Spring'.",
                                        autocompletion=complete_semester),
    if_: str = typer.Option("", "--if", metavar="HARF",
                            help="Senaryo: bu dönemin derslerinden bu harfi alsan, ör. --if A."),
    set_: list[str] = typer.Option([], "--set", metavar="DERS=HARF",
                                   help="Senaryoda tek dersin harfi, ör. --set CTIS365=B+ (--if'in önüne geçer)."),
    remaining: bool = typer.Option(False, "--remaining", "-r",
                                   help="Müfredatta kalan dersleri de (--if harfiyle) ekle: mezuniyetteki CGPA."),
) -> None:
    """STARS GPA/CGPA: genel durum, dönem dönem GPA ve CGPA; --letters ile harf notları.

    --if / --set: bu dönem şu harfleri alsan dönem GPA'sı ve CGPA kaç olur (hesap bizim, STARS toplamlarıyla).
    """
    settings = load_settings()
    store = _open_store(settings)
    if if_ or set_:
        pairs = {}
        for spec in set_:
            code, sep, letter = spec.rpartition("=")
            if not sep or not code.strip():
                typer.echo(f"{FAIL} --set biçimi DERS=HARF olmalı: {spec}")
                raise typer.Exit(1)
            ref = _resolve_course_or_exit(store, code)
            pairs[ref.label] = letter
        try:
            p = project_gpa(store, pairs, if_, include_remaining=remaining)
        except GpaError as exc:
            extra = f" Bu dönemin dersleri: {', '.join(exc.extra['courses'])}." if exc.extra.get("courses") else ""
            typer.echo(f"{FAIL} {exc.message}.{extra}")
            raise typer.Exit(1) from None
        b = p["base"]
        lines = [f"Senaryo — {p['semester']}",
                 f"  şu an: CGPA {b['stars_cgpa']:.2f} (STARS; {b['credits']:g} kredi, {b['points']:g} puan)"]
        for r in p["courses"]:
            rep = f"  (eski {r['replaces']} çıkar)" if r["replaces"] else ""
            lines.append(f"  {r['course']:<10} {r['credits']:g} kr  {r['letter']:<3} {r['points']:g} puan{rep}")
        rem = p.get("remaining")
        if rem:
            lines += [f"  dönem sonu CGPA {p['cgpa_after_semester']:.2f}",
                      f"  Kalan müfredat ({len(rem['courses'])} kalem, {rem['credits']:g} kredi, harf {rem['letter']}):"]
            for r in rem["courses"]:
                lines.append(f"    {_clean_text(r['course']):<32} {r['credits']:g} kr" + ("*" if r["credits_assumed"] else ""))
            if rem["assumed_credit_count"]:
                lines.append(f"    * kredi STARS'ta yok, {rem['assumed_credits']:g} varsayıldı")
            if rem["excluded_no_gpa"]:
                lines.append(f"    S/U varsayılıp dışarıda: {', '.join(rem['excluded_no_gpa'])}")
        lines += [f"  dönem GPA {p['semester_gpa']:.2f} · {'mezuniyette ' if rem else ''}CGPA {p['cgpa']:.2f} "
                  f"({p['total_credits']:g} kredi)",
                  "  Hesap bizim: tekrar alınan derste son not geçerli sayıldı."]
        _echo_lines(lines)
        return
    _echo_lines(render_academic(build_academic(store, utc_now(), settings.timezone, letters=letters,
                                               semester=semester)))


@app.command()
def attendance(
    course: str | None = typer.Argument(None, help="Ders kodu; verilirse oturum oturum kayıtlar.",
                                        autocompletion=complete_course),
) -> None:
    """STARS devam durumu: ders başına STARS'ın oranı ve kaçırılan saat."""
    settings = load_settings()
    store = _open_store(settings)
    course_id = _resolve_course_or_exit(store, course).id if course else None
    _echo_lines(render_attendance(build_attendance(store, utc_now(), settings.timezone, course_id)))


@app.command()
def program(
    day: str | None = typer.Argument(None, help="Gün: bugün, yarın, pazartesi … (boş: tüm hafta).",
                                     autocompletion=complete_day),
) -> None:
    """STARS haftalık ders programı (ardışık saatler tek blok)."""
    settings = load_settings()
    store = _open_store(settings)
    now = utc_now()
    weekday = None
    if day:
        weekday = parse_day(day, now, settings.timezone)
        if weekday is None:
            typer.echo(f"{FAIL} Gün anlaşılamadı: {day} (ör. bugün, yarın, pazartesi, monday)")
            raise typer.Exit(1)
    _echo_lines(render_schedule(build_schedule(store, now, settings.timezone, weekday)))


def _syllabus_path(settings: Settings, course: CourseRef, semester: str | None) -> Path | None:
    code = semester_code(semester or "")
    if not course.code or code is None:
        return None
    dept, number = course.code.split(maxsplit=1)
    path = settings.stars_dir / "syllabi" / syllabus_filename(dept, number, code)
    return path if path.exists() else None


@app.command()
def syllabus(
    course: str = typer.Argument(..., help="Ders kodu ya da adı, ör. 'CTIS 359'.", autocompletion=complete_course),
    open_: bool = typer.Option(False, "--open", help="Tam syllabus sayfasını tarayıcıda aç."),
) -> None:
    """Birleşik syllabus (Moodle esas, yoksa STARS): ağırlıklar, devam/FZ kuralları, çelişkiler; --open STARS sayfası."""
    settings = load_settings()
    store = _open_store(settings)
    ref = _resolve_course_or_exit(store, course)
    data = build_syllabus(store, ref, utc_now(), settings.timezone)
    s = data["syllabus"]
    if s is None and not data["assessments"] and not data["attendance_rules"] and not data["points_rules"]:
        typer.echo(f"- {ref.label}: syllabus henüz okunmadı (Moodle dosyası `bilkent sync`, STARS sayfası "
                   "`bilkent stars sync` ile okunur).")
        raise typer.Exit(1)
    src = data["sources"]
    head = [f"{ref.label} syllabus"]
    if src.get("moodle"):
        head.append(f"Moodle: {src['moodle']['file']}")
    if s:
        head.append(f"STARS: {s['semester']}, şube {s['section']}")
    typer.echo(" — ".join(head))
    if s and s["untrusted_coordinator"]:
        typer.echo(f"  koordinatör: {s['untrusted_coordinator']}")
    if s and s["untrusted_instructors"]:
        typer.echo(f"  hocalar: {', '.join(s['untrusted_instructors'])}")
    if s:
        typer.echo(f"  önkoşul: {s['untrusted_prerequisites'] or 'yok'}")
    if data["assessments"]:
        typer.echo(f"  Değerlendirme ({data['assessments'][0]['source']}):")
        for a in data["assessments"]:
            count = f" ×{a['count']}" if a["count"] > 1 else ""
            parts = (" (" + " + ".join(f"{p['label']} {p['weight']}" for p in a["parts"]) + ")") if a.get("parts") else ""
            typer.echo(f"    {a['weight']:>5}  {a['label']}{count}{parts}")
        typer.echo(f"    toplam {data['weights_total']}")
    for r in data["attendance_rules"]:
        what = f"en az %{r['value']}" if r["kind"] == "min_percent" else f"en çok {r['value']} saat kaçırma"
        aff = f" ({', '.join(r['affected_components'])})" if r["affected_components"] else ""
        typer.echo(f"  Devam [{r['scope']}, {r['source']}]: {what} → {r['consequence']}{aff}")
    for p in data["points_rules"]:
        what = "ortalama en az" if p["kind"] == "min_average" else "en az"
        comps = f" ({', '.join(p['components'])})" if p["components"] else ""
        when = "final ödevinden önce" if p["before"] == "final_assignment" else "finalden önce"
        typer.echo(f"  FZ puanı [{p['source']}]: {when} {what} {p['threshold']}/{p['out_of']}{comps}")
    for c in data["conflicts"]:
        typer.echo(f"  {WARN} çelişki ({c['field']}): Moodle «{c['moodle']}» · STARS «{c['stars']}» — Moodle kullanılıyor")
    if s is None:
        return
    if s["untrusted_final_requirement"]:
        typer.echo(f"  STARS finale girme şartı (FZ): {s['untrusted_final_requirement']}")
    if s["untrusted_weekly_topics"]:
        typer.echo("  Haftalık konular:")
        for i, topic in enumerate(s["untrusted_weekly_topics"], 1):
            typer.echo(f"    {i:>2}. {topic}")
    path = _syllabus_path(settings, ref, s["semester"])
    if path is None:
        typer.echo("  tam sayfa: henüz kaydedilmedi (sonraki `bilkent stars sync` indirir)")
        if open_:
            raise typer.Exit(1)
        return
    typer.echo(f"  tam sayfa: {path}")
    if open_:
        typer.launch(path.as_uri())


@app.command()
def grade(
    course: str = typer.Argument(..., help="Ders kodu ya da adı, ör. CTIS365.", autocompletion=complete_course),
    target: list[str] = typer.Option(
        [], "--target", "-t",
        help=("Hedef: toplam (100 üzerinden) ya da harf (syllabus'ta harf tablosu varsa), ör. -t B+ -t 75; birden "
              "çok verilebilir. Verilmezse harf tablosu biliniyorsa harflerin alt sınırları, yoksa 50, 60, 70, 80, 90.")),
    set_: list[str] = typer.Option(
        [], "--set", metavar="N=PUAN",
        help="Elle not gir: N listedeki [n], PUAN 0–100 yüzde; ör. --set 2=72. Otomatik eşleşmenin önüne geçer."),
    clear: list[int] = typer.Option([], "--clear", metavar="N", help="Elle girilen [n] notunu sil."),
    map_: list[str] = typer.Option(
        [], "--map", metavar="N=NOT_ID[:ORAN]",
        help=("Not kalemini bileşene elle bağla: N listedeki [n], NOT_ID `bilkent grades`/list_grades id'si, ORAN "
              "kalemin bileşendeki payı (0–1, isteğe bağlı); ör. --map 7=13 ya da --map 2=14:0.5. Sync'ten sonra "
              "da kalır.")),
    unmap: list[int] = typer.Option([], "--unmap", metavar="NOT_ID", help="NOT_ID kaleminin elle eşleştirmesini sil."),
    from_moodle: bool = typer.Option(
        False, "--from-moodle",
        help="Ağırlıkları Moodle'daki syllabus dosyasından al (indirir; model ayarlıysa model okur)."),
    no_model: bool = typer.Option(False, "--no-model", help="--from-moodle'da modeli kullanma, kurallı ayrıştırıcıyla oku."),
    yes: bool = typer.Option(False, "--yes", "-y", help="Okunan ağırlıkları sormadan kaydet."),
    weight: list[str] = typer.Option(
        [], "--weight", "-w", metavar="AD=YÜZDE",
        help="Ağırlıkları elle gir (tam liste), ör. -w Midterm=30 -w 'Quiz x2=20' -w Final=50."),
    reset_weights: bool = typer.Option(False, "--reset-weights", help="Moodle/elle ağırlıkları sil, STARS'ınkine dön."),
) -> None:
    """Not hesabı: ağırlıklarla toplanan puan, hedef için kalanlardan/finalden gereken not, FZ durumu.

    Ağırlıklar STARS syllabus'ından gelir. Hoca Moodle'a farklı bir syllabus koyduysa --from-moodle onu okur.

    --from-moodle'da model ayarlıysa metni model okur (önerilen), yoksa kurallı ayrıştırıcı; --weight elle girer.

    Hesap bizimdir: notlar başlıktan tahminle eşleşir, yanlışsa --set ile düzelt. Hedefler yüzdedir.
    """
    settings = load_settings()
    store = _open_store(settings)
    ref = _resolve_course_or_exit(store, course)
    now_s = to_iso(utc_now())
    if reset_weights:
        with store.transaction():
            store.conn.execute("DELETE FROM moodle_weights WHERE course_id = ?", (ref.id,))
        typer.echo(f"{OK} {ref.label}: Moodle/elle ağırlıklar silindi; STARS syllabus'ı kullanılıyor.")
    if weight:
        try:
            manual = parse_weight_specs(weight)
        except ExtractError as exc:
            typer.echo(f"{FAIL} {exc.message}")
            raise typer.Exit(1) from None
        _confirm_and_save_weights(store, ref, Extraction(manual, "elle"), None, now_s, yes=True)
    if from_moodle:
        _weights_from_moodle(settings, store, ref, use_model=not no_model, yes=yes, now_s=now_s)
    comps, _ = grade_components(store.conn, ref.id)
    if set_ or clear:
        with store.transaction():
            for spec in set_:
                n, _, value = spec.partition("=")
                try:
                    idx, score = int(n), float(value.replace(",", "."))
                except ValueError:
                    typer.echo(f"{FAIL} --set biçimi N=PUAN olmalı (ör. 2=72): {spec}")
                    raise typer.Exit(1) from None
                if not 1 <= idx <= len(comps) or not 0 <= score <= 100:
                    typer.echo(f"{FAIL} [{idx}] yok ya da puan 0–100 dışında: {spec}")
                    raise typer.Exit(1)
                c = comps[idx - 1]
                store.conn.execute(
                    """INSERT INTO manual_scores(course_id, component_ord, label, score, set_at) VALUES (?, ?, ?, ?, ?)
                       ON CONFLICT(course_id, component_ord) DO UPDATE SET label = excluded.label,
                       score = excluded.score, set_at = excluded.set_at""",
                    (ref.id, c["ord"], c["label"] or c["type"], score, now_s))
            for idx in clear:
                if 1 <= idx <= len(comps):
                    store.conn.execute("DELETE FROM manual_scores WHERE course_id = ? AND component_ord = ?",
                                       (ref.id, comps[idx - 1]["ord"]))
    if map_ or unmap:
        _apply_mappings(store, ref, map_, unmap, now_s)
    try:
        plan = build_grade_plan(store, ref, tuple(target) or None)
    except TargetError as exc:
        typer.echo(f"{FAIL} {exc.message}" + (f" (harfler: {', '.join(exc.extra['letters'])})"
                                             if exc.extra.get("letters") else ""))
        raise typer.Exit(1) from None
    _echo_lines(render_grade(plan))
    if not comps:
        raise typer.Exit(1)


def _apply_mappings(store: Store, ref: CourseRef, specs: list[str], unmap: list[int], now_s: str) -> None:
    from bilkent_asistan.tools.grades import mapping_target, save_mapping

    with store.transaction():
        for spec in specs:
            n, _, rest = spec.partition("=")
            gid, _, ratio = rest.partition(":")
            try:
                idx, grade_id = int(n), int(gid)
                fraction = float(ratio.replace(",", ".")) if ratio else None
            except ValueError:
                typer.echo(f"{FAIL} --map biçimi N=NOT_ID[:ORAN] olmalı (ör. 7=13 ya da 2=14:0.5): {spec}")
                raise typer.Exit(1) from None
            if fraction is not None and not 0 < fraction <= 1:
                typer.echo(f"{FAIL} ORAN 0'dan büyük, en çok 1 olmalı: {spec}")
                raise typer.Exit(1)
            try:
                comp, grade = mapping_target(store.conn, ref.id, idx, grade_id)
            except ToolError as exc:
                typer.echo(f"{FAIL} {exc.message}")
                raise typer.Exit(1) from None
            save_mapping(store.conn, ref.id, grade, comp, fraction, now_s)
            typer.echo(f"{OK} '{grade['title']}' → [{idx}] {comp['label'] or comp['type']}"
                       + (f" (pay {fraction:g})" if fraction is not None else ""))
        for grade_id in unmap:
            grade = store.conn.execute("SELECT source, external_id, title FROM grades WHERE id = ? AND course_id = ?",
                                       (grade_id, ref.id)).fetchone()
            if grade is None:
                typer.echo(f"{FAIL} bu derste {grade_id} id'li not kalemi yok")
                raise typer.Exit(1)
            save_mapping(store.conn, ref.id, grade, None, None, now_s)
            typer.echo(f"{OK} '{grade['title']}' elle eşleştirmesi silindi")


def _render_extraction(ex: Extraction, where: str) -> list[str]:
    how = {"model": "model okudu", "kural": "kurallı ayrıştırıcı okudu", "elle": "elle girildi"}[ex.method]
    out = [f"Ağırlıklar ({where}; {how}):"]
    for i, w in enumerate(ex.weights, 1):
        count = f" ×{w.count}" if w.count > 1 else ""
        out.append(f"  [{i}] {_clean_text(w.label):<46} {w.weight:>5g}{count}")
    out.append(f"  toplam {ex.total:g}" + (f" — {ex.note}" if ex.note else ""))
    return out


def _clean_text(text: str) -> str:
    return " ".join(text.split())[:46]


def _confirm_and_save_weights(store: Store, ref: CourseRef, ex: Extraction, source_file: str | None,
                              now_s: str, *, yes: bool) -> bool:
    _echo_lines(_render_extraction(ex, source_file or ref.label))
    if not yes:
        if not _is_interactive():
            typer.echo(f"{WARN} Kaydedilmedi: onay için terminalde çalıştır ya da --yes ver.")
            return False
        if not typer.confirm("Bu ağırlıklar kaydedilsin mi? (STARS'ınkinin yerine geçer)",
                             default=ex.sums_to_100):
            typer.echo("Kaydedilmedi. Elle girmek için: --weight AD=YÜZDE (tam liste).")
            return False
    with store.transaction():
        save_weights(store.conn, ref.id, ex.weights, method=ex.method, source_file=source_file, at=now_s)
    typer.echo(f"{OK} {ref.label}: ağırlıklar kaydedildi (STARS'a dönmek için --reset-weights).")
    return True


def _weights_from_moodle(settings: Settings, store: Store, ref: CourseRef, *, use_model: bool, yes: bool,
                         now_s: str) -> None:
    if syllabus_item(store, ref.id) is None:
        typer.echo(f"{FAIL} {ref.label}: Moodle'da syllabus dosyası bulunamadı (başlıkta 'syllabus'/'outline' "
                   "aranır). Dosyanın id'si için `bilkent search syllabus -c DERS`; ağırlıkları elle girmek "
                   "için --weight AD=YÜZDE.")
        raise typer.Exit(1)
    with _http_client() as http:
        live = _live_or_exit(settings, store, http)
        try:
            got = fetch_syllabus_text(live, store, ref.id, settings.home)
        except LiveError as exc:
            typer.echo(f"{FAIL} Syllabus indirilemedi: {exc.message} [{exc.code}]")
            raise typer.Exit(1) from None
        except SyllabusError as exc:
            typer.echo(f"{FAIL} {ref.label}: {exc.message}")
            raise typer.Exit(1) from None
    path, text = got.path, got.text

    ex: Extraction | None = None
    if use_model and settings.llm.model:
        typer.echo(f"Syllabus metni modele veriliyor: {settings.llm.provider} · {settings.llm.model}")
        try:
            with _llm_http_client(settings) as http:
                ex = model_weights(_chat_model(settings, http), text)
        except RemoteLLMNotAllowed:
            typer.echo(f"{WARN} Model bu bilgisayarda değil ve onaylı değil; kurallı ayrıştırıcıya geçildi.")
        except LLMError as exc:
            typer.echo(f"{WARN} Model okuyamadı ({_llm_error_message(exc, settings)}); kurallı ayrıştırıcıya geçildi.")
        except ExtractError as exc:
            typer.echo(f"{WARN} Model okuyamadı ({exc.message}); kurallı ayrıştırıcıya geçildi.")
    elif use_model:
        typer.echo("Model ayarlı değil; kurallı ayrıştırıcı okuyor (model için: `bilkent model use …`).")
    if ex is None:
        try:
            ex = parse_weights(text)
        except ExtractError as exc:
            typer.echo(f"{FAIL} {path.name}: {exc.message}. Ağırlıkları elle gir: --weight AD=YÜZDE.")
            raise typer.Exit(1) from None
    if not _confirm_and_save_weights(store, ref, ex, path.name, now_s, yes=yes):
        raise typer.Exit(1)


def _calendar_path(settings: Settings) -> Path:
    return settings.home / "bilkent.ics"


def _write_calendar(settings: Settings, path: Path) -> int:
    text = build_ics(_open_store(settings), utc_now(), settings.timezone)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".ics.tmp")
    tmp.write_text(text, encoding="utf-8")
    tmp.replace(path)
    return text.count("BEGIN:VEVENT")


def _refresh_calendar(settings: Settings) -> None:
    """Takvim dosyası bir kez oluşturulduysa her sync'ten sonra yeniden yazılır; hata sync'i bozmaz."""
    path = _calendar_path(settings)
    if not path.exists():
        return
    try:
        _write_calendar(settings, path)
    except Exception:
        log.warning("takvim dosyası yazılamadı", exc_info=True)


@app.command()
def calendar(
    out: Path | None = typer.Option(None, "--out", "-o", help="Dosya yolu (varsayılan ~/.bilkent-asistan/bilkent.ics)."),
    open_: bool = typer.Option(False, "--open", help="Dosyayı Takvim'de aç (içe aktarır)."),
) -> None:
    """Takvim dosyası (.ics): haftalık ders programı, sınavlar ve teslim edilmemiş ödevler.

    Varsayılan dosya her `bilkent sync`ten sonra kendiliğinden tazelenir. Takvim'e bir kez abone ol
    (Dosya > Yeni Takvim Aboneliği, file:// yolu) ya da --open ile içe aktar; etkinlik kimlikleri
    sabit olduğu için yeniden içe aktarmak kopya üretmez.
    """
    settings = load_settings()
    path = (out or _calendar_path(settings)).expanduser()
    n = _write_calendar(settings, path)
    typer.echo(f"{OK} {n} etkinlik yazıldı: {path}")
    if out is None:
        typer.echo("  her sync'ten sonra tazelenir · abonelik adresi: " + path.as_uri())
    if open_:
        typer.launch(str(path))


@app.command()
def changes(
    days: int = typer.Option(14, "--days", min=1, max=90, help="Kaç günlük pencere."),
    all_: bool = typer.Option(False, "--all", help="Daha önce görülenler de."),
    course: str | None = typer.Option(None, "--course", help="Yalnızca bu ders, ör. CTIS365.",
                                      autocompletion=complete_course),
) -> None:
    """Son sync'lerin yakaladığı değişiklikler (yeni, tarihi değişen, kaldırılan, not). Model gerekmez.

    Gösterilen değişiklikler 'görüldü' işaretlenir; bir dahaki sefere `--all` olmadan çıkmaz.
    """
    settings = load_settings()
    store = _open_store(settings)
    course_id = _resolve_course_or_exit(store, course).id if course else None
    now = utc_now()
    data = build_changes(store, now, settings.timezone, days=days, unseen_only=not all_,
                         course_id=course_id, per_course=30)
    _echo_lines(render_changes(data))
    with store.transaction():
        store.mark_changes_seen(data["ids"], to_iso(now))


BRIEF_SYNC_AGE = timedelta(minutes=60)


@app.command()
def brief(
    notify: bool = typer.Option(
        False, "--notify",
        help="launchd için: gerekirse önce sessizce sync eder, özeti dosyaya yazar ve bildirim gönderir.",
    ),
    use_model: bool = typer.Option(
        False, "--model", help="Özeti ayarlı modele yeniden yazdır (hata olursa şablon basılır).",
    ),
) -> None:
    """Günlük özet: yaklaşan teslim ve sınavlar, gecikenler, görülmemiş değişiklikler, veri tazeliği."""
    settings = load_settings()
    ensure_home(settings.home)
    if notify:
        add_file_handler(settings.logs_dir / "brief.log")
        # Sabah işi: Moodle eskiyse sync; STARS oturumu bir saatten kısa sürdüğü için otomatik giriş
        # (açıksa) günde bir kez burada denenir. Değişiklikler özetin bildiriminde sayılır.
        moodle_stale = is_stale(_open_store(settings), "moodle", utc_now(), BRIEF_SYNC_AGE)
        outcome = run_sync(settings, secrets=_secret_store(), http_factory=_http_client, clock=utc_now,
                           notifier=StampOnlyNotifier(), background=True, stars_http_factory=_stars_http,
                           moodle=moodle_stale, auto_login=_auto_fn(settings))
        log.info("brief öncesi sync: %s", "ok" if outcome.ok else
                 ("kilitli" if outcome.locked else f"sorunlu {outcome.problems or ''}"))
        _log_stars(outcome)
        _refresh_calendar(settings)

    store = _open_store(settings)
    now = utc_now()
    data = build_brief(store, now, settings.timezone)
    text = _model_brief_text(settings, data, quiet=notify) if use_model else None
    lines = [*text.splitlines(), "", *render_freshness(data["freshness"])] if text else render_brief(data)

    if notify:
        path = settings.home / "briefs" / f"{now.astimezone(ZoneInfo(settings.timezone)):%Y-%m-%d}.txt"
        path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        os.chmod(path, 0o600)
        if settings.notify.enabled:
            _notifier().send("Bilkent: günlük özet", f"{brief_headline(data)} — `bilkent brief`")
        log.info("brief yazıldı: %s", path.name)
        return

    _echo_lines(lines)
    with store.transaction():
        store.mark_changes_seen(data["seen_ids"], to_iso(now))


def _model_brief_text(settings: Settings, data: dict, *, quiet: bool) -> str | None:
    def warn(msg: str) -> None:
        if quiet:
            log.warning("model özeti yok: %s", msg)
        else:
            typer.echo(f"{WARN} Model özeti yazılamadı ({msg}); şablon basılıyor.", err=True)

    if not settings.llm.model:
        warn("model ayarlı değil")
        return None
    try:
        with _llm_http_client(settings) as http:
            return model_brief(_chat_model(settings, http), data)
    except RemoteLLMNotAllowed:
        warn("uzak model onaylı değil")
    except LLMError as exc:
        warn(exc.code)
    return None


def _resolve_course_or_exit(store: Store, name: str) -> CourseRef:
    try:
        return resolve_course(store.conn, name)
    except CourseLookupError as exc:
        what = "eşleşen ders yok" if exc.code == "not_found" else "birden çok ders eşleşti"
        typer.echo(f"{FAIL} '{name}': {what}.")
        if exc.candidates:
            typer.echo("Dersler: " + ", ".join(exc.candidates))
        raise typer.Exit(1) from None


@app.command()
def course(name: str = typer.Argument(..., help="Ders kodu ya da adı, ör. CTIS365 veya 'hciv 101'.",
                                     autocompletion=complete_course)) -> None:
    """Bir dersin her şeyi: hoca/TA, notlar, yaklaşanlar, son eklenenler, gruplarım."""
    settings = load_settings()
    store = _open_store(settings)
    ref = _resolve_course_or_exit(store, name)
    _echo_lines(render_course(build_course(store, ref, utc_now(), settings.timezone)))
    typer.echo("")
    typer.echo(_freshness_line(ToolContext(store=store, clock=utc_now, tz=settings.timezone)))


_ROLE_OPTION = {"kadro": "kadro", "staff": "kadro", "öğrenci": "öğrenci", "ogrenci": "öğrenci",
                "student": "öğrenci"}


@app.command()
def people(
    course_name: str = typer.Argument("", metavar="[DERS]", help="Ders kodu ya da adı. Boş: tüm derslerim.",
                                       autocompletion=complete_course),
    query: str = typer.Option("", "--query", "-q", help="Ad ya da e-posta parçası."),
    role: str = typer.Option("", "--role", help="kadro ya da öğrenci.", autocompletion=complete_role),
    show_all: bool = typer.Option(False, "--all", help="Herkesi göster (varsayılan ilk 50)."),
) -> None:
    """Katılımcılar: bir dersin listesi ya da ad/e-posta araması. Model gerekmez."""
    settings = load_settings()
    store = _open_store(settings)
    kind = _ROLE_OPTION.get(role.strip().casefold()) if role else None
    if role and kind is None:
        typer.echo(f"{FAIL} --role kadro ya da öğrenci olmalı.")
        raise typer.Exit(1)
    if not course_name and not query and not kind:
        typer.echo(f"{FAIL} Bir ders, --query ya da --role verin (ör. `bilkent people CTIS365 --role kadro`).")
        raise typer.Exit(1)
    ref = _resolve_course_or_exit(store, course_name) if course_name else None
    limit = 10_000 if show_all else read.PEOPLE_LIMIT
    _echo_lines(render_people(build_people(store, utc_now(), settings.timezone, query=query, course=ref,
                                           kind=kind, limit=limit)))


@app.command()
def person(
    who: str = typer.Argument(..., help="Kişi id'si (people çıktısındaki [n]) ya da ad/e-posta parçası."),
    refresh: bool = typer.Option(False, "--refresh", help="Profili Moodle'dan şimdi tazele (2 istek)."),
) -> None:
    """Tek kişinin profili: e-posta, gruplar, ortak ve diğer dersleri; --refresh ile canlı."""
    settings = load_settings()
    store = _open_store(settings)
    if who.strip().isdigit():
        person_id = int(who)
    else:
        res = read.search_people(store.conn, who)
        if res.total != 1:
            if res.total == 0:
                typer.echo(f"{FAIL} '{who}' ile eşleşen kişi yok.")
            else:
                typer.echo(f"{WARN} '{who}' {res.total} kişiyle eşleşti; id ile seçin:")
                for h in res.hits[:20]:
                    typer.echo(f"  [{h.id}] {h.fullname}" + (f" <{h.email}>" if h.email else ""))
            raise typer.Exit(1)
        person_id = res.hits[0].id
    if read.person_detail(store.conn, person_id) is None:
        typer.echo(f"{FAIL} {person_id} id'li kişi yok.")
        raise typer.Exit(1)

    if refresh:
        secrets = _secret_store()
        token = secrets.get(MOODLE_TOKEN)
        if not token:
            typer.echo(f"{FAIL} token yok — önce `bilkent setup` çalıştırın.")
            raise typer.Exit(1)
        with _http_client() as http:
            live = LiveMoodle(MoodleClient(settings.moodle_base_url, http, token=token), store)
            del token
            try:
                live.refresh_person(person_id)
            except LiveError as exc:
                typer.echo(f"{FAIL} Tazelenemedi: {exc.message} [{exc.code}]")
                raise typer.Exit(1) from None
        typer.echo(f"{OK} Moodle'dan tazelendi.")
    data = build_person(store, person_id, utc_now(), settings.timezone)
    assert data is not None
    _echo_lines(render_person(data))


@app.command()
def search(
    query: str = typer.Argument(..., help="Aranacak kelime(ler); her kelime eşleşmeli."),
    course_name: str = typer.Option("", "--course", "-c", help="Yalnızca bu derste ara.",
                                     autocompletion=complete_course),
) -> None:
    """Lokal depoda arama: ödev, duyuru, dosya başlık/açıklamaları ve kişiler. Model gerekmez."""
    settings = load_settings()
    store = _open_store(settings)
    if len(query.strip()) < 2:
        typer.echo(f"{FAIL} En az 2 karakter girin.")
        raise typer.Exit(1)
    ref = _resolve_course_or_exit(store, course_name) if course_name else None
    _echo_lines(render_search(build_search(store, utc_now(), settings.timezone, query, ref)))
    typer.echo("")
    typer.echo(_freshness_line(ToolContext(store=store, clock=utc_now, tz=settings.timezone)))


def _resolve_item_or_exit(store: Store, who: str, *, assignment: bool = False) -> int:
    """Kayıt id'si ya da arama metni → tek kayıt id'si (birden çok eşleşirse liste basıp çıkar)."""
    if who.strip().isdigit():
        return int(who)
    res = read.search_items(store.conn, who)
    rows = [r for r in res.rows if r["kind"] == "assignment"] if assignment else res.rows
    if len(rows) == 1:
        return int(rows[0]["id"])
    what = "ödev" if assignment else "kayıt"
    if not rows:
        typer.echo(f"{FAIL} '{who}' ile eşleşen {what} yok.")
    else:
        typer.echo(f"{WARN} '{who}' {len(rows)} {what} ile eşleşti; id ile seçin:")
        for r in rows[:20]:
            folder = f"{r['parent_title']}/" if r["parent_title"] else ""
            typer.echo(f"  [{r['id']}] {r['course_code'] or r['course_name']} · {folder}{r['title']}")
    raise typer.Exit(1)


def _live_or_exit(settings: Settings, store: Store, http: httpx.Client) -> LiveMoodle:
    token = _secret_store().get(MOODLE_TOKEN)
    if not token:
        typer.echo(f"{FAIL} token yok — önce `bilkent setup` çalıştırın.")
        raise typer.Exit(1)
    return LiveMoodle(MoodleClient(settings.moodle_base_url, http, token=token), store)


@app.command()
def download(
    who: str = typer.Argument(..., help="Kayıt id'si ya da arama metni (dosya, klasör, klasördeki dosya, ödev)."),
) -> None:
    """Bir dosyayı, klasörü ya da ödevin eklerini Moodle'dan indirir ([files] download_dir)."""
    settings = load_settings()
    store = _open_store(settings)
    item_id = _resolve_item_or_exit(store, who)
    with _http_client() as http:
        live = _live_or_exit(settings, store, http)
        try:
            result = live.download_item(item_id, settings.download_dir)
        except LiveError as exc:
            typer.echo(f"{FAIL} İndirilemedi: {exc.message} [{exc.code}]")
            raise typer.Exit(1) from None
    _echo_lines(render_download(download_view(result)))
    if result.failed:
        raise typer.Exit(1)


@app.command()
def submit(
    who: str = typer.Argument(..., help="Ödevin kayıt id'si ya da adı."),
    files: list[str] = typer.Argument(..., help="Yüklenecek dosya(lar)."),
) -> None:
    """Ödeve dosya yükler. Önce tam planı gösterip onay ister; taslaklı ödevde ayrıca 'gönder' onayı."""
    settings = load_settings()
    store = _open_store(settings)
    item_id = _resolve_item_or_exit(store, who, assignment=True)
    with _http_client() as http:
        live = _live_or_exit(settings, store, http)
        try:
            plan = live.prepare_submission(item_id, files, settings.home)
            out = live.submit(plan, _CliConfirm(settings.timezone))
        except LiveError as exc:
            typer.echo(f"{FAIL} Teslim yapılamadı: {exc.message} [{exc.code}]")
            raise typer.Exit(1) from None
    _echo_lines(render_outcome(outcome_view(plan, out, utc_now(), settings.timezone)))
    if out.outcome == "cancelled":
        raise typer.Exit(1)


_CONTROL = re.compile(r"[\x00-\x08\x0b-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069]")


def _mail_line(text: str) -> str:
    """Dış içerik terminale basılmadan önce: kontrol/yön karakterleri (ANSI kaçışları dahil) atılır."""
    return _CONTROL.sub("", text.replace("\t", "    "))


def _mail_text(text: str, width: int = 90) -> str:
    flat = " ".join(_mail_line(text).split())
    return flat if len(flat) <= width else flat[:width - 1] + "…"


def _mail_connector(settings: Settings, address: str, password: str) -> MailConnector:
    return MailConnector(address, password, host=settings.mail.imap_host, port=settings.mail.imap_port)


@app.command()
def mail(
    query: str = typer.Argument("", help="Aranacak kelime(ler) (konu, gönderen, gövde); boşsa son mailler."),
    course_name: str = typer.Option("", "--course", "-c", help="Yalnızca bu dersin mailleri.",
                                     autocompletion=complete_course),
    days: int = typer.Option(MAIL_DAYS, "--days", min=1, max=MAIL_MAX_DAYS, help="Kaç gün geriye bakılsın."),
    show: int = typer.Option(0, "--show", min=0, help="Bu id'deki mailin tamamını göster."),
    setup_: bool = typer.Option(False, "--setup", help="Mail adresini ve şifresini kaydeder (giriş sınanır)."),
    important: bool = typer.Option(False, "--important", "-i", help="Yalnızca önemli ya da yanıt bekleyen mailler."),
    triage: bool = typer.Option(False, "--triage",
                                help="Süz: kuralın karar veremediği mailleri modele sınıflandırt (model ayarlıysa)."),
    no_model: bool = typer.Option(False, "--no-model", help="--triage'da yalnızca kurallar; model çağrılmaz."),
) -> None:
    """Okul maili (lokal kopya): liste, arama ve tek mail. Salt okunur; mail göndermez.

    Mailleri `bilkent sync` çeker (IMAP, okundu işareti bile değişmez). İlk kurulum: `bilkent mail --setup`.
    """
    settings = load_settings()
    ensure_home(settings.home)
    if setup_:
        _mail_setup(settings)
        return
    store = _open_store(settings)
    now = utc_now()
    if triage:
        _mail_triage(settings, store, use_model=not no_model)
        return
    if show:
        d = build_mail_detail(store, now, settings.timezone, show)
        if d is None:
            typer.echo(f"{FAIL} Bu id'de mail yok.")
            raise typer.Exit(1)
        lines = [f"#{d['id']}  {_mail_text(d['untrusted_subject'] or '(konusuz)')}",
                 f"  Kimden: {_mail_text(d['untrusted_from'] or '-')}",
                 f"  Kime: {_mail_text(d['untrusted_to'] or '-')}"]
        if d["untrusted_cc"]:
            lines.append(f"  Bilgi: {_mail_text(d['untrusted_cc'])}")
        lines.append(f"  Tarih: {d['date_local'] or '-'}" + (f" · {d['course']}" if d["course"] else ""))
        if d.get("triage"):
            t = d["triage"]
            lines.append(f"  Süzme: {t['category']}, önem {t['importance']}"
                         + (", yanıt bekliyor" if t["needs_reply"] else "")
                         + (f" — {t['by']}: {_mail_text(t['untrusted_reason'] or '')}" if t["by"] else ""))
        if d["untrusted_attachments"]:
            lines.append(f"  Ekler: {', '.join(_mail_text(a) for a in d['untrusted_attachments'])}")
        lines += ["", *(_mail_line(ln) for ln in (d["untrusted_body"] or "").splitlines())]
        if d["truncated"]:
            lines.append("… (kısaltıldı)")
        _echo_lines(lines)
        return
    ref = _resolve_course_or_exit(store, course_name) if course_name else None
    data = build_mail_list(store, now, settings.timezone, query.strip(), ref, days, important_only=important)
    scope = f"{data['course']} · " if data["course"] else ""
    head = f"Mailler ({scope}son {data['days']} gün" + (f", \"{query.strip()}\"" if query.strip() else "") + ")"
    lines = [f"{head}: {data['total']}"]
    if not data["mails"]:
        lines.append("  yok")
    for m in data["mails"]:
        when = (m["date_local"] or "")[:16].replace("T", " ")
        course = f" [{m['course']}]" if m["course"] else ""
        clip = " 📎" if m.get("attachment_count") else ""
        t = m.get("triage") or {}
        mark = {"yüksek": "!", "düşük": "·"}.get(t.get("importance") or "", " ")
        tag = f" ({t['category']}{', yanıt bekliyor' if t.get('needs_reply') else ''})" if t else ""
        lines.append(f"{mark} #{m['id']:<5} {when}{course} {_mail_text(m['untrusted_subject'] or '(konusuz)')}{clip}{tag}")
        lines.append(f"         {_mail_text(m['untrusted_from'] or '-')}")
    if data["truncated"]:
        lines.append(f"  … ilk {data['count']} gösterildi; sorguyu daraltın.")
    lines.append("  Tamamı için: `bilkent mail --show ID`")
    _echo_lines([*lines, "", *render_freshness({"mail": source_freshness(store, now, settings.timezone, "mail")})])


@app.command()
def grades(
    course: str = typer.Argument("", help="Ders kodu ya da adı; boşsa tüm dersler.", autocompletion=complete_course),
    graded: bool = typer.Option(False, "--graded", "-g", help="Yalnızca notu girilmiş kalemler."),
) -> None:
    """Notlar, ders ders: Moodle not defteri esas; STARS notu yalnızca Moodle'da karşılığı yoksa.

    Hesap için `bilkent grade DERS` (hedef, final, FZ).
    """
    settings = load_settings()
    store = _open_store(settings)
    now = utc_now()
    ref = _resolve_course_or_exit(store, course) if course.strip() else None
    data = build_grades(store, now, settings.timezone, ref, graded_only=graded)
    _echo_lines([*render_grades(data), "", *render_freshness(data["freshness"])])


@app.command()
def draft(
    mail_id: int = typer.Argument(0, min=0, help="Yanıtlanacak mailin id'si (`bilkent mail` listesindeki #)."),
    intent: str = typer.Argument("", help="Ne demek istiyorsun, ör. \"cuma gelemem, telafi var mı diye sor\"."),
    list_: bool = typer.Option(False, "--list", "-l", help="Kayıtlı taslaklar."),
    show: int = typer.Option(0, "--show", min=0, help="Bu id'deki taslağı göster."),
    copy: bool = typer.Option(False, "--copy", "-c", help="Taslağı panoya kopyala."),
) -> None:
    """Mail yanıtı taslağı: model yazar, lokal kaydedilir. GÖNDERMEZ; kopyalayıp kendin gönderirsin.

    Alıcı ve konu yanıtlanan mailden gelir; model yalnızca gövdeyi yazar. Model ayarı: `bilkent model use …`.
    """
    settings = load_settings()
    store = _open_store(settings)
    tz = settings.timezone
    if list_:
        rows = list_drafts(store)
        typer.echo(f"Taslaklar ({len(rows)})" + ("" if rows else "\n  yok"))
        for r in rows:
            d = draft_view(r, tz)
            typer.echo(f"  #{d['id']:<4} {(d['created_local'] or '')[:16].replace('T', ' ')} "
                       f"{('[' + d['course'] + '] ') if d['course'] else ''}{_mail_text(d['subject'])} → {d['to'] or '-'}"
                       f" ({d['author']})")
        return
    if show:
        row = get_draft(store, show)
        if row is None:
            typer.echo(f"{FAIL} Bu id'de taslak yok.")
            raise typer.Exit(1)
        d = draft_view(row, tz)
    else:
        if not mail_id or not intent.strip():
            typer.echo(f"{FAIL} Kullanım: bilkent draft MAIL_ID \"ne demek istiyorsun\" (ya da --list, --show ID).")
            raise typer.Exit(1)
        if not settings.llm.model:
            typer.echo(f"{FAIL} Model ayarlı değil.\n{MODEL_HINT}")
            raise typer.Exit(1)
        typer.echo(f"Taslak modele yazdırılıyor: {settings.llm.provider} · {settings.llm.model}", err=True)
        try:
            with _llm_http_client(settings) as http:
                body = model_draft(_chat_model(settings, http), store, mail_id, intent, tz)
            push = _draft_pusher(settings, store)
            d = save_draft(store, mail_id, intent, body, author="model", now=utc_now(), tz=tz,
                           server=push is not None)
            if push is not None:
                push(d["id"])
                d = draft_view(get_draft(store, d["id"]), tz)
        except DraftError as exc:
            typer.echo(f"{FAIL} {exc.message}")
            raise typer.Exit(1) from None
        except LLMError as exc:
            typer.echo(f"{FAIL} {_llm_error_message(exc, settings)}")
            raise typer.Exit(1) from None
    text = draft_as_text(d)
    typer.echo(f"Taslak #{d['id']} (gönderilmedi)\n")
    typer.echo(text)
    if copy:
        if copy_to_clipboard(text):
            typer.echo(f"{OK} Panoya kopyalandı.")
        else:
            typer.echo(f"{WARN} Panoya kopyalanamadı (Linux'ta wl-copy, xclip ya da xsel gerekir).")
    else:
        typer.echo(f"Panoya kopyalamak için: bilkent draft --show {d['id']} --copy")


def _mail_triage(settings: Settings, store: Store, *, use_model: bool) -> None:
    model_out = None
    if use_model and settings.llm.model:
        typer.echo(f"Kuralın karar veremediği mailler modele veriliyor: {settings.llm.provider} · {settings.llm.model}")
        try:
            with _llm_http_client(settings) as http:
                model_out = run_triage(store, _chat_model(settings, http), settings.mail.address)
        except RemoteLLMNotAllowed:
            typer.echo(f"{WARN} Model bu bilgisayarda değil ve onaylı değil; yalnızca kurallar çalıştı.")
        except LLMError as exc:
            typer.echo(f"{WARN} Model çalışmadı ({_llm_error_message(exc, settings)}); yalnızca kurallar çalıştı.")
    elif use_model:
        typer.echo("Model ayarlı değil; yalnızca kurallar çalışıyor (model için: `bilkent model use …`).")
    out = model_out or run_triage(store, None, settings.mail.address)
    typer.echo(f"{OK} Süzüldü: kural {out.by_rule}, model {out.by_model}; bekleyen {out.pending}"
               + (f", modelin okuyamadığı {out.model_failed}" if out.model_failed else ""))
    if out.model_error:
        typer.echo(f"{WARN} Model yarıda kaldı ({out.model_error}); kalanlar sonraki --triage'da.")
    rows = store.conn.execute(
        "SELECT category, importance, COUNT(*) AS n FROM mails WHERE importance IS NOT NULL "
        "GROUP BY 1, 2 ORDER BY 3 DESC").fetchall()
    for r in rows:
        typer.echo(f"  {r['category']:<8} {r['importance']:<7} {r['n']}")
    typer.echo("Önemliler: `bilkent mail --important`")


def _mail_setup(settings: Settings) -> None:
    if not _is_interactive():
        typer.echo(f"{FAIL} Bu ayar yalnızca terminalden yapılır.")
        raise typer.Exit(1)
    secrets = _secret_store()
    if not secrets.is_secure():
        typer.echo(f"{FAIL} Güvenli keychain yok ({secrets.backend_name()}); şifre saklanamaz.")
        raise typer.Exit(1)
    typer.echo("Okul maili salt okunur biçimde okunur: gelen kutusu yalnızca okunur (okundu işareti bile değişmez),\n"
               "mail gönderilmez, silinmez, taşınmaz. Şifre bu bilgisayarın keychain'ine yazılır ve modele gitmez.\n"
               "Not: `bilkent stars auto-login disable` aynı mail şifresini de siler.")
    address = typer.prompt("Bilkent mail adresi", default=settings.mail.address or "").strip()
    password = _getpass("Mail şifresi (ekranda görünmez): ")
    if not (address and password):
        typer.echo(f"{FAIL} Eksik bilgi; hiçbir şey kaydedilmedi.")
        raise typer.Exit(1)
    health = _mail_connector(settings, address, password).health()
    if not health.ok:
        typer.echo(f"{FAIL} {_MAIL_ERR_TR.get(health.summary, health.summary)}; hiçbir şey kaydedilmedi.")
        raise typer.Exit(1)
    secrets.set(IMAP_PASSWORD, password)
    write_table_keys(settings.config_path, "mail", {"address": address})
    typer.echo(f"{OK} Mail girişi doğrulandı ve kaydedildi. Mailleri çekmek için: `bilkent sync`")


@app.command()
def features() -> None:
    """Asistanın neler yapabildiği: komutlar, tool'lar, veri kaynakları, sınırlar."""
    _echo_lines(render_features(build_features(build_registry().visible(),
                                               stars_auto_login=load_settings().stars.auto_login)))


schedule_app = typer.Typer(help="Arka plan sync'i ve sabah özeti (macOS launchd, Windows Görev Zamanlayıcı, "
                                 "Linux systemd).", no_args_is_help=True, cls=DescribedGroup)
app.add_typer(schedule_app, name="schedule")


def _scheduler():
    sched = schedule_backend()
    if sched is None:
        typer.echo(f"{FAIL} Bu işletim sisteminde arka plan işi desteklenmiyor ({sys.platform}).")
        raise typer.Exit(1)
    return sched


@schedule_app.command("install")
def schedule_install() -> None:
    """Arka plan sync'ini ve sabah özetini kurar ([sync] interval_minutes, [brief] time)."""
    settings = load_settings()
    ensure_home(settings.home)
    sched = _scheduler()
    try:
        if is_ephemeral(bilkent_executable()):
            typer.echo(f"{FAIL} uvx'in geçici ortamından arka plan işi kurulamaz (yol önbellekle silinir). "
                       "Önce `uv tool install bilkent-asistan`, sonra `bilkent schedule install`.")
            raise typer.Exit(1)
        paths = sched.install(settings)
    except (FileNotFoundError, RuntimeError) as exc:
        typer.echo(f"{FAIL} {exc}")
        raise typer.Exit(1) from None
    for path in paths:
        typer.echo(f"{OK} Kuruldu: {path}")
    exam = (f"; sınav yaklaşınca her {settings.sync.exam_day_minutes} dakikada"
            if settings.sync.tick_minutes < settings.sync.interval_minutes else "")
    typer.echo(f"  sync: her {settings.sync.interval_minutes} dakikada bir{exam} ve oturum açılınca "
               f"(log {settings.logs_dir / 'sync.log'})")
    notify = "bildirimle" if settings.notify.enabled else "bildirimsiz ([notify] enabled = false)"
    typer.echo(f"  özet: her gün {settings.brief.time_text}, {notify} (log {settings.logs_dir / 'brief.log'})")


@schedule_app.command("uninstall")
def schedule_uninstall() -> None:
    """Arka plan sync'ini ve sabah özetini kaldırır."""
    removed = _scheduler().uninstall()
    typer.echo(f"{OK} Kaldırıldı." if removed else "Kurulu değildi.")


@schedule_app.command("status")
def schedule_status() -> None:
    """Arka plan sync'inin durumu ve son sync."""
    settings = load_settings()
    sched = _scheduler()
    for st in sched.status():
        name = "sync" if st.label == sched.SYNC_LABEL else f"özet ({settings.brief.time_text})"
        typer.echo(f"{name}")
        typer.echo(f"  {OK if st.installed else '-'} dosya: {st.plist}{'' if st.installed else ' (yok)'}")
        typer.echo(f"  {OK if st.loaded else '-'} {sched.NAME}: {'yüklü' if st.loaded else 'yüklü değil'}"
                   + (f" ({st.detail})" if st.detail else ""))
    if settings.db_path.exists():
        store = Store(connect(settings.db_path))
        typer.echo(f"  {_freshness_line(ToolContext(store=store, clock=utc_now, tz=settings.timezone))}")


stars_app = typer.Typer(help="STARS: komutsuz çalışınca özet (GPA, bugün/yarın dersler, sınavlar, devam); "
                             "alt komutlar giriş, okuma, durum ve çıkış içindir.", invoke_without_command=True,
                        cls=DescribedGroup)
app.add_typer(stars_app, name="stars")


@stars_app.callback()
def stars_overview(ctx: typer.Context) -> None:
    """Komutsuz: STARS özeti — GPA/CGPA, bugün ve yarın dersler, yaklaşan sınavlar, devam."""
    if ctx.invoked_subcommand is not None:
        return
    settings = load_settings()
    store = _open_store(settings)
    _echo_lines(render_overview(build_overview(store, utc_now(), settings.timezone)))



@stars_app.command("login")
def stars_login(
    auto: bool = typer.Option(False, "--auto", help="Otomatik girişi şimdi dene (açıksa)."),
) -> None:
    """Görünür bir Chrome penceresi açar; şifre ve doğrulama kodunu sen girersin, araç oturumu devralır."""
    settings = load_settings()
    ensure_home(settings.home)
    if auto:
        store = _open_store(settings)
        typer.echo("STARS otomatik giriş deneniyor (görünmez tarayıcı, kod Bilkent mailinden okunur)…")
        try:
            _stars_auto_login(settings, store)
        except LoginError as exc:
            typer.echo(f"{FAIL} Otomatik giriş olmadı: {_auto_reason('auto_' + exc.code)}. "
                       "Tekrar denenmez; `bilkent stars login` ile elle girebilirsin.")
            raise typer.Exit(1) from None
        typer.echo(f"{OK} STARS oturumu kaydedildi (otomatik giriş).")
        _echo_cookie_summary(settings)
        return
    if not _is_interactive():
        typer.echo(f"{FAIL} STARS girişi yalnızca terminalden, elle yapılır.")
        raise typer.Exit(1)
    typer.echo("STARS giriş penceresi açılıyor. Şifreni ve doğrulama kodunu pencereye gir; araç "
               "hiçbir alana yazmaz. STARS ana sayfası açılınca pencere kendiliğinden kapanır (en çok 5 dk).")
    try:
        recorded = _stars_login(settings) or []
    except LoginError as exc:
        msg = {"cancelled": "pencere kapatıldı, giriş yapılmadı",
               "timeout": "5 dakika içinde giriş tamamlanmadı",
               "browser": f"tarayıcı açılamadı ({exc.detail})"}.get(exc.code, exc.code)
        typer.echo(f"{FAIL} STARS girişi: {msg}. Kayıtlı oturum değişmedi.")
        raise typer.Exit(1) from None
    store = _open_store(settings)
    with store.transaction():
        store.set_meta(STARS_LOGIN_AT, to_iso(utc_now()))
        store.conn.execute("DELETE FROM meta WHERE key = ?", (STARS_LOGIN_NEEDED,))
    typer.echo(f"{OK} STARS oturumu kaydedildi: {settings.stars_state_path} (yalnızca sen okuyabilirsin)")
    _echo_cookie_summary(settings)
    if recorded:
        typer.echo(f"  giriş sayfalarının yapısı (değerler silinmiş) kaydedildi: {len(recorded)} sayfa → "
                   f"{recorded[0].parent}")


def _echo_cookie_summary(settings: Settings) -> None:
    tz = ZoneInfo(settings.timezone)
    for c in cookie_summary(settings.stars_state_path):
        until = f"{c.expires_at.astimezone(tz):%d.%m %H:%M}" if c.expires_at else "oturum çerezi"
        typer.echo(f"  çerez {c.name} @ {c.domain}: {until}")


@stars_app.command("status")
def stars_status(
    check: bool = typer.Option(False, "--check", help="Oturumun hâlâ açık olduğunu tek bir istekle dene."),
) -> None:
    """Kayıtlı STARS oturumu: ne zaman açıldı, çerezlerin bitişi, (--check) hâlâ geçerli mi."""
    settings = load_settings()
    if not has_state(settings):
        typer.echo("- Kayıtlı STARS oturumu yok — `bilkent stars login`.")
        raise typer.Exit(0)
    store = _open_store(settings)
    login_at = store.get_meta(STARS_LOGIN_AT)
    if login_at:
        age = utc_now() - from_iso(login_at)
        typer.echo(f"Oturum açıldı: {_local_short(login_at, settings)} ({humanize(age)} önce)")
    _echo_cookie_summary(settings)
    if settings.stars.auto_login:
        typer.echo(f"Otomatik giriş: açık · bugün {attempts_today(store, utc_now(), settings.timezone)} deneme")
        if store.get_meta(BAD_PASSWORD):
            typer.echo(f"{WARN} STARS şifreyi reddetti; otomatik giriş durdu — `bilkent stars auto-login enable`")
    if store.get_meta(STARS_LOGIN_NEEDED):
        typer.echo(f"{WARN} Son okumada oturum bitmişti — `bilkent stars login`")
    if check:
        with StarsSession(settings, _stars_http) as sess:
            try:
                valid = sess.client.session_valid()
            except StarsError as exc:
                typer.echo(f"{FAIL} STARS'a ulaşılamadı: {exc.code}")
                raise typer.Exit(1) from None
        typer.echo(f"{OK} Oturum geçerli." if valid else f"{WARN} Oturum bitmiş — `bilkent stars login`.")
        if not valid:
            raise typer.Exit(1)


def _local_short(iso: str, settings: Settings) -> str:
    return f"{from_iso(iso).astimezone(ZoneInfo(settings.timezone)):%d.%m %H:%M}"


@stars_app.command("sync")
def stars_sync() -> None:
    """Yalnızca STARS'ı okur (sınav, not, devam, program). Oturum yoksa ya da bittiyse giriş penceresini önerir."""
    settings = load_settings()
    ensure_home(settings.home)
    outcome = _run_stars_sync(settings)
    problem = outcome.problems.get("stars") or ""
    if outcome.auto_login_failure or problem.startswith("auto_"):
        typer.echo(f"{WARN} Otomatik giriş olmadı: {_auto_reason(outcome.auto_login_failure or problem)}")
    if (problem in ("no_session", "session_expired") or problem.startswith("auto_")) and _is_interactive():
        what = "Kayıtlı oturum yok" if problem == "no_session" else "Oturum bitmiş"
        if not typer.confirm(f"{what}. Giriş penceresi açılsın mı?", default=True):
            raise typer.Exit(1)
        stars_login(auto=False)
        outcome = _run_stars_sync(settings)
    if outcome.locked:
        typer.echo(f"{WARN} Başka bir sync sürüyor; bitince tekrar deneyin.")
        raise typer.Exit(1)
    _refresh_calendar(settings)
    _echo_stars(outcome, settings)
    _echo_unseen_hint(settings)
    if not outcome.ok:
        raise typer.Exit(1)


def _run_stars_sync(settings: Settings):
    return run_sync(settings, secrets=_secret_store(), http_factory=_http_client, clock=utc_now,
                    notifier=StampOnlyNotifier(), moodle=False, stars="force", stars_http_factory=_stars_http,
                    auto_login=_auto_fn(settings), mail=False)


_AUTO_REASONS = {
    "auto_disabled": "kapalı (`bilkent stars auto-login enable`)",
    "auto_not_ready": ("henüz açılmadı: STARS kodu önce SMS'le gönderiyor; e-posta seçimi yazıldı ama "
                       "'Try Another Way' sonrası sayfa henüz kaydedilmedi; şimdilik `bilkent stars login`"),
    "auto_no_credentials": "kullanıcı adı, mail adresi ya da şifreler eksik (`bilkent stars auto-login enable`)",
    "auto_limit": "arka plan bugün zaten denedi (arka planda günde 1); elle `bilkent stars login --auto`",
    "auto_bad_password": ("STARS şifreyi daha önce reddetti; hesap kilitlenmesin diye durdu — şifreyi "
                          "`bilkent stars auto-login enable` ile yeniden gir"),
    "auto_bad_credentials": "STARS şifresi kabul edilmedi (`bilkent stars auto-login enable` ile yenile)",
    "auto_imap_login": "mail şifresi kabul edilmedi",
    "auto_imap_connect": "Bilkent mail sunucusuna bağlanılamadı",
    "auto_imap_not_found": "90 saniye içinde kod maili gelmedi",
    "auto_code_page": "kod sayfası tanınmadı (~/.bilkent-asistan/stars/last-code-page.html kaydedildi)",
    "auto_code_rejected": "kod kabul edilmedi",
    "auto_email_option": ("kod sayfasında e-posta seçeneği bulunamadı "
                          "(~/.bilkent-asistan/stars/last-code-page.html kaydedildi)"),
    "auto_unexpected_page": "beklenmeyen giriş sayfası",
    "auto_browser": "tarayıcı açılamadı",
    "auto_timeout": "sayfa zamanında yanıt vermedi",
    "auto_not_verified": "giriş sonrası oturum doğrulanamadı",
}


def _auto_reason(code: str) -> str:
    return _AUTO_REASONS.get(code, code)


auto_app = typer.Typer(help="M2b: STARS'a otomatik giriş (varsayılan kapalı).", no_args_is_help=True,
                       cls=DescribedGroup)
stars_app.add_typer(auto_app, name="auto-login")


@auto_app.command("enable")
def auto_login_enable() -> None:
    """Otomatik girişi açar: STARS ve mail şifreleri keychain'e yazılır (önce açık onay istenir)."""
    settings = load_settings()
    ensure_home(settings.home)
    if not _is_interactive():
        typer.echo(f"{FAIL} Bu ayar yalnızca terminalden yapılır.")
        raise typer.Exit(1)
    secrets = _secret_store()
    if not secrets.is_secure():
        typer.echo(f"{FAIL} Güvenli keychain yok ({secrets.backend_name()}); şifreler saklanamaz.")
        raise typer.Exit(1)
    typer.echo("Otomatik giriş açılırsa:\n"
               "  - STARS şifren ve Bilkent mail şifren bu bilgisayarın keychain'ine yazılır;\n"
               "  - oturum bittiğinde araç görünmez bir tarayıcıda şifreni girer, doğrulama kodunu Bilkent\n"
               "    mailinden salt okunur olarak okur (okundu işareti bile değişmez); kod ve şifre modele gitmez;\n"
               "  - elle denemede sınır yok, arka planda günde 1; başarısız deneme kendiliğinden tekrarlanmaz;\n"
               "  - STARS şifreyi reddederse otomatik giriş, şifre yeniden girilene kadar durur;\n"
               "  - STARS kodu önce SMS'le gönderir; her denemede telefonuna da SMS gelebilir;\n"
               "  - bu bilgisayara erişen biri STARS'ına da erişebilir.")
    if not typer.confirm("Açılsın mı?", default=False):
        typer.echo("Değişiklik yapılmadı.")
        raise typer.Exit(0)
    username = typer.prompt("STARS kullanıcı adı (Bilkent ID)", default=settings.stars.username or "").strip()
    stars_pw = _getpass("STARS şifresi (ekranda görünmez): ")
    address = typer.prompt("Bilkent mail adresi", default=settings.mail.address or "").strip()
    imap_pw = stars_pw if typer.confirm("Mail şifren STARS şifrenle aynı mı?", default=True) \
        else _getpass("Mail şifresi (ekranda görünmez): ")
    if not (username and stars_pw and address and imap_pw):
        typer.echo(f"{FAIL} Eksik bilgi; hiçbir şey kaydedilmedi.")
        raise typer.Exit(1)
    try:
        _code_fetcher(settings, address, imap_pw).check_login()
    except ImapCodeError as exc:
        msg = "mail şifresi kabul edilmedi" if exc.code == "login" else "mail sunucusuna bağlanılamadı"
        typer.echo(f"{FAIL} {msg}; hiçbir şey kaydedilmedi.")
        raise typer.Exit(1) from None
    secrets.set(STARS_PASSWORD, stars_pw)
    secrets.set(IMAP_PASSWORD, imap_pw)
    store = _open_store(settings)
    with store.transaction():
        store.conn.execute("DELETE FROM meta WHERE key = ?", (BAD_PASSWORD,))
    write_table_keys(settings.config_path, "stars", {"auto_login": True, "username": username})
    write_table_keys(settings.config_path, "mail", {"address": address})
    typer.echo(f"{OK} Otomatik giriş açıldı (mail girişi doğrulandı; STARS şifresi ilk denemede sınanacak).")
    typer.echo("  Şimdi denemek için: `bilkent stars login --auto`")


@auto_app.command("disable")
def auto_login_disable() -> None:
    """Otomatik girişi kapatır ve iki şifreyi keychain'den siler."""
    settings = load_settings()
    secrets = _secret_store()
    secrets.delete(STARS_PASSWORD)
    secrets.delete(IMAP_PASSWORD)
    write_table_keys(settings.config_path, "stars", {"auto_login": False})
    typer.echo(f"{OK} Otomatik giriş kapatıldı; şifreler keychain'den silindi.")


@stars_app.command("install-browser")
def stars_install_browser() -> None:
    """Chrome yoksa STARS girişi için Playwright'ın Chromium'unu indirir (~150 MB, bir kez)."""
    typer.echo("Playwright Chromium indiriliyor (yalnızca STARS girişi için kullanılır)…")
    res = subprocess.run([sys.executable, "-m", "playwright", "install", "chromium"], check=False)
    if res.returncode != 0:
        typer.echo(f"{FAIL} İndirme başarısız ({res.returncode}).")
        raise typer.Exit(1)
    typer.echo(f"{OK} Chromium kuruldu. Chrome bulunamazsa STARS girişi bunu kullanır.")


@stars_app.command("logout")
def stars_logout() -> None:
    """Kayıtlı STARS oturum dosyasını siler (STARS'taki oturumu kapatmaz; tarayıcıdan çıkış yapılabilir)."""
    settings = load_settings()
    removed = delete_state(settings.stars_state_path)
    typer.echo(f"{OK} STARS oturum dosyası silindi." if removed else "Kayıtlı oturum yoktu.")


model_app = typer.Typer(
    help="Model sağlayıcısı ve API key'leri: ollama (yerel), openai, gemini, anthropic, openrouter.",
    no_args_is_help=True,
    cls=DescribedGroup,
)
app.add_typer(model_app, name="model")

MODEL_LIST_FILTER_AT = 30  # bundan uzun listede önce filtre kelimesi sorulur


def _provider_or_exit(name: str) -> Provider:
    provider = get_provider(name)
    if provider is None:
        typer.echo(f"{FAIL} Bilinmeyen sağlayıcı: {name}. Seçenekler: {', '.join(PROVIDERS)}")
        raise typer.Exit(1)
    return provider


def _secure_store_or_exit() -> SecretStore:
    store = _secret_store()
    if not store.is_secure():
        typer.echo(f"{FAIL} Güvenli bir keychain bulunamadı ({store.backend_name()}); key kaydedilmedi.")
        _echo_keyring_hint()
        raise typer.Exit(1)
    return store


def _paste_key(provider: Provider) -> str:
    if provider.key_help_url:
        typer.echo(f"{provider.label} API key'i: {provider.key_help_url}")
    key = _getpass(f"{provider.label} API key'ini yapıştır (ekranda görünmez): ").strip()
    if not key:
        typer.echo(f"{FAIL} Key boş olamaz.")
        raise typer.Exit(1)
    return key


def _fetch_models(settings: Settings, provider: Provider, key: str | None) -> list[str] | None:
    """Model listesi; aynı zamanda key'in doğrulaması. Key reddedilirse çıkar, başka hata None döner."""
    with _llm_http_client(settings) as http:
        try:
            return list_models(http, provider, key)
        except LLMError as exc:
            if exc.code in ("http_401", "http_403"):
                detail = f": {exc.detail}" if exc.detail else ""
                typer.echo(f"{FAIL} {provider.label} key'i kabul etmedi{detail}. Hiçbir şey kaydedilmedi.")
                raise typer.Exit(1) from None
            typer.echo(f"{WARN} Model listesi alınamadı ({_llm_error_message(exc, settings, provider)}).")
            return None


def _choose_model(models: list[str] | None, given: str | None) -> str:
    if given:
        name = given.strip().removeprefix("models/")
        if models and name not in models:
            typer.echo(f"{WARN} `{name}` sağlayıcının listesinde yok; yine de kullanılacak.")
        return name
    if not models:
        return typer.prompt("Model adı").strip()
    candidates = models
    while len(candidates) > MODEL_LIST_FILTER_AT:
        word = typer.prompt(f"{len(candidates)} model var. Filtre kelimesi (ör. flash, mini, sonnet)",
                            default="").strip().casefold()
        if not word:
            break
        hits = [m for m in models if word in m.casefold()]
        if hits:
            candidates = hits
        else:
            typer.echo(f"  `{word}` içeren model yok.")
    for i, name in enumerate(candidates, 1):
        typer.echo(f"  {i:>3}. {name}")
    choice = typer.prompt("Numara ya da model adı").strip()
    if choice.isdigit() and 1 <= int(choice) <= len(candidates):
        return candidates[int(choice) - 1]
    return choice.removeprefix("models/")


def _leaves_machine(settings: Settings, provider: Provider, model: str) -> str | None:
    """Veri bu bilgisayardan çıkacaksa nereye gittiği, çıkmayacaksa None."""
    if provider.needs_key:
        return provider.label
    if CLOUD_NAME_RE.search(model):
        return "ollama.com (Ollama bulut modeli)"
    with _llm_http_client(settings) as http:
        host = ollama_remote_host(http, provider.base_url, model)
    return f"{redact(host)} (Ollama bulut modeli)" if host else None


@model_app.command("use")
def model_use(
    provider_name: str = typer.Argument(..., metavar="SAĞLAYICI",
                                        help="ollama, openai, gemini, anthropic ya da openrouter",
                                        autocompletion=complete_provider),
    model: str | None = typer.Option(None, "--model", "-m", help="Model adı; verilmezse listeden seçilir."),
    new_key: bool = typer.Option(False, "--new-key", help="Kayıtlı key yerine yenisini yapıştır."),
) -> None:
    """Sağlayıcı ve model seçer; gerekirse API key'i sorar, keychain'e ve config.toml'a yazar."""
    settings = load_settings()
    provider = _provider_or_exit(provider_name)
    key: str | None = None
    pasted = False
    if provider.needs_key:
        store = _secure_store_or_exit()
        key = None if new_key else store.get(provider.key_name)
        if key is None:
            key = _paste_key(provider)
            pasted = True
    else:
        store = _secret_store()

    models = _fetch_models(settings, provider, key)
    if models is not None:
        typer.echo(f"{OK} {provider.label}: {len(models)} model" + (" (key geçerli)" if key else ""))
    name = _choose_model(models, model)
    if not name:
        typer.echo(f"{FAIL} Model adı boş olamaz.")
        raise typer.Exit(1)

    remote = _leaves_machine(settings, provider, name)
    if remote:
        typer.echo("")
        typer.echo(f"{WARN} `bilkent ask` sorduğun soruyu ve modelin okuduğu Moodle verisini (ödevler, "
                   f"notlar, duyurular, dosya adları, katılımcılar) {remote} sunucularına gönderecek. "
                   "Veri bu bilgisayardan çıkar.")
        if not typer.confirm("Onaylıyor musun?", default=False):
            typer.echo("Değişiklik yapılmadı.")
            raise typer.Exit(0)

    if pasted and key:
        store.set(provider.key_name, key)
        typer.echo(f"{OK} Key keychain'e kaydedildi ({store.backend_name()}).")
    del key
    ensure_home(settings.home)
    write_llm_section(settings.config_path, provider=provider.name, model=name, allow_remote=bool(remote))
    typer.echo(f"{OK} config.toml: provider = {provider.name}, model = {name}, "
               f"allow_remote = {'true' if remote else 'false'}")
    typer.echo('Şimdi: bilkent ask "Bu hafta ne var?"')


@model_app.command("key")
def model_key(provider_name: str = typer.Argument(..., metavar="SAĞLAYICI",
                                                  help="openai, gemini, anthropic ya da openrouter",
                                                  autocompletion=complete_provider)) -> None:
    """Bir sağlayıcının API key'ini yapıştırır ya da değiştirir (önce doğrulanır)."""
    settings = load_settings()
    provider = _provider_or_exit(provider_name)
    if not provider.needs_key:
        typer.echo(f"{FAIL} {provider.label} API key istemez.")
        raise typer.Exit(1)
    store = _secure_store_or_exit()
    key = _paste_key(provider)
    models = _fetch_models(settings, provider, key)
    if models is None and not typer.confirm("Key doğrulanamadı. Yine de kaydedilsin mi?", default=False):
        typer.echo("Değişiklik yapılmadı.")
        raise typer.Exit(1)
    store.set(provider.key_name, key)
    del key
    typer.echo(f"{OK} {provider.label} key'i keychain'e kaydedildi ({store.backend_name()}).")


@model_app.command("forget")
def model_forget(provider_name: str = typer.Argument(..., metavar="SAĞLAYICI", help="Key'i silinecek sağlayıcı.",
                                                     autocompletion=complete_provider)) -> None:
    """Bir sağlayıcının API key'ini keychain'den siler."""
    settings = load_settings()
    provider = _provider_or_exit(provider_name)
    store = _secret_store()
    had = store.get(provider.key_name) is not None
    store.delete(provider.key_name)
    typer.echo(f"{OK} {provider.label} key'i silindi." if had else f"{provider.label} için kayıtlı key yoktu.")
    if had and settings.llm.provider == provider.name and provider.needs_key:
        typer.echo(f"{WARN} Etkin sağlayıcı bu; `bilkent ask` key olmadan çalışmaz. "
                   "`bilkent model use <sağlayıcı>` ile değiştir.")


@model_app.command("status")
def model_status() -> None:
    """Etkin sağlayıcı ve model; hangi sağlayıcıların key'i kayıtlı (key'in kendisi gösterilmez)."""
    settings = load_settings()
    for line in _model_lines(settings, _secret_store()):
        typer.echo(line)


def _model_lines(settings: Settings, store: SecretStore) -> list[str]:
    llm = settings.llm
    provider = get_provider(llm.provider)
    lines = [f"  sağlayıcı: {llm.provider}" + ("" if provider else f" {FAIL} bilinmiyor"),
             f"  model: {llm.model or '(yok)'}",
             f"  adres: {redact(llm.base_url)}",
             f"  uzak model izni (allow_remote): {'açık' if llm.allow_remote else 'kapalı'}",
             "  sync'te mail süzme modeli ([mail] model_triage): "
             + ("açık" if settings.mail.model_triage else "kapalı (yalnızca kurallar; elle: `bilkent mail --triage`)")]
    lines.append("  API key'leri (keychain):")
    for p in PROVIDERS.values():
        if not p.needs_key:
            continue
        has = store.get(p.key_name) is not None
        active = " ← etkin" if p.name == llm.provider else ""
        lines.append(f"    {OK if has else '-'} {p.name}: {'var' if has else 'yok'}{active}")
    return lines


MODEL_HINT = """\
Yerel model (veri bilgisayardan çıkmaz), Ollama'da yüklü ve tool calling destekleyen:

  bilkent model use ollama --model qwen3:8b     # `ollama list` ile yüklü modellere bakın

Ya da API key ile bulut modeli (Moodle verin o sağlayıcıya gider, komut onay ister):

  bilkent model use gemini       # ya da openai, anthropic, openrouter"""


mcp_app = typer.Typer(invoke_without_command=True, cls=DescribedGroup)
app.add_typer(mcp_app, name="mcp")


@mcp_app.callback()
def mcp(ctx: typer.Context) -> None:
    """MCP sunucusunu stdio'da çalıştırır (Claude Desktop vb. başlatır; elle çalıştırmak gerekmez).

    READ tool'larının hepsi ve onaylı iki lokal yazma (save_grade_weights, set_grade_score) açılır.
    Moodle'a teslim yok, STARS'a giriş yok; canlı Moodle yalnızca indirme/kişi yenileme yolundan.
    İstemciye kaydetmek için: `bilkent mcp install`.
    """
    if ctx.invoked_subcommand is not None:
        return
    import anyio

    from bilkent_asistan.interfaces.mcp_server import build_server, serve_stdio

    settings = load_settings()
    store = _open_store(settings)
    with contextlib.ExitStack() as stack:
        ctx = ToolContext(store=store, clock=utc_now, tz=settings.timezone,
                          live=_live_moodle(settings, store, stack,
                                            window=timedelta(minutes=MCP_WINDOW_MINUTES),
                                            unlimited_downloads=True),
                          download_root=settings.download_dir, app_home=settings.home,
                          push_draft=_draft_pusher(settings, store))
        anyio.run(serve_stdio, build_server(ctx, verbosity=settings.mcp.verbosity))


def _draft_pusher(settings: Settings, store: Store):
    """`[mail] server_drafts = true` ise taslağı sunucudaki Drafts klasörüne yazan çağrı (gönderme yok)."""
    from bilkent_asistan.services.sync import draft_pusher

    return draft_pusher(settings, store, _secret_store())


@app.command(hidden=True)
def api(
    port: int = typer.Option(0, "--port", help="0: rastgele boş port."),
    watch_parent: bool = typer.Option(False, "--watch-parent", help="stdin kapanınca kapan (Tauri için)."),
) -> None:
    """Masaüstü uygulamasının köprüsü: 127.0.0.1'de token'lı HTTP API (port ve token stdout'a JSON)."""
    try:
        from bilkent_asistan.interfaces.api import serve
    except ImportError:
        typer.echo(f"{FAIL} Bu komut `bilkent-asistan[app]` ister (fastapi, uvicorn).")
        raise typer.Exit(1) from None
    settings = load_settings()
    ensure_home(settings.home)
    store = Store(connect(settings.db_path, check_same_thread=False))  # api.py erişimi kilitle sıralar
    with contextlib.ExitStack() as stack:
        def make_ctx() -> ToolContext:
            return ToolContext(store=store, clock=utc_now, tz=settings.timezone,
                               live=_live_moodle(settings, store, stack,
                                                 window=timedelta(minutes=MCP_WINDOW_MINUTES),
                                                 unlimited_downloads=True),
                               download_root=settings.download_dir, app_home=settings.home,
                               push_draft=_draft_pusher(settings, store),
                               stars_auto_login=settings.stars.auto_login)

        serve(settings, make_ctx, port=port, watch_parent=watch_parent)


MCP_CLIENTS = ("claude-desktop", "claude-code", "antigravity")


def _complete_mcp_client(incomplete: str) -> list[str]:
    return [c for c in MCP_CLIENTS if c.startswith(incomplete)]


def _mcp_entry_or_exit() -> mcp_clients.ServerEntry:
    try:
        return mcp_clients.server_entry()
    except FileNotFoundError as exc:
        typer.echo(f"{FAIL} {exc}")
        raise typer.Exit(1) from None


def _mcp_install_json_client(
    entry: mcp_clients.ServerEntry,
    yes: bool,
    *,
    path: Path,
    label: str,
    locative: str,
    restart_hint: str,
    privacy_note: str,
) -> None:
    try:
        plan = mcp_clients.plan_desktop_install(path, entry)
    except (ValueError, json.JSONDecodeError) as exc:
        typer.echo(f"{FAIL} {path} okunamadı ({exc}); dosyaya dokunulmadı.")
        raise typer.Exit(1) from None
    if plan.existing_name:
        typer.echo(f"{WARN} Bu sunucu {locative} zaten '{plan.existing_name}' adıyla kayıtlı; "
                   f"'{mcp_clients.SERVER_NAME}' eklenirse tool'lar iki kez görünür.")
    if not plan.changed:
        typer.echo(f"{OK} {label}: zaten kayıtlı ({path}).")
        return
    typer.echo(f"{label} ayarı: {path}")
    typer.echo(f"  mcpServers.{mcp_clients.SERVER_NAME} = "
               + json.dumps(entry.as_json(), ensure_ascii=False))
    typer.echo("  Diğer ayarlar ve sunucular olduğu gibi kalır; eski dosya .bak olarak saklanır.")
    if not yes and not typer.confirm("Yazılsın mı?", default=True):
        typer.echo("Değişiklik yapılmadı.")
        return
    mcp_clients.apply_desktop(plan)
    typer.echo(f"{OK} Kaydedildi. {restart_hint}")
    typer.echo(f"  Not: {privacy_note}")


def _mcp_install_desktop(entry: mcp_clients.ServerEntry, yes: bool) -> None:
    _mcp_install_json_client(
        entry,
        yes,
        path=mcp_clients.claude_desktop_config_path(),
        label="Claude Desktop",
        locative="Claude Desktop'ta",
        restart_hint="Claude Desktop'ı tamamen kapatıp yeniden aç.",
        privacy_note="Claude'un gördüğü veri (notlar, mailler, syllabus) Claude'un modeline gider.",
    )


def _mcp_install_antigravity(entry: mcp_clients.ServerEntry, yes: bool) -> None:
    _mcp_install_json_client(
        entry,
        yes,
        path=mcp_clients.antigravity_config_path(),
        label="Antigravity",
        locative="Antigravity'de",
        restart_hint="Antigravity'de yeni konuşma başlat ya da MCP sunucularını yenile.",
        privacy_note="Antigravity'nin gördüğü veri (notlar, mailler, syllabus) seçili modele gider.",
    )


def _mcp_install_code(entry: mcp_clients.ServerEntry, yes: bool) -> None:
    cmd = mcp_clients.claude_code_command(entry)
    shown = subprocess.list2cmdline(cmd) if sys.platform == "win32" else " ".join(shlex.quote(c) for c in cmd)
    claude = shutil.which("claude")
    if claude is None:
        typer.echo(f"Claude Code bulunamadı; kurulunca şunu çalıştır:\n  {shown}")
        return
    typer.echo(f"Claude Code: {shown}")
    if not yes and not typer.confirm("Çalıştırılsın mı?", default=True):
        typer.echo("Değişiklik yapılmadı.")
        return
    res = subprocess.run([claude, *cmd[1:]], check=False)
    typer.echo(f"{OK} Claude Code'a eklendi." if res.returncode == 0
               else f"{FAIL} claude mcp add başarısız ({res.returncode}).")


@mcp_app.command("install")
def mcp_install(
    client: str = typer.Option("claude-desktop", "--client",
                               help="claude-desktop, claude-code ya da antigravity.",
                               autocompletion=_complete_mcp_client),
    yes: bool = typer.Option(False, "--yes", "-y", help="Onay sormadan yaz."),
) -> None:
    """MCP sunucusunu Claude Desktop, Claude Code ya da Antigravity'ye kaydeder; ayar dosyasına yalnızca bu kaydı yazar."""
    if client not in MCP_CLIENTS:
        typer.echo(f"{FAIL} Bilinmeyen istemci: {client} ({', '.join(MCP_CLIENTS)}).")
        raise typer.Exit(2)
    entry = _mcp_entry_or_exit()
    if client == "claude-desktop":
        _mcp_install_desktop(entry, yes)
    elif client == "antigravity":
        _mcp_install_antigravity(entry, yes)
    else:
        _mcp_install_code(entry, yes)


def _mcp_remove_json_client(path: Path, label: str, locative: str) -> None:
    try:
        removed = mcp_clients.remove_desktop(path)
    except (ValueError, json.JSONDecodeError) as exc:
        typer.echo(f"{FAIL} {path} okunamadı ({exc}); dosyaya dokunulmadı.")
        raise typer.Exit(1) from None
    typer.echo(f"{OK} {label} kaydı silindi." if removed else f"{locative} kayıt yoktu.")


@mcp_app.command("uninstall")
def mcp_uninstall(
    client: str | None = typer.Option(None, "--client",
                                      help="claude-desktop, antigravity ya da claude-code (verilmezse ikisinden de siler).",
                                      autocompletion=_complete_mcp_client),
) -> None:
    """Claude Desktop ve/veya Antigravity ayarından bilkent-asistan kaydını siler (diğer sunuculara dokunmaz)."""
    if client is not None and client not in MCP_CLIENTS:
        typer.echo(f"{FAIL} Bilinmeyen istemci: {client} ({', '.join(MCP_CLIENTS)}).")
        raise typer.Exit(2)
    if client in (None, "claude-desktop"):
        _mcp_remove_json_client(mcp_clients.claude_desktop_config_path(), "Claude Desktop", "Claude Desktop'ta")
    if client in (None, "antigravity"):
        _mcp_remove_json_client(mcp_clients.antigravity_config_path(), "Antigravity", "Antigravity'de")
    if client in (None, "claude-code"):
        typer.echo("  Claude Code için: claude mcp remove bilkent-asistan")


@app.command()
def ask(question: str = typer.Argument(..., help="Soru, ör. \"Bu hafta ne var?\"")) -> None:
    """Lokal Moodle verisi üzerinde soru sorar (model + READ tool'ları). Sync tetiklemez."""
    settings = load_settings()
    if not settings.llm.model:
        typer.echo(f"{FAIL} Model ayarlı değil.\n{MODEL_HINT}")
        raise typer.Exit(1)
    ensure_home(settings.home)
    store = Store(connect(settings.db_path))
    base_url = redact(settings.llm.base_url)

    with contextlib.ExitStack() as stack:
        http = stack.enter_context(_llm_http_client(settings))
        try:
            model = _chat_model(settings, http)
        except RemoteLLMNotAllowed as exc:
            if exc.code == "cloud_model":
                where = f" ({exc.detail})" if exc.detail else ""
                typer.echo(f"{FAIL} `{settings.llm.model}` bir bulut modeli{where}: adres localhost olsa da "
                           "istekler dışarıdaki sunucuya gider ve Moodle verin de onunla gider. Yerel bir "
                           "model seç (`ollama list`'te boyutu GB olanlar) ya da bilerek istiyorsan "
                           "config.toml'da [llm] allow_remote = true yaz.")
            else:
                typer.echo(f"{FAIL} Model adresi bu bilgisayar değil ({base_url}). Uzak model kullanılırsa "
                           "Moodle verin dışarı gider. Bilerek istiyorsan `bilkent model use "
                           f"{settings.llm.provider}` ile onayla ya da config.toml'da "
                           "[llm] allow_remote = true yaz.")
            raise typer.Exit(1) from None
        except LLMError as exc:
            typer.echo(f"{FAIL} {_llm_error_message(exc, settings)}")
            raise typer.Exit(1) from None

        interactive = _is_interactive()
        ctx = ToolContext(store=store, clock=utc_now, tz=settings.timezone,
                          live=_live_moodle(settings, store, stack),
                          download_root=settings.download_dir, app_home=settings.home,
                          confirm=_CliConfirm(settings.timezone) if interactive else None,
                          push_draft=_draft_pusher(settings, store), stars_auto_login=settings.stars.auto_login)
        # DRAFT (yalnızca lokal taslak) her oturumda açık; WRITE yalnızca onay sorulabilen terminalde.
        registry = build_registry(Level.WRITE if interactive else Level.DRAFT)
        agent = Agent(model, registry, ctx, on_event=_print_event,
                      tracer=Tracer(store, clock=utc_now))
        try:
            result = agent.run(question)
        except LLMError as exc:
            typer.echo(f"{FAIL} {_llm_error_message(exc, settings)}")
            raise typer.Exit(1) from None

    typer.echo(result.answer)
    typer.echo("")
    typer.echo(_freshness_line(ctx))
    if result.hit_limit:
        typer.echo(f"{WARN} Adım sınırına ulaşıldı; cevap eksik olabilir.")


def _live_moodle(settings: Settings, store: Store, stack: contextlib.ExitStack,
                 **limits: Any) -> LiveMoodle | None:
    """Kural 2a: refresh_person için dar canlı yol. Token yoksa ya da keychain kilitliyse None."""
    from keyring.errors import KeyringError

    try:
        token = _secret_store().get(MOODLE_TOKEN)
    except KeyringError:
        return None
    if not token:
        return None
    http = stack.enter_context(_http_client())
    return LiveMoodle(MoodleClient(settings.moodle_base_url, http, token=token), store, **limits)


def _print_event(event: Event) -> None:
    if event.kind == "tool_call":
        typer.echo(f"  → {event.data['name']}({_short_args(event.data.get('arguments'))})", err=True)
    elif event.kind == "tool_result" and not event.data.get("ok"):
        typer.echo(f"    {FAIL} {event.data.get('error')}", err=True)
    elif event.kind == "grounding":
        pairs = ", ".join(f"{c} ({s})" for c, s in event.data.get("pairs") or [])
        typer.echo(f"  ↺ kontrol: veride olmayan eşleşme ({pairs}); model düzeltiyor", err=True)


def _short_args(raw: object) -> str:
    try:
        args = json.loads(raw) if isinstance(raw, str) and raw.strip() else {}
    except json.JSONDecodeError:
        return redact(str(raw))[:80]
    if not isinstance(args, dict):
        return redact(str(raw))[:80]
    return redact(", ".join(f"{k}={json.dumps(v, ensure_ascii=False)}" for k, v in args.items()))[:120]


def _freshness_line(ctx: ToolContext) -> str:
    info = freshness_info(ctx, ctx.clock())
    from bilkent_asistan.i18n import t

    if info["last_sync_local"] is None:
        return f"{WARN} {t('fresh.never')}"
    stamp = f"{datetime.fromisoformat(info['last_sync_local']):%d.%m %H:%M}"
    line = t("fresh.line", stamp=stamp, hours=info["age_hours"])
    if info["stale"]:
        return f"{WARN} {t('fresh.stale', line=line)}"
    return line


def _llm_error_message(exc: LLMError, settings: Settings, provider: Provider | None = None) -> str:
    """`provider` verilirse (model use/key) onun adresi, verilmezse config'teki ayar anlatılır."""
    base_url = redact(provider.base_url if provider else settings.llm.base_url)
    provider = provider or get_provider(settings.llm.provider)
    name = provider.name if provider else settings.llm.provider
    hosted = bool(provider and provider.needs_key)
    detail = f": {exc.detail}" if exc.detail else ""
    if exc.code == "unknown_provider":
        return f"Bilinmeyen sağlayıcı `{settings.llm.provider}`. Seçenekler: {', '.join(PROVIDERS)}"
    if exc.code == "no_key":
        return f"{provider.label if provider else name} için API key yok. `bilkent model use {name}` çalıştır."
    if exc.code == "connect":
        hint = "İnternet bağlantını kontrol et." if hosted else "Ollama çalışıyor mu? (`ollama serve`)"
        return f"Model sunucusuna ulaşılamadı ({base_url}). {hint}"
    if exc.code == "timeout":
        return f"Model {settings.llm.timeout:g} sn içinde cevap vermedi ({base_url})."
    if exc.code in ("http_401", "http_403"):
        return f"API key reddedildi{detail}. Yeni key: `bilkent model key {name}`"
    if exc.code == "http_429":
        return f"Sağlayıcı istek sınırına ya da kotaya takıldı{detail}. Biraz bekleyip tekrar dene."
    if exc.code in ("http_500", "http_502", "http_503", "http_504"):
        hint = f"ya da başka model seç: `bilkent model use {name}`" if hosted else "(Ollama loglarına bak)"
        return (f"Model sunucusu şu an cevap veremiyor [{exc.code}]{detail}. Birkaç kez denendi; "
                f"biraz sonra tekrar dene {hint}.")
    if exc.code == "http_404":
        hint = f"`bilkent model use {name}` ile listeden seç." if hosted else "(`ollama list`)"
        return f"Model ya da uç nokta bulunamadı ({base_url}){detail}. Model adı doğru mu? {hint}"
    return f"Model hatası [{exc.code}]{detail}"


@app.command()
def doctor(
    all_functions: bool = typer.Option(False, "--all-functions", help="İzinli tüm fonksiyon adlarını bas."),
    probe: bool = typer.Option(
        False, "--probe",
        help="Listede olan zorunlu/aday fonksiyonları birer kez dene (yalnızca ok/hata/sayı basar).",
    ),
    shapes: bool = typer.Option(
        False, "--shapes",
        help="Sync'in kullanacağı yanıtların yalnızca şeklini bas (anahtar, tür, oran; değer yok).",
    ),
    roles: bool = typer.Option(
        False, "--roles",
        help="Her derste rol kısa adı → kişi sayısı (kimsenin adı istenmez ya da basılmaz).",
    ),
    people: bool = typer.Option(
        False, "--people",
        help="Katılımcı, profil ve arama yanıtlarının şekli, rol türüne göre (değer basılmaz).",
    ),
    stars: bool = typer.Option(
        False, "--stars",
        help="Kayıtlı oturumla izinli STARS sayfalarını birer kez oku (durum, boyut, başlık; içerik basılmaz).",
    ),
    save_raw: str | None = typer.Option(
        None, "--save-raw", metavar="DİZİN",
        help="--stars ile: ham HTML'i (kişisel veri!) bu dizine yaz, ör. tests/fixtures/stars/raw.",
    ),
) -> None:
    """Kurulumun ve Moodle bağlantısının durumunu gösterir."""
    settings = load_settings()
    failures = 0

    typer.echo("Yerel")
    if settings.home.exists():
        mode = stat.S_IMODE(settings.home.stat().st_mode)
        private = (mode & 0o077) == 0
        typer.echo(f"  {OK if private else WARN} veri dizini {settings.home} (izin {mode:o})")
    else:
        typer.echo(f"  {WARN} veri dizini henüz yok: {settings.home} (`bilkent setup` oluşturur)")
    if settings.unknown_keys:
        typer.echo(f"  {WARN} config.toml'da tanınmayan anahtarlar: {', '.join(settings.unknown_keys)}")

    store = _secret_store()
    secure = store.is_secure()
    typer.echo(f"  {OK if secure else FAIL} keychain: {store.backend_name()}")
    from bilkent_asistan.extract import ocr_available

    typer.echo(f"  {OK if ocr_available() else '-'} OCR (isteğe bağlı, taranmış PDF): "
               + ("kurulu" if ocr_available() else "kurulu değil — `pip install 'bilkent-asistan[ocr]'` ve Tesseract"))
    failures += 0 if secure else 1

    typer.echo("Model")
    failures += _doctor_model(settings, store)

    typer.echo("STARS")
    failures += _doctor_stars(settings, probe=stars, save_raw=save_raw)

    typer.echo("Moodle")
    typer.echo(f"  adres: {settings.moodle_base_url}")
    with _http_client() as http:
        connector = MoodleConnector(settings.moodle_base_url, store, http)
        if not connector.client.has_token:
            typer.echo(f"  {FAIL} token yok — önce `bilkent setup` çalıştırın.")
            raise typer.Exit(1)
        typer.echo(f"  {OK} token keychain'de")

        health = connector.health()
        info = health.details.get("site_info")
        if not isinstance(info, SiteInfo):
            typer.echo(f"  {FAIL} {health.summary}")
            raise typer.Exit(1)

        _print_site_info(info)
        missing = health.details.get("missing_required") or []
        failures += len(missing)  # type: ignore[arg-type]

        if all_functions:
            typer.echo(f"İzinli fonksiyonlar ({len(info.functions)})")
            for name in sorted(info.functions):
                typer.echo(f"  {name}")

        if probe:
            _run_probe(connector.client, info)

        if shapes:
            _run_shapes(connector.client, info)

        if roles:
            _run_roles(connector.client, info)

        if people:
            _run_people_probe(connector.client, info)

    if failures:
        typer.echo(f"\n{failures} sorun var.")
        raise typer.Exit(1)
    typer.echo("\nHer şey yolunda.")


def _doctor_stars(settings: Settings, *, probe: bool, save_raw: str | None) -> int:
    if save_raw and not probe:
        typer.echo(f"  {WARN} --save-raw yalnızca --stars ile çalışır.")
    if not has_state(settings):
        typer.echo("  - kayıtlı oturum yok (`bilkent stars login`)")
        return 1 if probe else 0
    mode = stat.S_IMODE(settings.stars_state_path.stat().st_mode)
    typer.echo(f"  {OK if (mode & 0o077) == 0 else FAIL} oturum dosyası {settings.stars_state_path} "
               f"(izin {mode:o})")
    if not probe:
        return 0 if (mode & 0o077) == 0 else 1

    out_dir = Path(save_raw).expanduser() if save_raw else None
    if out_dir is not None:
        typer.echo(f"  {WARN} ham HTML {out_dir} dizinine yazılacak: kişisel veri, git'e eklenmemeli.")
    failures = 0
    with StarsSession(settings, _stars_http) as sess:
        for r in run_probe(sess.client, out_dir):
            failures += _echo_probe(r)
        typer.echo(f"  istek sayısı: {sess.client.requests}")
    signin = capture_signin_page(settings.stars.base_url, settings.stars.signin_host, out_dir, _stars_http)
    _echo_probe(signin)
    return failures


def _echo_probe(r) -> int:
    if not r.ok:
        hint = " — `bilkent stars login`" if r.error and r.error.startswith("session_expired") else ""
        typer.echo(f"  {FAIL} {r.name}: {r.error}{hint}")
        return 1
    saved = f" → {r.saved}" if r.saved else ""
    typer.echo(f"  {OK} {r.name}: {r.status} {r.final_path} · {r.size} bayt · tablo {r.tables} · "
               f"form {r.forms} · başlık {_clean_title(r.title)}{saved}")
    return 0


def _clean_title(title: str | None) -> str:
    return json.dumps(title or "", ensure_ascii=False)


def _doctor_model(settings: Settings, store: SecretStore) -> int:
    """Ağ çağrısı yapmaz: ayar ve key'in varlığı. Dönen değer sorun sayısı."""
    llm = settings.llm
    if not llm.model:
        typer.echo(f"  {WARN} model ayarlı değil (`bilkent model use ...`; `ask` için gerekir)")
        return 0
    provider = get_provider(llm.provider)
    if provider is None:
        typer.echo(f"  {FAIL} bilinmeyen sağlayıcı: {llm.provider} (seçenekler: {', '.join(PROVIDERS)})")
        return 1
    typer.echo(f"  {OK} {provider.label}: {llm.model} ({redact(llm.base_url)})")
    if provider.needs_key:
        if store.get(provider.key_name) is None:
            typer.echo(f"  {FAIL} {provider.name} API key'i yok — `bilkent model key {provider.name}`")
            return 1
        typer.echo(f"  {OK} API key keychain'de")
        if llm.allow_remote:
            typer.echo(f"  {WARN} `ask` verisi {provider.label} sunucularına gider (allow_remote = true)")
    return 0


def _print_site_info(info: SiteInfo) -> None:
    typer.echo(f"  {OK} site_info: {info.sitename} · Moodle {info.release} ({info.version})")
    typer.echo(f"  kullanıcı: {info.fullname} (userid {info.userid})")
    typer.echo(f"  downloadfiles: {'açık' if info.downloadfiles else 'kapalı'} · "
               f"uploadfiles: {'açık' if info.uploadfiles else 'kapalı'}")
    typer.echo(f"  izinli fonksiyon sayısı: {len(info.functions)}")

    typer.echo("Zorunlu fonksiyonlar")
    for name in REQUIRED_FUNCTIONS:
        typer.echo(f"  {OK if name in info.functions else FAIL} {name}")
    typer.echo("Aday fonksiyonlar")
    for name in CANDIDATE_FUNCTIONS:
        typer.echo(f"  {OK if name in info.functions else '-'} {name}")


def _run_shapes(client: MoodleClient, info: SiteInfo) -> None:
    typer.echo("Şekiller (yalnızca anahtar, tür ve bulunma oranı; değer basılmaz)")
    collector = ShapeCollector(client, info.userid)
    for fs in collector.run():
        for line in fs.render():
            typer.echo(f"  {line}")
    typer.echo(f"  toplam istek: {collector.request_count}")


def _run_people_probe(client: MoodleClient, info: SiteInfo) -> None:
    typer.echo("Katılımcı şekilleri (anahtar, tür, bulunma oranı; değer basılmaz)")
    probe = PeopleProbe(client, info.userid, info.functions)
    for section in probe.run():
        for line in section.render():
            typer.echo(f"  {line}")
    typer.echo(f"  toplam istek: {probe.request_count}")


def _run_roles(client: MoodleClient, info: SiteInfo) -> None:
    typer.echo("Roller (rol kısa adı → kişi sayısı; ad istenmez, basılmaz)")
    try:
        raw = client.call("core_enrol_get_users_courses", userid=info.userid)
    except MoodleError as exc:
        typer.echo(f"  {FAIL} core_enrol_get_users_courses: {exc.errorcode or 'transport'}")
        return
    courses = []
    for c in raw if isinstance(raw, list) else []:
        if isinstance(c, dict) and "id" in c:
            short = str(c.get("shortname") or "")
            label = extract_course_code(short, str(c.get("fullname") or "")) or short or str(c["id"])
            courses.append((int(c["id"]), label))
    unknown: set[str] = set()
    for census in role_census(client, courses):
        if census.counts is None:
            typer.echo(f"  {FAIL} {census.label}: {census.errorcode}")
            continue
        parts = []
        for role, n in census.counts.items():
            kind = role_kind(role)
            if kind == "tanınmayan":
                unknown.add(role)
            parts.append(f"{role} {n} ({kind})")
        typer.echo(f"  {census.label}: {', '.join(parts) or 'kimse yok'}")
    if unknown:
        typer.echo(f"  {WARN} tanınmayan roller (adları saklanmaz, yalnızca sayılır): {', '.join(sorted(unknown))}")
    typer.echo(f"  toplam istek: {1 + len(courses)}")


def _run_probe(client: MoodleClient, info: SiteInfo) -> None:
    typer.echo("Prob (her fonksiyon bir kez; içerik basılmaz)")
    results = Prober(client, info.functions, info.userid).run()
    width = max((len(r.function) for r in results), default=0)
    for r in results:
        name = r.function.ljust(width)
        if r.status == "ok":
            extra = f" · {r.warnings} uyarı" if r.warnings else ""
            typer.echo(f"  {OK} {name}  ok · {r.count}{extra}")
        elif r.status == "error":
            typer.echo(f"  {FAIL} {name}  {r.errorcode}")
        else:
            typer.echo(f"  - {name}  atlandı: {r.reason}")


if __name__ == "__main__":  # pragma: no cover
    app()
