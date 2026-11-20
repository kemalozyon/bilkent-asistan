"""STARS okuma istemcisi: yalnızca GET, yalnızca izinli sayfalar.

STARS'ın açık API'si yok (M0); oturum açıkken düz HTML sayfaları okunur.
Kimlik, kullanıcının elle girişte açtığı oturumun çerezleridir (bkz.
`stars_session.py`). Bu istemci:

- yalnızca `STARS_READ_PATHS`'teki yolları ve `STARS_READ_TEMPLATES`'teki
  desenlere uyan parametreli yolları ister (tek kaynak, modül sabitleri;
  testler monkeypatch eder), hiçbir form göndermez;
- yönlendirmeleri kendisi izler ve yalnızca STARS ile SSO (Keycloak)
  sunucusuna gider; SSO oturumu hâlâ geçerliyse Keycloak yeni bir STARS
  oturumunu kendiliğinden verir (şifre/kod girilmez);
- giriş sayfasına düşerse `SessionExpired` yükseltir;
- istekler arasında bekler (sistemleri yormamak için).
"""

from __future__ import annotations

import logging
import re
import time
from dataclasses import dataclass
from urllib.parse import urljoin, urlsplit

import httpx

log = logging.getLogger(__name__)

# Ad → yol. Hepsi GET. Yeni sayfa eklemek bilinçli bir karardır (mimari §4.2).
STARS_READ_PATHS: dict[str, str] = {
    "home": "/srs/",   # yalnızca oturum denetimi (`stars status --check`, giriş doğrulaması)
    # Girişten sonra STARS'ın kendisinin yüklediği parçalar (js/ajaxlib.js completeLogin):
    # GPA/CGPA'nın yerini bulmak için şimdilik yalnızca `doctor --stars` okur. Parametresiz GET;
    # `home.php?HIDEIDS=` (duyuru gizler) hiç çağrılmaz.
    "user_info": "/srs/ajax/userInfo.php",
    "home_ajax": "/srs/ajax/home.php",
    "menu": "/srs/includes/menuModel.php",
    "transcript": "/srs/ajax/transcript.php",
    "exams_finals": "/srs-v2/exams/finals",
    "exams": "/srs/ajax/exam/index.php",
    "grades": "/srs/ajax/gradeAndAttend/grade.php",
    "attendance": "/srs/ajax/gradeAndAttend/attend.php",
    "schedule_weekly": "/srs-v2/schedule/index/weekly",
    # Sayfa haritası (docs/STARS Sayfa Haritası - Agent Prompt.md, 2026-11-11): hepsi parametresiz,
    # yalnızca okunan sayfalar. Henüz sync'te ayrıştırılmıyor; `doctor --stars` her birini bir kez okur.
    "courses": "/srs/ajax/courses.php",                    # bu dönemin ders-şube listesi, dönem kodu
    "curriculum": "/srs/ajax/curriculum.php",              # müfredat durumu, seçmeli setleri
    "taken_courses": "/srs/ajax/takenCourses.php",         # dönem özeti + alınan tüm dersler
    "schedule_daily": "/srs-v2/schedule/index/daily",      # bugünün dersleri
    "withdraw_info": "/srs-v2/withdraw/course/",           # çekilme hakları ve son tarih (bilgi sayfası)
    "moodle_courses": "/srs-v2/moodle",                    # ders ↔ Moodle eşlemesi (login linkleri açılmaz)
    "info_card": "/srs/ajax/infoCard.php",                 # danışman, kredi yükü, sıralama; kimlik/aile alanları saklanmaz
}

# Parametreli okuma sayfaları: ad → (yol şablonu, {parametre: tam eşleşmesi gereken desen}).
# Parametreler dışarıdan (ör. derslerin linklerinden) gelir; desen dışı değer istek atılmadan reddedilir.
STARS_READ_TEMPLATES: dict[str, tuple[str, dict[str, str]]] = {
    # Geçmiş dönemin dersleri. Dönem kodu YYYYT: T 1=Fall, 2=Spring, 3=Summer (20253 = 2025-2026 Summer).
    "semester_info": ("/srs/ajax/semester.info.php?semester={semester}", {"semester": r"\d{4}[123]"}),
    "syllabus": ("/syllabus/view/{dept}/{number}/{semester}?section={section}",
                 {"dept": r"[A-Z]{2,5}", "number": r"\d{3}[A-Z]?", "semester": r"\d{4}[123]",
                  "section": r"\d{1,3}"}),
    # Seçmeli setin ders listesi (Credits sütunu); set kodu müfredat sayfasının linkinden gelir.
    "elective_set": ("/srs-v2/curriculum/courses/electives/elective-code/{code}", {"code": r"[A-Z0-9_]{2,24}"}),
    "schedule_daily_date": ("/srs-v2/schedule/index/daily/date/{date}", {"date": r"\d{2}\.\d{2}\.\d{4}"}),
}
SESSION_CHECK_PAGE = "home"
MAX_REDIRECTS = 6
PAUSE_SECONDS = 1.5
TIMEOUT_SECONDS = 30.0
USER_AGENT = "bilkent-asistan/0.1 (local student tool; read-only)"  # başlıklar ASCII olmalı

_PASSWORD_INPUT_RE = re.compile(r"<input[^>]+type=[\"']?password", re.IGNORECASE)
# Oturum bitince /srs/ajax/*.php yönlendirmez, 200 ile bunu döner (2026-11-11'de görüldü).
_LOGGED_OUT_RE = re.compile(r"You are logged out from SRS", re.IGNORECASE)


class StarsError(Exception):
    def __init__(self, code: str, detail: str | None = None) -> None:
        super().__init__(f"{code}: {detail}" if detail else code)
        self.code = code
        self.detail = detail


class SessionExpired(StarsError):
    def __init__(self, detail: str | None = None) -> None:
        super().__init__("session_expired", detail)


@dataclass(frozen=True)
class Page:
    name: str
    status: int
    final_url: str
    text: str
    redirects: int


def make_stars_http_client(cookies: httpx.Cookies | None = None,
                           transport: httpx.BaseTransport | None = None) -> httpx.Client:
    return httpx.Client(timeout=TIMEOUT_SECONDS, headers={"User-Agent": USER_AGENT},
                        follow_redirects=False, cookies=cookies, transport=transport)


def looks_like_login(url: str, text: str, signin_host: str) -> bool:
    parts = urlsplit(url)
    if parts.hostname == signin_host:
        return True
    return ("login" in parts.path.lower() or bool(_PASSWORD_INPUT_RE.search(text))
            or bool(_LOGGED_OUT_RE.search(text[:2000])))


def _resolve_path(name: str, params: dict[str, str] | None) -> str:
    """Adı izinli bir yola çevirir; izinsiz ad ya da desen dışı parametre `StarsError`."""
    if name in STARS_READ_PATHS:
        if params:
            raise StarsError("bad_params", name)
        return STARS_READ_PATHS[name]
    template = STARS_READ_TEMPLATES.get(name)
    if template is None:
        raise StarsError("not_allowed", name)
    path, patterns = template
    params = params or {}
    if set(params) != set(patterns):
        raise StarsError("bad_params", name)
    for key, pattern in patterns.items():
        if not isinstance(params[key], str) or not re.fullmatch(pattern, params[key]):
            raise StarsError("bad_params", f"{name}.{key}")
    return path.format(**params)


class StarsClient:
    """İzinli STARS sayfalarını okur. Çerezler `http.cookies`'te; çağıran sonra kaydeder."""

    def __init__(self, base_url: str, signin_host: str, http: httpx.Client) -> None:
        self.base_url = base_url.rstrip("/")
        self.stars_host = urlsplit(self.base_url).hostname
        self.signin_host = signin_host
        self.http = http
        self.requests = 0
        self._last_request: float | None = None

    @property
    def cookies(self) -> httpx.Cookies:
        return self.http.cookies

    def _pause(self) -> None:
        if self._last_request is not None:
            wait = PAUSE_SECONDS - (time.monotonic() - self._last_request)
            if wait > 0:
                time.sleep(wait)
        self._last_request = time.monotonic()

    def _allowed_host(self, url: str) -> bool:
        parts = urlsplit(url)
        return parts.scheme == "https" and parts.hostname in (self.stars_host, self.signin_host)

    def fetch(self, name: str, *, params: dict[str, str] | None = None,
              allow_login_page: bool = False) -> Page:
        """İzinli bir sayfayı ister. Giriş sayfasına düşerse `SessionExpired` (istenmedikçe).

        Sabit sayfalar `STARS_READ_PATHS`'ten, parametreliler `STARS_READ_TEMPLATES`'ten gelir;
        parametreli sayfada her parametre verilmeli ve kendi desenine tam uymalıdır.
        """
        url = self.base_url + _resolve_path(name, params)
        redirects = 0
        while True:
            if not self._allowed_host(url):
                raise StarsError("bad_redirect", urlsplit(url).hostname or "?")
            self._pause()
            try:
                resp = self.http.get(url)
            except httpx.TimeoutException:
                raise StarsError("timeout") from None
            except httpx.TransportError:
                raise StarsError("connect") from None
            self.requests += 1
            if resp.is_redirect:
                redirects += 1
                if redirects > MAX_REDIRECTS:
                    raise StarsError("too_many_redirects")
                url = urljoin(url, resp.headers.get("location", ""))
                continue
            break

        text = resp.text
        if looks_like_login(url, text, self.signin_host):
            if allow_login_page:
                return Page(name, resp.status_code, url, text, redirects)
            raise SessionExpired(urlsplit(url).hostname)
        if resp.status_code >= 400:
            raise StarsError("http_status", str(resp.status_code))
        return Page(name, resp.status_code, url, text, redirects)

    def session_valid(self) -> bool:
        try:
            self.fetch(SESSION_CHECK_PAGE)
        except SessionExpired:
            return False
        return True
