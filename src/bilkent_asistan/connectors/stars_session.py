"""STARS oturumu: elle giriş (Playwright, görünür Chrome) ve oturum çerezlerinin saklanması.

- Giriş her zaman kullanıcının kendisi tarafından yapılır: komut görünür bir
  pencere açar, kullanıcı şifre ve doğrulama kodunu girer, araç oturumu devralır.
  Şifre ve kod bu modüle hiç gelmez.
- Oturum, Playwright `storage_state` biçiminde `~/.bilkent-asistan/stars/state.json`
  dosyasında tutulur (dizin 0700, dosya 0600). Bu dosya oturumla eşdeğerdir:
  log'a, ekrana ya da modele çerez değeri yazılmaz (yalnızca ad ve bitiş zamanı).
- Sayfa okumaları tarayıcısız, `httpx` ile ve bu çerezlerle yapılır
  (`stars_client.py`); yanıtların yenilediği çerezler dosyaya geri yazılır.
"""

from __future__ import annotations

import json
import logging
import os
import re
import tempfile
import time
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import Self
from urllib.parse import urlsplit

import httpx

from bilkent_asistan.config import Settings
from bilkent_asistan.connectors.browser import launch_chromium
from bilkent_asistan.connectors.stars_client import (
    SESSION_CHECK_PAGE,
    STARS_READ_PATHS,
    StarsClient,
    make_stars_http_client,
)

log = logging.getLogger(__name__)

# meta anahtarları (gizli değil)
STARS_LOGIN_AT = "stars_login_at"            # son elle/otomatik girişin zamanı
STARS_LOGIN_NEEDED = "stars_login_needed"    # oturum bitti (ne zaman fark edildi); giriş temizler
STARS_LOGIN_NOTIFIED = "stars_login_notified"  # "giriş gerekli" bildiriminin gönderildiği yerel gün

LOGIN_TIMEOUT_SECONDS = 300
POLL_SECONDS = 1.0


class LoginError(Exception):
    def __init__(self, code: str, detail: str | None = None) -> None:
        super().__init__(f"{code}: {detail}" if detail else code)
        self.code = code
        self.detail = detail


# -- durum dosyası -----------------------------------------------------------------

def _read_state(path: Path) -> dict:
    if not path.exists():
        return {"cookies": [], "origins": []}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {"cookies": [], "origins": []}
    if not isinstance(data, dict):
        return {"cookies": [], "origins": []}
    data.setdefault("cookies", [])
    data.setdefault("origins", [])
    return data


def write_state(path: Path, data: dict) -> None:
    """Atomik, 0600. Dizin 0700."""
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    os.chmod(path.parent, 0o700)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=".state-", suffix=".json")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f)
        os.chmod(tmp, 0o600)
        os.replace(tmp, path)
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        raise


def load_cookies(path: Path) -> httpx.Cookies:
    return cookies_from_state(_read_state(path))


def cookies_from_state(state: dict) -> httpx.Cookies:
    jar = httpx.Cookies()
    now = time.time()
    for c in state.get("cookies", []):
        try:
            expires = float(c.get("expires", -1))
            if expires > 0 and expires < now:
                continue  # süresi geçmiş
            jar.set(str(c["name"]), str(c["value"]), domain=str(c.get("domain", "")),
                    path=str(c.get("path", "/")))
        except (KeyError, TypeError, ValueError):
            continue
    return jar


def save_cookies(path: Path, jar: httpx.Cookies) -> None:
    """İstemcinin güncel çerezlerini Playwright biçiminde geri yazar (origins korunur)."""
    data = _read_state(path)
    cookies = []
    for c in jar.jar:
        cookies.append({
            "name": c.name, "value": c.value or "", "domain": c.domain, "path": c.path or "/",
            "expires": float(c.expires) if c.expires else -1, "httpOnly": bool(c.has_nonstandard_attr("HttpOnly")),
            "secure": bool(c.secure), "sameSite": "Lax",
        })
    data["cookies"] = cookies
    write_state(path, data)


@dataclass(frozen=True)
class CookieInfo:
    name: str
    domain: str
    expires_at: datetime | None   # None: oturum çerezi (tarayıcı kapanınca biter)


def cookie_summary(path: Path) -> list[CookieInfo]:
    """Değer olmadan: ad, alan adı, bitiş. Oturum ömrünü ölçmek için (mimari §10)."""
    out = []
    for c in _read_state(path)["cookies"]:
        try:
            exp = float(c.get("expires", -1))
        except (TypeError, ValueError):
            exp = -1
        out.append(CookieInfo(name=str(c.get("name", "?")), domain=str(c.get("domain", "?")),
                              expires_at=datetime.fromtimestamp(exp, UTC) if exp > 0 else None))
    return sorted(out, key=lambda c: (c.domain, c.name))


def delete_state(path: Path) -> bool:
    if path.exists():
        path.unlink()
        return True
    return False


# -- okuma oturumu ----------------------------------------------------------------------

class StarsSession:
    """Kaydedilmiş çerezlerle bir okuma oturumu; kapanınca güncel çerezleri dosyaya yazar."""

    def __init__(self, settings: Settings,
                 http_factory: Callable[[httpx.Cookies], httpx.Client] = make_stars_http_client) -> None:
        self.settings = settings
        self.path = settings.stars_state_path
        self._http = http_factory(load_cookies(self.path))
        self.client = StarsClient(settings.stars.base_url, settings.stars.signin_host, self._http)

    def __enter__(self) -> Self:
        return self

    def __exit__(self, *exc: object) -> None:
        try:
            if self.path.exists():
                save_cookies(self.path, self._http.cookies)
        finally:
            self._http.close()


def has_state(settings: Settings) -> bool:
    return settings.stars_state_path.exists()


# -- elle giriş (görünür tarayıcı) ------------------------------------------------------

def _host(url: str) -> str | None:
    return urlsplit(url).hostname


def verify_state(settings: Settings, state: dict,
                 http_factory: Callable[[httpx.Cookies], httpx.Client] = make_stars_http_client) -> bool:
    """Tarayıcının çerezleriyle tek bir GET: oturum açık mı?"""
    with http_factory(cookies_from_state(state)) as http:
        return StarsClient(settings.stars.base_url, settings.stars.signin_host, http).session_valid()


_TOKEN_RE = re.compile(r"((?:session_code|execution|tab_id|client_data|code|state|nonce)=)[^&\"'\s<>]+")
RECORD_MAX_PAGES = 12


class LoginPageRecorder:
    """Elle girişte SSO sunucusunun gösterdiği her farklı sayfayı kaydeder (M2b için 2FA yapısı).

    Yalnızca yapı: `input` değerleri silinir, URL'lerdeki tek kullanımlık jetonlar maskelenir.
    Hiçbir şeye tıklamaz, hiçbir alana yazmaz. Dosyalar 0600, dizin 0700.
    """

    def __init__(self, directory: Path, signin_host: str, max_pages: int = RECORD_MAX_PAGES) -> None:
        self.directory = directory
        self.signin_host = signin_host
        self.max_pages = max_pages
        self.saved: list[Path] = []
        self._seen: set[str] = set()
        if directory.exists():
            for old in directory.glob("*.html"):
                old.unlink()

    @staticmethod
    def sanitize(html: str) -> str:
        from bs4 import BeautifulSoup

        soup = BeautifulSoup(html, "html.parser")
        for inp in soup.find_all(["input", "textarea"]):
            if inp.name == "textarea":
                inp.string = ""
            if inp.has_attr("value"):
                inp["value"] = ""
        return _TOKEN_RE.sub(r"\1X", str(soup))

    @staticmethod
    def signature(html: str) -> str:
        from bs4 import BeautifulSoup

        soup = BeautifulSoup(html, "html.parser")
        parts = [f"{t.name}:{t.get('id', '')}:{t.get('name', '')}:{t.get('type', '')}"
                 for t in soup.find_all(["input", "button", "a", "select", "form"])]
        parts += [" ".join(h.get_text(" ").split()) for h in soup.find_all(["h1", "h2", "h3"])]
        # Görünen metin de: SMS ve e-posta kod sayfaları aynı yapıda, yalnızca metin ("+90 ***" ya da
        # "k***@...") farklı. Rakamlar (geri sayım) ve büyük harfli referans kodu atılır ki her saniye
        # yeni sayfa sayılmasın.
        for tag in soup(["script", "style"]):
            tag.decompose()
        text = re.sub(r"\d+", "", " ".join(soup.get_text(" ").split()))
        parts.append(re.sub(r"\b[A-Z]{4,8}\b", "", text))
        return "|".join(parts)

    def consider(self, url: str, html: str) -> None:
        if _host(url) != self.signin_host or len(self.saved) >= self.max_pages:
            return
        sig = self.signature(html)
        if sig in self._seen:
            return
        self._seen.add(sig)
        self.directory.mkdir(mode=0o700, parents=True, exist_ok=True)
        path = self.directory / f"{len(self.saved) + 1:02d}.html"
        path.write_text(f"<!-- {_TOKEN_RE.sub(r'\1X', url)} -->\n{self.sanitize(html)}", encoding="utf-8")
        os.chmod(path, 0o600)
        self.saved.append(path)


def login_manual(settings: Settings, *, verify: Callable[[dict], bool] | None = None,
                 timeout: float = LOGIN_TIMEOUT_SECONDS, record: bool = True) -> list[Path]:
    """Görünür Chrome açar; kullanıcı girişi bitirip STARS'a dönünce oturumu kaydeder.

    Ağ trafiği yalnızca tarayıcının kendisi ve STARS'a her dönüşte tek bir doğrulama
    isteğidir; araç hiçbir alana yazmaz, hiçbir düğmeye basmaz. Oturum dosyası yalnızca
    doğrulama başarılı olunca yazılır; vazgeçilirse eski dosya olduğu gibi kalır.

    `record`: SSO sayfalarının yapısını `stars/login-pages/`'a kaydeder (bkz. LoginPageRecorder);
    kaydedilen dosyaların yolları döner.
    """
    verify = verify or (lambda state: verify_state(settings, state))
    recorder = LoginPageRecorder(settings.stars_dir / "login-pages", settings.stars.signin_host) \
        if record else None
    from playwright.sync_api import Error as PlaywrightError
    from playwright.sync_api import sync_playwright

    stars_host = _host(settings.stars.base_url)
    home = settings.stars.base_url + STARS_READ_PATHS[SESSION_CHECK_PAGE]
    path = settings.stars_state_path
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)

    with sync_playwright() as p:
        try:
            browser = launch_chromium(p, settings.stars.browser_channel or None, headless=False)
        except PlaywrightError as exc:
            raise LoginError("browser", str(exc).splitlines()[0][:200]) from None
        try:
            context = browser.new_context()
            page = context.new_page()
            page.goto(home)
            deadline = time.monotonic() + timeout
            last_checked = None
            while True:
                if page.is_closed():
                    raise LoginError("cancelled")
                url = page.url
                if recorder is not None and _host(url) == settings.stars.signin_host:
                    try:
                        recorder.consider(url, page.content())
                    except PlaywrightError:
                        pass  # sayfa o an yükleniyor; bir sonraki turda yeniden bakılır
                on_stars = _host(url) == stars_host and "login" not in urlsplit(url).path.lower()
                if on_stars and url != last_checked:
                    last_checked = url
                    page.wait_for_load_state("load")
                    state = context.storage_state()
                    if verify(state):
                        write_state(path, state)
                        break
                if time.monotonic() > deadline:
                    raise LoginError("timeout")
                page.wait_for_timeout(POLL_SECONDS * 1000)
        except PlaywrightError as exc:
            if "closed" in str(exc).lower():
                raise LoginError("cancelled") from None
            raise LoginError("browser", str(exc).splitlines()[0][:200]) from None
        finally:
            browser.close()
    return recorder.saved if recorder is not None else []
