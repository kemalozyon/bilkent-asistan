"""`bilkent doctor --stars [--save-raw DİZİN]`: izinli STARS sayfalarını bir kez okur.

Ekrana yalnızca durum, son adresin yolu, boyut, sayfa başlığı ve tablo sayısı basılır
(içerik basılmaz). `--save-raw` ham HTML'i verilen dizine yazar: bu dosyalar kişisel
veridir (not, devamsızlık), dizin git'e girmemelidir (`tests/fixtures/**/raw/` ignore'da).
Giriş sayfası (Keycloak formu) çerezsiz ayrı bir istekle alınır; M2b'de alan adları için.
"""

from __future__ import annotations

import os
import re
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlsplit

import httpx

from bilkent_asistan.connectors.stars_client import (
    SESSION_CHECK_PAGE,
    STARS_READ_PATHS,
    StarsClient,
    StarsError,
    make_stars_http_client,
)

_TITLE_RE = re.compile(r"<title[^>]*>(.*?)</title>", re.IGNORECASE | re.DOTALL)
_TABLE_RE = re.compile(r"<table\b", re.IGNORECASE)
_FORM_RE = re.compile(r"<form\b", re.IGNORECASE)


@dataclass(frozen=True)
class ProbeResult:
    name: str
    ok: bool
    status: int | None = None
    final_path: str | None = None
    size: int = 0
    title: str | None = None
    tables: int = 0
    forms: int = 0
    error: str | None = None
    saved: Path | None = None


def _describe(name: str, status: int, url: str, text: str, out_dir: Path | None) -> ProbeResult:
    title = _TITLE_RE.search(text)
    saved = None
    if out_dir is not None:
        saved = out_dir / f"{name}.html"
        saved.write_text(text, encoding="utf-8")
        os.chmod(saved, 0o600)
    parts = urlsplit(url)
    return ProbeResult(name=name, ok=True, status=status, final_path=f"{parts.hostname}{parts.path}",
                       size=len(text.encode()), title=" ".join(title.group(1).split())[:80] if title else None,
                       tables=len(_TABLE_RE.findall(text)), forms=len(_FORM_RE.findall(text)), saved=saved)


def run_probe(client: StarsClient, out_dir: Path | None) -> list[ProbeResult]:
    """Her izinli sayfa için bir istek. Oturum bitmişse ilk sayfada durur."""
    if out_dir is not None:
        out_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
    results = []
    for name in STARS_READ_PATHS:
        try:
            page = client.fetch(name)
        except StarsError as exc:
            results.append(ProbeResult(name=name, ok=False, error=exc.code + (f" ({exc.detail})" if exc.detail else "")))
            if exc.code == "session_expired":
                break
            continue
        results.append(_describe(name, page.status, page.final_url, page.text, out_dir))
    return results


def capture_signin_page(base_url: str, signin_host: str, out_dir: Path | None,
                        http_factory: Callable[[httpx.Cookies | None], httpx.Client] = make_stars_http_client,
                        ) -> ProbeResult:
    """Çerezsiz istek: STARS giriş sayfasına (Keycloak) yönlendirir; formun HTML'i (kişisel veri yok)."""
    with http_factory(None) as http:
        client = StarsClient(base_url, signin_host, http)
        try:
            page = client.fetch(SESSION_CHECK_PAGE, allow_login_page=True)
        except StarsError as exc:
            return ProbeResult(name="signin", ok=False, error=exc.code)
    return _describe("signin", page.status, page.final_url, page.text, out_dir)
