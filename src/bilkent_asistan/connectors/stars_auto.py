"""STARS otomatik giriş (M2b; Kemal'in kararı 2026-11-09, varsayılan kapalı).

Girişi model değil düz kod yapar: STARS şifresi keychain'den, doğrulama kodu
Bilkent IMAP'ten (`imap_code.py`). Şifre ve kod modele, log'a ya da ekrana
gösterilmez. Tarayıcı görünmez (headless) çalışır ve yalnızca Keycloak giriş
formunu (#username, #password, #kc-login; 2026-11-11'de kaydedilen sayfadan)
ve kod alanını doldurur.

Sınırlar (mimari §4.2, §5.4):
- elle denemelerde günlük sınır yok (Kemal'in kararı, 2026-11-11); denemeler yine de
  tarayıcı açılmadan önce kaydedilir ve `stars status` gösterir. Arka plan günde en çok 1 dener;
- STARS şifreyi reddederse (`bad_credentials`) otomatik giriş, şifre `auto-login enable` ile
  yeniden girilene kadar durur: yanlış şifreyle tekrar tekrar denemek hesabı kilitleyebilir;
- başarısız deneme tekrarlanmaz; çağıran elle girişe düşer ya da bildirir;
- kod, giriş isteğinden sonra gelen ve beklenen gönderenden çıkan mailden alınır;
  doğrulama sayfası bir referans gösteriyorsa yalnızca eşleşen mail kullanılır.
"""

from __future__ import annotations

import json
import logging
import os
import re
from collections.abc import Callable
from datetime import datetime
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

from bilkent_asistan.config import Settings
from bilkent_asistan.connectors.browser import launch_chromium
from bilkent_asistan.connectors.imap_code import CodeFetcher, CodeMail, ImapCodeError
from bilkent_asistan.connectors.stars_client import SESSION_CHECK_PAGE, STARS_READ_PATHS
from bilkent_asistan.connectors.stars_session import (
    STARS_LOGIN_AT,
    STARS_LOGIN_NEEDED,
    LoginError,
    verify_state,
    write_state,
)
from bilkent_asistan.secrets import IMAP_PASSWORD, STARS_PASSWORD, SecretStore
from bilkent_asistan.store.repo import Store
from bilkent_asistan.timeutil import Clock, from_iso, to_iso, utc_now

log = logging.getLogger(__name__)

AUTO_LOGINS = "stars_auto_logins"   # meta: deneme zamanları (JSON, UTC ISO)
# STARS 2FA'sı kodu varsayılan olarak SMS'le gönderir; mail ancak sayfada seçilirse gelir. Akışın üç
# sayfası da Kemal'in elle girişlerinde kaydedildi (2026-11-11): SMS kod sayfası (#try-another-way),
# "Choose Verification Method" (button.bk-auth-item: "Text Message (SMS)" / "Email") ve e-posta kod
# sayfası ("sent to k***@ug.bilkent.edu.tr with the reference code XXXXX"). Sayfa yapısı değişirse
# geçici olarak False yapılır: otomatik giriş tarayıcı açmadan reddedilir.
EMAIL_SWITCH_READY = True
BAD_PASSWORD = "stars_auto_bad_password"   # meta: STARS şifreyi reddetti (zaman); enable temizler
STEP_TIMEOUT_MS = 30_000
USERNAME_SEL, PASSWORD_SEL, SUBMIT_SEL = "#username", "#password", "#kc-login"
CODE_INPUT_SELECTORS = (
    "input[autocomplete='one-time-code']", "input[name='code']", "input#code", "input[name='otp']",
    "input#otp", "input[name='emailCode']", "input[name='email_code']",
)
# Doğrulama sayfasında referans olabilecek büyük harfli kısa kelimeler (STARS gibi sabitler hariç).
_REF_TOKEN_RE = re.compile(r"\b[A-Z0-9]{4,8}\b")
_NOT_REFS = {"STARS", "SRS", "EMAIL", "CODE", "BILKENT", "OTP", "SSO"}

FetcherFactory = Callable[[str, str], CodeFetcher]


# -- deneme sınırı -----------------------------------------------------------------

def _attempts(store: Store) -> list[str]:
    try:
        value = json.loads(store.get_meta(AUTO_LOGINS) or "[]")
    except json.JSONDecodeError:
        return []
    return [v for v in value if isinstance(v, str)] if isinstance(value, list) else []


def attempts_today(store: Store, now: datetime, tz: str) -> int:
    today = now.astimezone(ZoneInfo(tz)).date()
    return sum(1 for a in _attempts(store) if from_iso(a).astimezone(ZoneInfo(tz)).date() == today)


def _record_attempt(store: Store, now: datetime) -> None:
    kept = _attempts(store)[-10:]
    with store.transaction():
        store.set_meta(AUTO_LOGINS, json.dumps([*kept, to_iso(now)]))


def can_attempt(settings: Settings, store: Store, secrets: SecretStore, now: datetime) -> str | None:
    """None: denenebilir. Değilse neden: disabled, not_ready, no_credentials, bad_password."""
    if not settings.stars.auto_login:
        return "disabled"
    if not EMAIL_SWITCH_READY:
        return "not_ready"
    if not (settings.stars.username and settings.mail.address and secrets.get(STARS_PASSWORD)
            and secrets.get(IMAP_PASSWORD)):
        return "no_credentials"
    if store.get_meta(BAD_PASSWORD):
        return "bad_password"
    return None


# -- kod seçimi ------------------------------------------------------------------------

def choose_code(page_text: str) -> Callable[[list[CodeMail]], CodeMail | None]:
    """Sayfada bir adayın referansı görünüyorsa onu seç. Sayfada referansa benzer hiçbir şey
    yoksa (sayfa referans göstermiyor) giriş isteğinden sonra gelen en yeni maili seç.
    Sayfa başka bir referans gösteriyorsa bekle: doğru mail henüz gelmemiş olabilir."""
    explicit = _REFERENCE_RE.search(page_text)
    if explicit:  # "… with the reference code TSLHE": yalnızca tam eşleşen mail
        ref = explicit.group(1).upper()
        return lambda candidates: next((c for c in candidates if c.reference == ref), None)
    tokens = set(_REF_TOKEN_RE.findall(page_text)) - _NOT_REFS

    def choose(candidates: list[CodeMail]) -> CodeMail | None:
        for c in candidates:  # en yeni önce
            if c.reference in tokens:
                return c
        if not tokens and candidates:
            return candidates[0]
        return None

    return choose


# -- giriş -------------------------------------------------------------------------------

TRY_ANOTHER_WAY_SEL = "#try-another-way"
AUTH_ITEM_SEL = "button.bk-auth-item"   # yöntem listesindeki seçenekler
PIN_INPUT_SEL = "input.bk-pin-input"
_EMAIL_WORD_RE = re.compile(r"e-?mail|e-posta", re.IGNORECASE)
_SMS_WORD_RE = re.compile(r"\bSMS\b|text message|kısa mesaj", re.IGNORECASE)
_REFERENCE_RE = re.compile(r"(?:reference code|referans kodu?)\s*:?\s*([A-Z0-9]{3,12})\b", re.IGNORECASE)
_MASKED_MAIL_RE = re.compile(r"\S*@\S+\.\w+")


def _is_email_code_page(page) -> bool:
    """Kod kutuları var ve kodun gönderildiği yer bir e-posta adresi (SMS sayfasında '+90 ***')."""
    if page.locator(PIN_INPUT_SEL).count() == 0 and page.locator("input#code, input[name='code']").count() == 0:
        return False
    return bool(_MASKED_MAIL_RE.search(page.inner_text("body")))


def _email_option(page):
    """'Try Another Way' sonrası yöntem listesinde e-posta seçeneği. Önce kaydedilen sayfadaki
    `button.bk-auth-item` düğmeleri, bulunamazsa genel düğme/bağlantı/etiketler aranır."""
    from playwright.sync_api import Error as PlaywrightError

    candidates = page.locator(AUTH_ITEM_SEL).all() or page.locator("button, a, [role='button'], label, li").all()
    for cand in candidates:
        try:
            text = cand.inner_text()
        except PlaywrightError:
            log.debug("yöntem listesinde okunamayan öğe atlandı")
            continue
        if _EMAIL_WORD_RE.search(text) and not _SMS_WORD_RE.search(text):
            return cand
    return None


def _enter_code(page, code: str) -> None:
    """Kod tek tek kutulara (#code-1 … #code-5) girilir; sayfanın betiği gizli #code'u doldurur ve
    #kc-login'i etkinleştirir. Tek kutulu bir sayfada doğrudan o kutuya yazılır."""
    pins = page.locator(PIN_INPUT_SEL)
    if pins.count() >= len(code):
        for i, digit in enumerate(code):
            pins.nth(i).fill(digit)
    else:
        target = next((page.locator(sel).first for sel in CODE_INPUT_SELECTORS if page.locator(sel).count() > 0),
                      None)
        if target is None:
            raise LoginError("code_page")
        target.fill(code)
    page.click(SUBMIT_SEL)


def _host(url: str) -> str | None:
    return urlsplit(url).hostname


def _save_diagnostic(settings: Settings, html: str) -> None:
    """Kod sayfası tanınmazsa yapısını düzeltebilmek için (0600, yalnızca kullanıcı)."""
    path = settings.stars_dir / "last-code-page.html"
    try:
        path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        path.write_text(html, encoding="utf-8")
        os.chmod(path, 0o600)
    except OSError:
        pass


def auto_login(settings: Settings, store: Store, secrets: SecretStore, *, clock: Clock = utc_now,
               fetcher_factory: FetcherFactory | None = None,
               verify: Callable[[dict], bool] | None = None) -> None:
    """Görünmez tarayıcıyla giriş yapar ve oturumu kaydeder. Hata → `LoginError` (tekrar denenmez)."""
    reason = can_attempt(settings, store, secrets, clock())
    if reason is not None:
        raise LoginError(reason)
    _record_attempt(store, clock())

    from playwright.sync_api import Error as PlaywrightError
    from playwright.sync_api import TimeoutError as PlaywrightTimeout
    from playwright.sync_api import sync_playwright

    verify = verify or (lambda state: verify_state(settings, state))
    fetcher_factory = fetcher_factory or (lambda address, password: CodeFetcher(
        address, password, host=settings.mail.imap_host, port=settings.mail.imap_port))
    stars_host = _host(settings.stars.base_url)
    home = settings.stars.base_url + STARS_READ_PATHS[SESSION_CHECK_PAGE]

    def done(state: dict) -> None:
        write_state(settings.stars_state_path, state)
        with store.transaction():
            store.set_meta(STARS_LOGIN_AT, to_iso(clock()))
            store.conn.execute("DELETE FROM meta WHERE key = ?", (STARS_LOGIN_NEEDED,))

    with sync_playwright() as p:
        try:
            browser = launch_chromium(p, settings.stars.browser_channel or None, headless=True)
        except PlaywrightError as exc:
            raise LoginError("browser", str(exc).splitlines()[0][:200]) from None
        try:
            page = browser.new_context().new_page()
            page.set_default_timeout(STEP_TIMEOUT_MS)
            page.goto(home, wait_until="load")
            if _host(page.url) == stars_host:
                state = page.context.storage_state()
                if verify(state):  # SSO oturumu hâlâ geçerliydi: şifre gerekmedi
                    done(state)
                    return
            if _host(page.url) != settings.stars.signin_host or page.locator(PASSWORD_SEL).count() == 0:
                raise LoginError("unexpected_page")

            page.fill(USERNAME_SEL, settings.stars.username or "")
            page.fill(PASSWORD_SEL, secrets.get(STARS_PASSWORD) or "")
            requested = clock()
            page.click(SUBMIT_SEL)
            page.wait_for_load_state("load")

            if _host(page.url) == stars_host:  # kod istenmedi
                state = page.context.storage_state()
                if not verify(state):
                    raise LoginError("not_verified")
                done(state)
                return
            if page.locator(PASSWORD_SEL).count() > 0:
                with store.transaction():
                    store.set_meta(BAD_PASSWORD, to_iso(clock()))
                raise LoginError("bad_credentials")

            # 2FA (kaydedilen sayfa, 2026-11-11): kod önce SMS'le gider; sayfada "Try Another Way"
            # (#try-another-way) var. Mail seçilir; SMS kodu hiçbir zaman beklenmez ya da girilmez.
            if not _is_email_code_page(page):
                if page.locator(TRY_ANOTHER_WAY_SEL).count() == 0:
                    _save_diagnostic(settings, page.content())
                    raise LoginError("code_page")
                page.click(TRY_ANOTHER_WAY_SEL)
                page.wait_for_load_state("load")
                if not _is_email_code_page(page):
                    option = _email_option(page)
                    if option is None:
                        _save_diagnostic(settings, page.content())
                        raise LoginError("email_option")
                    requested = clock()
                    option.click()
                    page.wait_for_load_state("load")
                if not _is_email_code_page(page):
                    _save_diagnostic(settings, page.content())
                    raise LoginError("email_option")

            fetcher = fetcher_factory(settings.mail.address or "", secrets.get(IMAP_PASSWORD) or "")
            text = page.inner_text("body")
            try:
                mail = fetcher.wait(requested, choose_code(text))
            except ImapCodeError as exc:
                raise LoginError(f"imap_{exc.code}") from None
            _enter_code(page, mail.code)
            try:
                page.wait_for_url(lambda u: _host(u) == stars_host, timeout=STEP_TIMEOUT_MS)
            except PlaywrightTimeout:
                _save_diagnostic(settings, page.content())
                raise LoginError("code_rejected") from None
            page.wait_for_load_state("load")
            state = page.context.storage_state()
            if not verify(state):
                raise LoginError("not_verified")
            done(state)
        except PlaywrightTimeout:
            raise LoginError("timeout") from None
        except PlaywrightError as exc:
            raise LoginError("browser", str(exc).splitlines()[0][:120]) from None
        finally:
            browser.close()
