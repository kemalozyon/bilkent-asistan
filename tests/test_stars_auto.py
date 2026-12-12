"""M2b: IMAP kod okuyucu (salt okunur), otomatik giriş (sahte Playwright), sınırlar ve komutlar."""

import sys
import imaplib
import json
import time
from datetime import UTC, datetime, timedelta
from email.message import EmailMessage

import pytest
from typer.testing import CliRunner

from bilkent_asistan.config import load_settings
from bilkent_asistan.connectors import stars_client
from bilkent_asistan.connectors.imap_code import (
    CodeFetcher,
    CodeMail,
    ImapCodeError,
    parse_code_mail,
)
from bilkent_asistan.connectors.stars_auto import (
    AUTO_LOGINS,
    BAD_PASSWORD,
    attempts_today,
    auto_login,
    choose_code,
)
from bilkent_asistan.connectors.stars_session import (
    STARS_LOGIN_AT,
    STARS_LOGIN_NEEDED,
    LoginError,
    write_state,
)
from bilkent_asistan.interfaces import cli
from bilkent_asistan.secrets import IMAP_PASSWORD, STARS_PASSWORD, MemorySecretStore
from bilkent_asistan.services.sync import run_sync
from bilkent_asistan.store.db import connect
from bilkent_asistan.store.repo import Store
from bilkent_asistan.timeutil import to_iso

from .stars_world import SIGNIN_HOST, STARS, FakeStars, state
from .test_stars_sync import pages

runner = CliRunner()
NOW = datetime(2026, 11, 11, 9, 0, tzinfo=UTC)  # 12:00 yerel
PASSWORD = "S3cret-STARS-pw"


@pytest.fixture(autouse=True)
def no_pause(monkeypatch):
    monkeypatch.setattr(stars_client, "PAUSE_SECONDS", 0)


def test_not_ready_refuses_before_browser(settings, secrets, pw, monkeypatch):
    from bilkent_asistan.connectors import stars_auto

    monkeypatch.setattr(stars_auto, "EMAIL_SWITCH_READY", False)
    store = Store(connect(":memory:"))
    with pytest.raises(LoginError) as exc:
        run_auto(settings, store, secrets, FakeImap())
    assert exc.value.code == "not_ready" and pw["launches"] == [] and store.get_meta(AUTO_LOGINS) is None


def code_mail(code="36285", ref="SWQLG", sender="Bilkent Üniversitesi <noreply@bilkent.edu.tr>",
              html=True) -> bytes:
    msg = EmailMessage()
    msg["From"] = sender
    msg["To"] = "deniz@ug.bilkent.test"
    msg["Subject"] = "Email Code"
    text = f"Your verification code is: {code} for {ref}"
    if html:
        msg.set_content(text)
        msg.add_alternative(f"<h1>Email Code</h1><p>Your verification code is: <b>{code}</b> for {ref}</p>",
                            subtype="html")
    else:
        msg.set_content(text)
    return msg.as_bytes()


class FakeImap:
    """imaplib.IMAP4 yerine: yalnızca login/select/uid SEARCH/uid FETCH/logout."""

    def __init__(self, mails=None, password=PASSWORD):
        self.mails = list(mails or [])   # (uid, received datetime, raw)
        self.password = password
        self.commands = []
        self.logged_out = False

    def __call__(self, host, port):
        self.commands.append(("connect", host, port))
        return self

    def login(self, user, password):
        self.commands.append(("login", user))
        if password != self.password:
            raise imaplib.IMAP4.error("AUTHENTICATIONFAILED")
        return "OK", [b"ok"]

    def select(self, box, readonly=False):
        self.commands.append(("select", box, readonly))
        return "OK", [b"3"]

    def uid(self, command, *args):
        self.commands.append(("uid", command, *args))
        if command == "SEARCH":
            return "OK", [b" ".join(str(u).encode() for u, _, _ in self.mails)]
        if command == "FETCH":
            assert args[1] == "(INTERNALDATE BODY.PEEK[])", "yalnızca PEEK (okundu bayrağı değişmez)"
            for u, when, raw in self.mails:
                if str(u).encode() == args[0]:
                    stamp = imaplib.Time2Internaldate(when.timestamp()).encode()
                    return "OK", [(b"1 (UID %d INTERNALDATE %s BODY[] {%d}" % (u, stamp, len(raw)), raw), b")"]
            return "OK", [None]
        raise AssertionError(f"beklenmeyen IMAP komutu: {command}")

    def logout(self):
        self.logged_out = True
        return "BYE", [b""]


def fetcher(fake, sleeps=None, clock=None):
    t = {"now": 0.0}

    def sleep(s):
        (sleeps if sleeps is not None else []).append(s)
        t["now"] += s

    return CodeFetcher("deniz@ug.bilkent.test", PASSWORD, imap_factory=fake, sleep=sleep,
                       monotonic=lambda: t["now"])


# -- IMAP ---------------------------------------------------------------------------------

def test_parse_code_mail_html_and_plain():
    when = NOW
    m = parse_code_mail(code_mail(), when)
    assert m == CodeMail(code="36285", reference="SWQLG", received_at=when)
    assert parse_code_mail(code_mail(html=False), when).code == "36285"
    assert parse_code_mail(code_mail(sender="phish <noreply@bilkent-edu.evil>"), when) is None


def test_fetcher_is_read_only_and_filters_by_time():
    old = (1, NOW - timedelta(minutes=10), code_mail("11111", "OLDAA"))
    new = (2, NOW + timedelta(seconds=20), code_mail("22222", "NEWBB"))
    fake = FakeImap([old, new])
    got = fetcher(fake).wait(NOW, lambda cands: cands[0] if cands else None)
    assert got.code == "22222" and got.reference == "NEWBB"
    assert ("select", "INBOX", True) in fake.commands and fake.logged_out
    search = next(c for c in fake.commands if c[:2] == ("uid", "SEARCH"))
    assert '"noreply@bilkent.edu.tr"' in search and '"Email Code"' in search
    assert not any(c[0] == "uid" and c[1] not in ("SEARCH", "FETCH") for c in fake.commands)


def test_fetcher_waits_then_gives_up():
    fake = FakeImap([(1, NOW - timedelta(hours=1), code_mail())])
    sleeps = []
    with pytest.raises(ImapCodeError) as exc:
        fetcher(fake, sleeps).wait(NOW, lambda c: c[0] if c else None, timeout=20)
    assert exc.value.code == "not_found" and sleeps == [5, 5, 5, 5] and fake.logged_out


def test_fetcher_bad_password_has_no_secret_in_error():
    fake = FakeImap(password="other")
    with pytest.raises(ImapCodeError) as exc:
        fetcher(fake).check_login()
    assert exc.value.code == "login" and PASSWORD not in str(exc.value)


def test_choose_code_matches_reference_on_page():
    a = CodeMail("11111", "AAAAA", NOW)
    b = CodeMail("22222", "BBBBB", NOW)
    assert choose_code("Enter the code we sent (BBBBB)")([a, b]) is b
    assert choose_code("Enter the code we sent (CCCCC)")([a, b]) is None   # doğrusu henüz gelmedi
    assert choose_code("Enter the code we emailed to you")([a, b]) is a    # sayfa referans göstermiyor
    assert choose_code("Bilkent STARS Email Code")([a]) is a               # bilinen kelimeler referans değil


# -- otomatik giriş (sahte Playwright) ---------------------------------------------------------

class Locator:
    """Sahte Playwright locator'ı: seçici ya da tek bir öğe (metinli düğme/kutu)."""

    def __init__(self, page, sel, items=None):
        self.page, self.sel = page, sel
        self.items = items if items is not None else page.elements(sel)

    def count(self):
        return len(self.items)

    @property
    def first(self):
        return self.nth(0)

    def nth(self, i):
        return Locator(self.page, self.sel, [self.items[i]])

    def all(self):
        return [Locator(self.page, self.sel, [x]) for x in self.items]

    def inner_text(self):
        return self.items[0]["text"]

    def fill(self, value):
        self.page.filled.setdefault(self.items[0]["id"], value)
        self.page.filled[self.items[0]["id"]] = value

    def click(self):
        self.page.click_element(self.items[0])


class Page:
    """Kaydedilen gerçek akışın modeli: şifre → SMS kod sayfası (#try-another-way) → yöntem listesi →
    e-posta kod sayfası (5 kutu, referans) → STARS. `behaviour` sapmaları seçer."""

    PINS = tuple({"id": f"code-{i}", "sel": "input.bk-pin-input", "text": ""} for i in range(1, 6))

    def __init__(self, behaviour="ok", ref="SWQLG"):
        self.behaviour, self.ref = behaviour, ref
        self.url, self.step = None, "start"
        self.filled, self.clicked = {}, []
        self.context = Ctx(self)

    def elements(self, sel):
        step = self.step
        if step == "signin":
            return [x for x in ({"id": "username", "sel": "#username", "text": ""},
                                {"id": "password", "sel": "#password", "text": ""}) if x["sel"] == sel]
        if step in ("sms", "email"):
            if sel == "input.bk-pin-input":
                return list(self.PINS)
            if sel == "#try-another-way" and step == "sms":
                return [{"id": "try-another-way", "sel": sel, "text": "Try Another Way"}]
            return []
        if step == "select" and sel == "button.bk-auth-item":
            # Kaydedilen "Choose Verification Method" sayfasındaki metinler (2026-11-11).
            options = [{"id": "opt-sms", "sel": sel, "text": "Text Message (SMS)\nReceive a verification code via "
                                                           "SMS to your registered phone number."}]
            if self.behaviour != "no_email_option":
                options.append({"id": "opt-email", "sel": sel, "text": "Email\nReceive a verification code via "
                                                                      "email to your registered email address."})
            return options
        return []

    def locator(self, sel):
        return Locator(self, sel)

    def set_default_timeout(self, ms):
        pass

    def goto(self, url, wait_until=None):
        if self.behaviour == "sso":
            self.url, self.step = f"{STARS}/srs/", "stars"
        else:
            self.url, self.step = f"https://{SIGNIN_HOST}/realms/bilkent/auth", "signin"

    def fill(self, sel, value):
        self.filled[sel] = value

    def click(self, sel):
        self.clicked.append(sel)
        if sel == "#kc-login" and self.step == "signin":
            if self.behaviour != "bad_password":
                self.step = "unknown" if self.behaviour == "unknown_page" else "sms"
                self.url = f"https://{SIGNIN_HOST}/realms/bilkent/login-actions/authenticate"
        elif sel == "#kc-login" and self.step == "email":
            code = "".join(self.filled.get(f"code-{i}", "") for i in range(1, 6))
            if code == "36285":
                self.url, self.step = f"{STARS}/srs/", "stars"
        elif sel == "#kc-login" and self.step == "sms":
            raise AssertionError("SMS kodu asla girilmez")
        elif sel == "#try-another-way":
            self.step = "select"

    def click_element(self, el):
        self.clicked.append(el["id"])
        if el["id"] == "opt-email":
            self.step = "email"
        elif el["id"] == "opt-sms":
            raise AssertionError("SMS seçeneği seçilmemeli")

    def wait_for_load_state(self, s):
        pass

    def inner_text(self, sel):
        if self.step == "sms":
            return "Enter the verification code sent to +90 *** *** ** 68 with the reference code SMSAA ."
        if self.step == "email":
            return f"Enter the verification code sent to d***@ug.bilkent.test with the reference code {self.ref} ."
        return "Select a method"

    def content(self):
        return f"<html>{self.step}</html>"

    def wait_for_url(self, pred, timeout=None):
        from playwright.sync_api import TimeoutError as PWTimeout

        if not pred(self.url):
            raise PWTimeout("timeout")


class Ctx:
    def __init__(self, page):
        self.page = page

    def new_page(self):
        return self.page

    def storage_state(self):
        return state(srs="after-auto")


class Browser:
    def __init__(self, page):
        self.page = page
        self.closed = False

    def new_context(self):
        return self.page.context

    def close(self):
        self.closed = True


@pytest.fixture
def pw(monkeypatch):
    import playwright.sync_api as api

    holder = {"launches": [], "page": Page()}

    class Chromium:
        def launch(self, channel=None, headless=True):
            holder["launches"].append({"channel": channel, "headless": headless})
            holder["browser"] = Browser(holder["page"])
            return holder["browser"]

    class PW:
        chromium = Chromium()

        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

    monkeypatch.setattr(api, "sync_playwright", lambda: PW())
    return holder


@pytest.fixture
def settings(isolated_home):
    isolated_home.mkdir(parents=True, exist_ok=True)
    (isolated_home / "config.toml").write_text(
        f'[stars]\nbase_url = "{STARS}"\nsignin_host = "{SIGNIN_HOST}"\nauto_login = true\nusername = "21000001"\n'
        '[mail]\naddress = "deniz@ug.bilkent.test"\n', encoding="utf-8")
    return load_settings()


@pytest.fixture
def secrets():
    return MemorySecretStore({STARS_PASSWORD: PASSWORD, IMAP_PASSWORD: PASSWORD})


def _imap_with_code(ref="SWQLG", at=NOW):
    return FakeImap([(7, at + timedelta(seconds=5), code_mail("36285", ref))])


def run_auto(settings, store, secrets, imap, now=NOW):
    return auto_login(settings, store, secrets, clock=lambda: now,
                      fetcher_factory=lambda a, p: fetcher(imap), verify=lambda st: True)


def test_auto_login_success(settings, secrets, pw):
    store = Store(connect(":memory:"))
    store.set_meta(STARS_LOGIN_NEEDED, "x")
    imap = _imap_with_code()
    run_auto(settings, store, secrets, imap)
    page = pw["page"]
    assert pw["launches"] == [{"channel": "chrome", "headless": True}] and pw["browser"].closed
    assert page.filled["#username"] == "21000001" and page.filled["#password"] == PASSWORD
    assert "".join(page.filled[f"code-{i}"] for i in range(1, 6)) == "36285"
    assert page.clicked == ["#kc-login", "#try-another-way", "opt-email", "#kc-login"]
    saved = json.loads(settings.stars_state_path.read_text())
    assert saved["cookies"][0]["value"] == "after-auto"
    assert store.get_meta(STARS_LOGIN_AT) and store.get_meta(STARS_LOGIN_NEEDED) is None
    assert attempts_today(store, NOW, settings.timezone) == 1


def test_auto_login_uses_only_matching_reference(settings, secrets, pw):
    store = Store(connect(":memory:"))
    pw["page"] = Page(ref="ZZZZZ")  # sayfa başka bir referans gösteriyor
    with pytest.raises(LoginError) as exc:
        run_auto(settings, store, secrets, _imap_with_code("SWQLG"))
    assert exc.value.code == "imap_not_found"
    assert "code-1" not in pw["page"].filled  # yanlış kod girilmedi


@pytest.mark.parametrize("behaviour, code", [("bad_password", "bad_credentials"), ("unknown_page", "code_page"),
                                             ("no_email_option", "email_option")])
def test_auto_login_failures(settings, secrets, pw, behaviour, code):
    store = Store(connect(":memory:"))
    pw["page"] = Page(behaviour)
    with pytest.raises(LoginError) as exc:
        run_auto(settings, store, secrets, _imap_with_code())
    assert exc.value.code == code and pw["browser"].closed
    assert not settings.stars_state_path.exists()
    if code in ("code_page", "email_option"):
        diag = settings.stars_dir / "last-code-page.html"
        assert sys.platform == "win32" or (diag.stat().st_mode & 0o777) == 0o600


def test_sso_still_valid_needs_no_password(settings, secrets, pw):
    store = Store(connect(":memory:"))
    pw["page"] = Page("sso")
    run_auto(settings, store, secrets, FakeImap())
    assert pw["page"].filled == {} and settings.stars_state_path.exists()


def test_reference_on_page_must_match_exactly():
    a = CodeMail("11111", "AAAAA", NOW)
    b = CodeMail("22222", "TSLHE", NOW)
    text = "Enter the verification code sent to k***@ug.bilkent.edu.tr with the reference code TSLHE ."
    assert choose_code(text)([a, b]) is b
    assert choose_code(text)([a]) is None


def test_no_daily_limit_but_rejected_password_stops(settings, secrets, pw):
    store = Store(connect(":memory:"))
    for _ in range(8):  # elle denemelerde günlük sınır yok
        pw["page"] = Page("unknown_page")
        with pytest.raises(LoginError) as exc:
            run_auto(settings, store, secrets, FakeImap())
        assert exc.value.code == "code_page"
    assert len(pw["launches"]) == 8 and attempts_today(store, NOW, settings.timezone) == 8

    pw["page"] = Page("bad_password")
    with pytest.raises(LoginError) as exc:
        run_auto(settings, store, secrets, FakeImap())
    assert exc.value.code == "bad_credentials" and store.get_meta(BAD_PASSWORD)
    with pytest.raises(LoginError) as exc:  # yanlış şifreyle bir daha denenmez (hesap kilidi)
        run_auto(settings, store, secrets, FakeImap())
    assert exc.value.code == "bad_password" and len(pw["launches"]) == 9

    with pytest.raises(LoginError) as exc:
        run_auto(settings, store, MemorySecretStore(), FakeImap())
    assert exc.value.code == "no_credentials"


# -- sync ile birlikte ---------------------------------------------------------------------------

def _run(settings, secrets, fake, now, auto, **kw):
    return run_sync(settings, secrets=secrets, http_factory=lambda: (_ for _ in ()).throw(AssertionError()),
                    clock=lambda: now, moodle=False, stars_http_factory=fake.http, auto_login=auto, mail=False, **kw)


def test_brief_job_auto_logs_in_once_a_day(settings, secrets):
    fake = FakeStars(pages(), valid_session="fresh-one")
    write_state(settings.stars_state_path, state(srs="expired"))
    calls = []

    def auto(store):
        calls.append(1)
        write_state(settings.stars_state_path, state(srs="fresh-one"))
        store.set_meta(STARS_LOGIN_AT, to_iso(NOW))

    out = _run(settings, secrets, fake, NOW, auto, background=True)
    assert calls == [1] and out.results["stars"].ok  # eski oturum → önce otomatik giriş → okuma

    out = _run(settings, secrets, fake, NOW + timedelta(hours=7), auto, background=True)
    assert calls == [1] and out.problems["stars"] == "auto_limit"  # arka planda günde bir
    out = _run(settings, secrets, fake, NOW + timedelta(days=1), auto, background=True)
    assert calls == [1, 1]


def test_expired_inside_window_retries_with_auto_once(settings, secrets):
    fake = FakeStars(pages(), valid_session="new")
    write_state(settings.stars_state_path, state(srs="old"))
    store = Store(connect(settings.db_path))
    store.set_meta(STARS_LOGIN_AT, to_iso(NOW - timedelta(minutes=5)))  # taze sanılıyor ama sunucuda bitmiş

    def auto(st):
        write_state(settings.stars_state_path, state(srs="new"))
        st.set_meta(STARS_LOGIN_AT, to_iso(NOW))

    out = _run(settings, secrets, fake, NOW, auto, stars="force")
    assert out.results["stars"].ok and out.auto_login_failure is None


def test_auto_failure_marks_login_needed(settings, secrets):
    fake = FakeStars(pages(), valid_session="x")
    write_state(settings.stars_state_path, state(srs="expired"))

    def auto(store):
        raise LoginError("bad_credentials")

    out = _run(settings, secrets, fake, NOW, auto, stars="force")
    assert out.problems["stars"] == "auto_bad_credentials" and fake.requests == []
    assert Store(connect(settings.db_path)).get_meta(STARS_LOGIN_NEEDED)


def test_auto_ignored_when_disabled(isolated_home, secrets):
    isolated_home.mkdir(parents=True, exist_ok=True)
    (isolated_home / "config.toml").write_text(f'[stars]\nbase_url = "{STARS}"\nsignin_host = "{SIGNIN_HOST}"\n')
    s = load_settings()
    write_state(s.stars_state_path, state(srs="expired"))

    def auto(store):
        raise AssertionError("otomatik giriş kapalıyken çağrılmamalı")

    fake = FakeStars(pages(), valid_session="x")
    out = _run(s, secrets, fake, NOW, auto, background=True)
    assert out.skipped["stars"] == "session_old" and fake.requests == []


# -- komutlar --------------------------------------------------------------------------------------

def test_enable_disable(isolated_home, monkeypatch):
    isolated_home.mkdir(parents=True, exist_ok=True)
    store = MemorySecretStore()
    monkeypatch.setattr(cli, "_secret_store", lambda: store)
    monkeypatch.setattr(cli, "_is_interactive", lambda: True)
    monkeypatch.setattr(cli, "_getpass", lambda prompt: PASSWORD)
    imap = FakeImap()
    monkeypatch.setattr(cli, "_code_fetcher", lambda s, a, p: CodeFetcher(a, p, imap_factory=imap))

    result = runner.invoke(cli.app, ["stars", "auto-login", "enable"], input="n\n")
    assert "Değişiklik yapılmadı" in result.output and store.get(STARS_PASSWORD) is None

    Store(connect(load_settings().db_path)).set_meta(BAD_PASSWORD, "2026-11-11T09:00:00Z")
    result = runner.invoke(cli.app, ["stars", "auto-login", "enable"], input="y\n21000001\ndeniz@ug.bilkent.test\ny\n")
    assert result.exit_code == 0, result.output
    assert Store(connect(load_settings().db_path)).get_meta(BAD_PASSWORD) is None  # yeni şifre: yeniden denenebilir
    assert "Otomatik giriş açıldı" in result.output and PASSWORD not in result.output
    assert store.get(STARS_PASSWORD) == PASSWORD == store.get(IMAP_PASSWORD)
    s = load_settings()
    assert s.stars.auto_login and s.stars.username == "21000001" and s.mail.address == "deniz@ug.bilkent.test"
    assert ("login", "deniz@ug.bilkent.test") in imap.commands and not any(c[0] == "select" for c in imap.commands)

    result = runner.invoke(cli.app, ["stars", "auto-login", "disable"])
    assert "kapatıldı" in result.output and store.get(STARS_PASSWORD) is None and store.get(IMAP_PASSWORD) is None
    assert load_settings().stars.auto_login is False


def test_enable_rejects_wrong_mail_password(isolated_home, monkeypatch):
    isolated_home.mkdir(parents=True, exist_ok=True)
    store = MemorySecretStore()
    monkeypatch.setattr(cli, "_secret_store", lambda: store)
    monkeypatch.setattr(cli, "_is_interactive", lambda: True)
    monkeypatch.setattr(cli, "_getpass", lambda prompt: PASSWORD)
    monkeypatch.setattr(cli, "_code_fetcher",
                        lambda s, a, p: CodeFetcher(a, p, imap_factory=FakeImap(password="other")))
    result = runner.invoke(cli.app, ["stars", "auto-login", "enable"], input="y\n21000001\nd@ug.bilkent.test\ny\n")
    assert result.exit_code == 1 and "mail şifresi kabul edilmedi" in result.output
    assert store.get(STARS_PASSWORD) is None and not load_settings().stars.auto_login


def test_login_auto_command_reports_reason(settings, monkeypatch):
    monkeypatch.setattr(cli, "_stars_auto_login",
                        lambda s, store: (_ for _ in ()).throw(LoginError("imap_not_found")))
    result = runner.invoke(cli.app, ["stars", "login", "--auto"])
    assert result.exit_code == 1 and "90 saniye içinde kod maili gelmedi" in result.output


def test_status_shows_auto_attempts(settings):
    write_state(settings.stars_state_path, state(expires=time.time() + 60))
    out = runner.invoke(cli.app, ["stars", "status"]).output
    assert "Otomatik giriş: açık · bugün 0 deneme" in out
