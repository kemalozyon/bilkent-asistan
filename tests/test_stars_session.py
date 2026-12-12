"""STARS istemcisi (izin listesi, yönlendirme, oturum bitişi), oturum dosyası ve `stars` komutları."""

import sys
import json
import time

import pytest
from typer.testing import CliRunner

from bilkent_asistan.config import load_settings
from bilkent_asistan.connectors import stars_client
from bilkent_asistan.connectors.stars_client import (
    SessionExpired,
    StarsClient,
    StarsError,
)
from bilkent_asistan.connectors.stars_probe import capture_signin_page, run_probe
from bilkent_asistan.connectors.stars_session import (
    LoginError,
    StarsSession,
    cookie_summary,
    load_cookies,
    login_manual,
    write_state,
)
from bilkent_asistan.interfaces import cli
from bilkent_asistan.store.db import connect
from bilkent_asistan.store.repo import Store

from .stars_world import (
    LOGIN_FORM,
    SIGNIN_HOST,
    SRS_COOKIE,
    SSO_COOKIE,
    STARS,
    FakeStars,
    state,
)

runner = CliRunner()


@pytest.fixture(autouse=True)
def no_pause(monkeypatch):
    monkeypatch.setattr(stars_client, "PAUSE_SECONDS", 0)


@pytest.fixture
def settings(isolated_home):
    isolated_home.mkdir(parents=True, exist_ok=True)
    (isolated_home / "config.toml").write_text(
        f'[stars]\nbase_url = "{STARS}"\nsignin_host = "{SIGNIN_HOST}"\n', encoding="utf-8")
    return load_settings()


@pytest.fixture
def fake():
    return FakeStars()


@pytest.fixture
def with_cli(fake, monkeypatch):
    monkeypatch.setattr(cli, "_stars_http", fake.http)
    return fake


def client(fake, cookies=None):
    return StarsClient(STARS, SIGNIN_HOST, fake.http(cookies))


# -- istemci --------------------------------------------------------------------------

def test_valid_session_reads_page(fake, settings):
    write_state(settings.stars_state_path, state())
    c = client(fake, load_cookies(settings.stars_state_path))
    page = c.fetch("home")
    assert page.status == 200 and "<table>" in page.text and c.requests == 1
    assert [r.method for r in fake.requests] == ["GET"]


def test_only_allowlisted_pages(fake, monkeypatch):
    c = client(fake)
    with pytest.raises(StarsError) as exc:
        c.fetch("gpa_calculator")
    assert exc.value.code == "not_allowed" and fake.requests == []
    monkeypatch.setattr(stars_client, "STARS_READ_PATHS", {"only": "/srs/"})
    with pytest.raises(StarsError):
        c.fetch("home")


def test_new_static_pages_are_plain_gets(fake, settings):
    fake.pages["/srs/ajax/courses.php"] = "<h3>Courses Taken 2026-2027 Fall Semester</h3>"
    fake.pages["/srs-v2/withdraw/course/"] = "<table><tr><td>Withdrawal Deadline:</td></tr></table>"
    write_state(settings.stars_state_path, state())
    c = client(fake, load_cookies(settings.stars_state_path))
    assert "2026-2027 Fall" in c.fetch("courses").text
    assert "Withdrawal" in c.fetch("withdraw_info").text
    assert [(r.method, r.url.path) for r in fake.requests] == [
        ("GET", "/srs/ajax/courses.php"), ("GET", "/srs-v2/withdraw/course/")]
    with pytest.raises(StarsError) as exc:
        c.fetch("courses", params={"semester": "20261"})
    assert exc.value.code == "bad_params"


def test_template_pages_build_exact_urls(fake, settings):
    fake.pages["/srs/ajax/semester.info.php"] = "<h3>Courses Taken 2025-2026 Summer Semester</h3>"
    fake.pages["/syllabus/view/CTIS/365/20261"] = "<h1>Syllabus of CTIS 365</h1>"
    fake.pages["/srs-v2/schedule/index/daily/date/12.11.2026"] = "<h1>Schedule » Daily</h1>"
    write_state(settings.stars_state_path, state())
    c = client(fake, load_cookies(settings.stars_state_path))
    c.fetch("semester_info", params={"semester": "20253"})
    c.fetch("syllabus", params={"dept": "CTIS", "number": "365", "semester": "20261", "section": "1"})
    c.fetch("schedule_daily_date", params={"date": "12.11.2026"})
    assert [str(r.url) for r in fake.requests] == [
        f"{STARS}/srs/ajax/semester.info.php?semester=20253",
        f"{STARS}/syllabus/view/CTIS/365/20261?section=1",
        f"{STARS}/srs-v2/schedule/index/daily/date/12.11.2026",
    ]


@pytest.mark.parametrize("name,params", [
    ("semester_info", None),                                          # parametre eksik
    ("semester_info", {"semester": "20254"}),                         # dönem 1–3 olmalı
    ("semester_info", {"semester": "20253&HIDEIDS=1"}),               # sorgu enjeksiyonu
    ("semester_info", {"semester": "20253", "x": "1"}),               # fazladan parametre
    ("syllabus", {"dept": "../srs", "number": "365", "semester": "20261", "section": "1"}),
    ("schedule_daily_date", {"date": "2026-11-12"}),
])
def test_template_params_rejected_before_any_request(fake, name, params):
    with pytest.raises(StarsError) as exc:
        client(fake).fetch(name, params=params)
    assert exc.value.code == "bad_params" and fake.requests == []


def test_logged_out_ajax_page_is_expired_session(fake, settings):
    # Oturum bitince /srs/ajax/*.php yönlendirmez; 200 ile bu metni döner (2026-11-11).
    fake.pages["/srs/ajax/gradeAndAttend/grade.php"] = (
        "You are logged out from SRS. Please click <a href='/srs/'>here</a> to log in again")
    write_state(settings.stars_state_path, state())
    c = client(fake, load_cookies(settings.stars_state_path))
    with pytest.raises(SessionExpired):
        c.fetch("grades")


def test_expired_session_raises(fake):
    c = client(fake)
    with pytest.raises(SessionExpired):
        c.fetch("home")
    assert [r.url.host for r in fake.requests] == ["stars.example.test", SIGNIN_HOST]
    assert c.session_valid() is False
    page = client(fake).fetch("home", allow_login_page=True)
    assert page.text == LOGIN_FORM and page.final_url.startswith(f"https://{SIGNIN_HOST}/")


def test_sso_cookie_renews_stars_session_without_credentials(settings):
    fake = FakeStars(valid_session="old-gone", valid_sso="sso-1")
    write_state(settings.stars_state_path, state(srs="stale", sso="sso-1"))
    with StarsSession(settings, fake.http) as sess:
        assert sess.client.fetch("home").status == 200
    hosts = [r.url.host for r in fake.requests]
    assert hosts == ["stars.example.test", SIGNIN_HOST, "stars.example.test", "stars.example.test"]
    # Yenilenen çerez dosyaya yazıldı; sonraki okuma yönlendirmesiz.
    saved = {c["name"]: c["value"] for c in json.loads(settings.stars_state_path.read_text())["cookies"]}
    assert saved[SRS_COOKIE] == "s-new-1" and saved[SSO_COOKIE] == "sso-1"
    fake.requests.clear()
    with StarsSession(settings, fake.http) as sess:
        sess.client.fetch("home")
    assert len(fake.requests) == 1


def test_redirect_to_foreign_host_refused(fake):
    def evil(request):
        return __import__("httpx").Response(302, headers={"location": "https://evil.test/x"})

    fake.handler = evil
    with pytest.raises(StarsError) as exc:
        client(fake).fetch("home")
    assert exc.value.code == "bad_redirect"


def test_http_error_and_pause(fake, monkeypatch):
    write_cookies = state()
    from bilkent_asistan.connectors.stars_session import cookies_from_state

    c = client(fake, cookies_from_state(write_cookies))
    with pytest.raises(StarsError) as exc:
        c.fetch("grades")  # sahte dünyada yok → 404
    assert exc.value.code == "http_status"

    sleeps = []
    monkeypatch.setattr(stars_client, "PAUSE_SECONDS", 1.5)
    monkeypatch.setattr(stars_client.time, "sleep", sleeps.append)
    c2 = client(fake, cookies_from_state(write_cookies))
    c2.fetch("home")
    c2.fetch("home")
    assert len(sleeps) == 1 and 0 < sleeps[0] <= 1.5  # ilk istekte bekleme yok


# -- oturum dosyası -------------------------------------------------------------------

def test_state_file_private_and_cookie_summary_has_no_values(settings):
    future = time.time() + 3600
    write_state(settings.stars_state_path, state(srs="SECRET-VALUE", sso="SSO-SECRET", expires=future))
    assert sys.platform == "win32" or (settings.stars_state_path.stat().st_mode & 0o777) == 0o600
    assert sys.platform == "win32" or (settings.stars_dir.stat().st_mode & 0o777) == 0o700
    infos = cookie_summary(settings.stars_state_path)
    assert {i.name for i in infos} == {SRS_COOKIE, SSO_COOKIE}
    assert "SECRET" not in repr(infos) and all(i.expires_at for i in infos)


def test_expired_cookies_not_loaded(settings):
    write_state(settings.stars_state_path, state(expires=time.time() - 10))
    assert len(load_cookies(settings.stars_state_path)) == 0


# -- probe -------------------------------------------------------------------------------

def test_probe_saves_raw_privately_and_signin(fake, settings, tmp_path):
    fake.pages["/srs-v2/exams/finals"] = "<html><title>Final Exams</title><table></table><table></table></html>"
    write_state(settings.stars_state_path, state())
    out = tmp_path / "raw"
    with StarsSession(settings, fake.http) as sess:
        results = run_probe(sess.client, out)
    ok = {r.name: r for r in results if r.ok}
    assert ok["exams_finals"].tables == 2 and ok["exams_finals"].title == "Final Exams"
    assert (out / "exams_finals.html").read_text() == fake.pages["/srs-v2/exams/finals"]
    assert sys.platform == "win32" or ((out / "home.html").stat().st_mode & 0o777) == 0o600
    assert {r.name for r in results if not r.ok and r.error.startswith("http_status")} >= {"grades"}

    signin = capture_signin_page(STARS, SIGNIN_HOST, out, fake.http)
    assert signin.ok and signin.forms == 1 and (out / "signin.html").read_text() == LOGIN_FORM


def test_probe_stops_when_session_expired(fake, settings):
    with StarsSession(settings, fake.http) as sess:
        results = run_probe(sess.client, None)
    assert len(results) == 1 and results[0].error.startswith("session_expired")


# -- elle giriş (sahte Playwright) ----------------------------------------------------------

class FakePage:
    def __init__(self, urls):
        self.urls = list(urls)
        self.url = None
        self.closed = False

    def goto(self, url):
        self.url = self.urls.pop(0)

    def is_closed(self):
        return self.closed

    def wait_for_load_state(self, state):
        pass

    def content(self):
        if "signin" in (self.url or "") and "code" in self.url:
            return ('<html><h1>Enter code</h1><form action="/auth?session_code=SECRETTOKEN&execution=e1">'
                    '<input name="otp" value="123456"><a id="try-email" href="#">Send to e-mail</a></form></html>')
        return ('<html><h1>Sign in</h1><form action="/auth?session_code=SECRETTOKEN">'
                '<input id="username" value="21000001"><input id="password" type="password" value="pw">'
                '</form></html>')

    def wait_for_timeout(self, ms):
        if self.urls:
            self.url = self.urls.pop(0)
        else:
            self.closed = True


class FakeContext:
    def __init__(self, page):
        self.page = page
        self.states = 0

    def new_page(self):
        return self.page

    def storage_state(self):
        self.states += 1
        return state(srs=f"from-browser-{self.states}")


class FakeBrowser:
    def __init__(self, page):
        self.ctx = FakeContext(page)
        self.closed = False

    def new_context(self):
        return self.ctx

    def close(self):
        self.closed = True


def _install_fake_playwright(monkeypatch, page):
    import playwright.sync_api as api

    browser = FakeBrowser(page)
    launched = {}

    class Chromium:
        def launch(self, channel=None, headless=True):
            launched.update(channel=channel, headless=headless)
            return browser

    class PW:
        chromium = Chromium()

        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

    monkeypatch.setattr(api, "sync_playwright", lambda: PW())
    return browser, launched


def test_login_waits_for_verified_stars_page(settings, monkeypatch):
    signin = f"https://{SIGNIN_HOST}/auth"
    page = FakePage([signin, signin, f"{STARS}/srs/landing", f"{STARS}/srs/landing", f"{STARS}/srs/"])
    browser, launched = _install_fake_playwright(monkeypatch, page)
    checks = []

    def verify(st):
        checks.append(st["cookies"][0]["value"])
        return len(checks) == 2  # STARS'a ilk dönüşte henüz oturum yok, ikincisinde var

    login_manual(settings, verify=verify, timeout=60)
    assert launched == {"channel": "chrome", "headless": False} and browser.closed
    assert checks == ["from-browser-1", "from-browser-2"]  # aynı adres iki kez denenmedi
    saved = json.loads(settings.stars_state_path.read_text())
    assert saved["cookies"][0]["value"] == "from-browser-2"


def test_login_records_signin_pages_without_values(settings, monkeypatch):
    signin = f"https://{SIGNIN_HOST}/auth"
    code = f"https://{SIGNIN_HOST}/auth/code?session_code=SECRETTOKEN"
    page = FakePage([signin, signin, code, code, f"{STARS}/srs/"])
    _install_fake_playwright(monkeypatch, page)
    saved = login_manual(settings, verify=lambda st: True, timeout=60)
    assert [p.name for p in saved] == ["01.html", "02.html"]  # aynı yapı iki kez kaydedilmez
    first, second = (p.read_text() for p in saved)
    assert 'id="password"' in first and "21000001" not in first and 'value="pw"' not in first
    assert "Send to e-mail" in second and "123456" not in second and "SECRETTOKEN" not in second
    assert sys.platform == "win32" or all((p.stat().st_mode & 0o777) == 0o600 for p in saved)


def test_login_cancel_keeps_old_state(settings, monkeypatch):
    write_state(settings.stars_state_path, state(srs="old"))
    page = FakePage([f"https://{SIGNIN_HOST}/auth"])
    browser, _ = _install_fake_playwright(monkeypatch, page)
    with pytest.raises(LoginError) as exc:
        login_manual(settings, verify=lambda st: True, timeout=60)
    assert exc.value.code == "cancelled" and browser.closed
    assert json.loads(settings.stars_state_path.read_text())["cookies"][0]["value"] == "old"


# -- komutlar -------------------------------------------------------------------------------

def test_stars_status_without_state(settings):
    result = runner.invoke(cli.app, ["stars", "status"])
    assert result.exit_code == 0 and "Kayıtlı STARS oturumu yok" in result.output


def test_stars_status_check(settings, with_cli):
    write_state(settings.stars_state_path, state(srs="SECRET-s", expires=time.time() + 7200))
    with_cli.valid_session = "SECRET-s"
    result = runner.invoke(cli.app, ["stars", "status", "--check"])
    assert result.exit_code == 0, result.output
    assert "Oturum geçerli" in result.output and f"çerez {SRS_COOKIE} @ stars.example.test" in result.output
    assert "SECRET" not in result.output

    with_cli.valid_session = "rotated"
    result = runner.invoke(cli.app, ["stars", "status", "--check"])
    assert result.exit_code == 1 and "Oturum bitmiş" in result.output


def test_stars_login_requires_terminal(settings, monkeypatch):
    monkeypatch.setattr(cli, "_is_interactive", lambda: False)
    result = runner.invoke(cli.app, ["stars", "login"])
    assert result.exit_code == 1 and "yalnızca terminalden" in result.output


def test_stars_login_success_and_failure(settings, monkeypatch):
    monkeypatch.setattr(cli, "_is_interactive", lambda: True)
    store = Store(connect(settings.db_path))
    store.set_meta(cli.STARS_LOGIN_NEEDED, "1")

    def ok(s):
        write_state(s.stars_state_path, state())

    monkeypatch.setattr(cli, "_stars_login", ok)
    result = runner.invoke(cli.app, ["stars", "login"])
    assert result.exit_code == 0, result.output
    assert "STARS oturumu kaydedildi" in result.output
    assert store.get_meta(cli.STARS_LOGIN_AT) and store.get_meta(cli.STARS_LOGIN_NEEDED) is None

    def cancel(s):
        raise LoginError("cancelled")

    monkeypatch.setattr(cli, "_stars_login", cancel)
    result = runner.invoke(cli.app, ["stars", "login"])
    assert result.exit_code == 1 and "pencere kapatıldı" in result.output and "değişmedi" in result.output


def test_stars_logout(settings):
    write_state(settings.stars_state_path, state())
    assert "silindi" in runner.invoke(cli.app, ["stars", "logout"]).output
    assert not settings.stars_state_path.exists()
    assert "yoktu" in runner.invoke(cli.app, ["stars", "logout"]).output


def test_doctor_stars_save_raw(settings, with_cli, tmp_path, monkeypatch):
    with_cli.pages["/srs/ajax/gradeAndAttend/grade.php"] = "<html><td>CTIS 365</td><td>AA</td></html>"
    write_state(settings.stars_state_path, state())
    # Moodle bölümü bu testin konusu değil: token yok → doctor 1 ile biter ama STARS bölümü önce basılır.
    out = tmp_path / "raw"
    result = runner.invoke(cli.app, ["doctor", "--stars", "--save-raw", str(out)])
    text = result.output
    assert "STARS" in text and "✓ grades: 200 stars.example.test/srs/ajax/gradeAndAttend/grade.php" in text
    assert "AA" not in text.replace("AA\"", "")  # içerik basılmaz
    assert "kişisel veri" in text and "✓ signin:" in text
    assert (out / "grades.html").exists() and (out / "signin.html").exists()


def test_doctor_without_stars_state_is_not_a_failure(settings):
    result = runner.invoke(cli.app, ["doctor"])
    assert "kayıtlı oturum yok" in result.output


def test_recorder_tells_sms_and_email_pages_apart(tmp_path):
    from bilkent_asistan.connectors.stars_session import LoginPageRecorder

    rec = LoginPageRecorder(tmp_path / "pages", SIGNIN_HOST)
    url = f"https://{SIGNIN_HOST}/realms/bilkent/login-actions/authenticate"
    page = ('<html><h1>Enter Verification Code</h1><p>Enter the verification code sent to {to} with the '
            'reference code {ref}. Resend: {t}</p><input id="code-1" class="bk-pin-input"></html>')
    rec.consider(url, page.format(to="+90 *** *** ** 68", ref="TSLHE", t="01:30"))
    rec.consider(url, page.format(to="+90 *** *** ** 68", ref="TSLHE", t="01:29"))  # geri sayım: aynı sayfa
    rec.consider(url, page.format(to="k***@ug.bilkent.edu.tr", ref="ABCDE", t="01:30"))
    assert [p.name for p in rec.saved] == ["01.html", "02.html"]
    assert "@ug.bilkent.edu.tr" in rec.saved[1].read_text()
