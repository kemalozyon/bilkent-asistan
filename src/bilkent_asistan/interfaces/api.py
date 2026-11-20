"""Masaüstü uygulamasının (Tauri) Python köprüsü: yalnızca 127.0.0.1'de, tek seferlik token'lı HTTP API.

- Tool'lar MCP sunucusuyla aynı kaynaktan gelir (`build_registry`, `WRITE_TOOLS`); sonuç biçimi de
  aynıdır (`content`, `structuredContent`, `isError`), böylece görünümler iki yerde aynı çalışır.
- Yazan tool'lar iki adımlıdır: ilk çağrı yalnızca `confirmation` (özet + önizleme + durum) döner;
  uygulama kullanıcıya sorar, açık "evet"te aynı çağrı `confirm: <durum>` ile tekrarlanır. Özet bu
  arada değiştiyse eski onay geçmez.
- Her istek `Authorization: Bearer <token>` ister; Host başlığı yalnızca 127.0.0.1/localhost olabilir
  (DNS rebinding'e karşı). Token ve port açılışta stdout'a tek JSON satırı olarak basılır, başka yere
  yazılmaz. Şifreler (kurulum uçları) loglanmaz, yalnızca keychain'e gider.
- Moodle'a yazan teslim (`submit_assignment`) burada da yoktur.
"""

from __future__ import annotations

import contextlib
import json
import os
import secrets
import socket
import sys
import threading
from dataclasses import dataclass
from typing import Any

import anyio
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from bilkent_asistan.config import Settings, ensure_home, write_table_keys
from bilkent_asistan.harness.tools import Level, Registry, ToolContext
from bilkent_asistan.interfaces.mcp_server import EXCLUDED, SYNC_ARGS, Syncer, _state, run_sync
from bilkent_asistan.secrets import IMAP_PASSWORD, MOODLE_TOKEN
from bilkent_asistan.store import read
from bilkent_asistan.tools.grades import WRITE_TOOLS, WriteTool
from bilkent_asistan.tools.read import build_registry

ALLOWED_ORIGINS = ["tauri://localhost", "http://tauri.localhost", "https://tauri.localhost"]
ALLOWED_HOSTS = {"127.0.0.1", "localhost"}
DEV_ORIGIN_ENV = "BILKENT_API_DEV_ORIGIN"


class ToolCall(BaseModel):
    arguments: dict[str, Any] = {}
    confirm: str | None = None


class SyncCall(BaseModel):
    source: str = "all"


class Credentials(BaseModel):
    username: str  # mail kurulumunda adres
    password: str


def tool_body(body: dict[str, Any]) -> dict[str, Any]:
    """MCP'deki `_result` ile aynı biçim (görünümlerin `toToolResult`'u ikisini de okur)."""
    return {"content": [{"type": "text", "text": json.dumps(body, ensure_ascii=False, indent=1)}],
            "structuredContent": body, "isError": "error" in body}


@dataclass
class Setup:
    """Kurulum uçlarının bağımlılıkları (testler sahtesini verir)."""

    moodle: Any   # (username, password) -> (ok, message)
    mail: Any     # (address, password) -> (ok, message)
    stars: Any    # () -> (ok, message)
    status: Any   # () -> dict


def build_app(tool_ctx: ToolContext, token: str, *, setup: Setup | None = None,
              registry: Registry | None = None, writes: tuple[WriteTool, ...] = WRITE_TOOLS,
              syncer: Syncer | None = run_sync) -> Any:
    registry = registry or build_registry(Level.DRAFT)
    tool_ctx.client = "app"
    # Uç fonksiyonları iş parçacığı havuzunda çalışır; tek SQLite bağlantısına erişim sırayla olur.
    db_lock = threading.Lock()
    write_by_name = {w.name: w for w in writes}

    def check(request: Request) -> None:
        host = (request.headers.get("host") or "").rsplit(":", 1)[0].strip("[]")
        if host not in ALLOWED_HOSTS:
            raise HTTPException(403, "host")
        got = request.headers.get("authorization", "")
        if not secrets.compare_digest(got.encode(), f"Bearer {token}".encode()):
            raise HTTPException(401, "token")

    app = FastAPI(title="Bilkent Asistan", docs_url=None, redoc_url=None, openapi_url=None,
                  dependencies=[Depends(check)])
    # `tauri dev` ön yüzü yerel geçici sunucudan (http://localhost:1430) açar; yalnızca geliştirme
    # derlemesi bu değişkeni verir. Token yine gerekir.
    dev_origin = r"http://(localhost|127\.0\.0\.1):\d+" if os.environ.get(DEV_ORIGIN_ENV) == "1" else None
    app.add_middleware(CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_origin_regex=dev_origin,
                       allow_methods=["GET", "POST"], allow_headers=["authorization", "content-type"])

    @app.get("/tools")
    def tools() -> dict[str, Any]:
        names = [t.name for t in registry.visible() if t.name not in EXCLUDED] + list(write_by_name)
        return {"tools": names}

    @app.get("/courses")
    def courses() -> dict[str, Any]:
        with db_lock:
            return {"courses": [{"id": c.id, "code": c.code, "name": c.name, "label": c.label}
                                for c in read.all_courses(tool_ctx.store.conn)]}

    @app.post("/tools/{name}")
    def call_tool(name: str, call: ToolCall) -> dict[str, Any]:
        with db_lock:
            return _call_tool(name, call)

    def _call_tool(name: str, call: ToolCall) -> dict[str, Any]:
        raw = json.dumps(call.arguments)
        if name in EXCLUDED:
            return tool_body({"error": {"code": "forbidden_level", "message": f"{name} uygulamadan kullanılamaz"}})
        write = write_by_name.get(name)
        if write is None:
            return tool_body(registry.call(name, raw, tool_ctx))
        pending = write.plan(raw, tool_ctx)
        if isinstance(pending, dict):
            return tool_body(pending)
        state = _state(pending)
        if call.confirm != state:
            return {"confirmation": {"summary": pending.summary, "preview": pending.preview, "state": state}}
        return tool_body({"outcome": "saved", **pending.apply()})

    @app.post("/sync")
    async def sync(call: SyncCall) -> dict[str, Any]:
        if syncer is None or call.source not in SYNC_ARGS:
            raise HTTPException(400, "source: stars | moodle | all")
        return await syncer(call.source)

    if setup is not None:
        @app.get("/setup/status")
        def setup_status() -> dict[str, Any]:
            return setup.status()

        @app.post("/setup/moodle")
        async def setup_moodle(c: Credentials) -> dict[str, Any]:
            ok, message = await anyio.to_thread.run_sync(setup.moodle, c.username.strip(), c.password)
            return {"ok": ok, "message": message}

        @app.post("/setup/mail")
        async def setup_mail(c: Credentials) -> dict[str, Any]:
            ok, message = await anyio.to_thread.run_sync(setup.mail, c.username.strip(), c.password)
            return {"ok": ok, "message": message}

        @app.post("/setup/stars")
        async def setup_stars() -> dict[str, Any]:
            ok, message = await anyio.to_thread.run_sync(setup.stars)
            return {"ok": ok, "message": message}

    return app


# -- gerçek kurulum adımları (CLI'daki komutların aynı servisleri) -------------------------------

def real_setup(settings: Settings) -> Setup:
    from bilkent_asistan.connectors.moodle import MoodleAuthError, MoodleClient, MoodleError
    from bilkent_asistan.connectors.stars_session import LoginError
    from bilkent_asistan.interfaces import cli

    def moodle(username: str, password: str) -> tuple[bool, str]:
        store = cli._secret_store()
        if not store.is_secure():
            return False, f"Güvenli keychain yok ({store.backend_name()})."
        if not username or not password:
            return False, "Kullanıcı adı ve şifre boş olamaz."
        with cli._http_client() as http:
            client = MoodleClient(settings.moodle_base_url, http)
            try:
                tok = client.fetch_token(username, password)
            except MoodleAuthError as exc:
                return False, f"Token alınamadı: {exc.safe_message}"
            except MoodleError as exc:
                return False, exc.safe_message
            store.set(MOODLE_TOKEN, tok)
            try:
                info = MoodleClient(settings.moodle_base_url, http, token=tok).get_site_info()
            except MoodleError as exc:
                return True, f"Token kaydedildi ama site bilgisi alınamadı: {exc.safe_message}"
        return True, f"Bağlandı: {info.fullname}"

    def mail(address: str, password: str) -> tuple[bool, str]:
        store = cli._secret_store()
        if not store.is_secure():
            return False, f"Güvenli keychain yok ({store.backend_name()})."
        if not address or not password:
            return False, "Adres ve şifre boş olamaz."
        health = cli._mail_connector(settings, address, password).health()
        if not health.ok:
            return False, cli._MAIL_ERR_TR.get(health.summary, health.summary)
        store.set(IMAP_PASSWORD, password)
        write_table_keys(settings.config_path, "mail", {"address": address})
        return True, "Mail girişi doğrulandı ve kaydedildi."

    def stars() -> tuple[bool, str]:
        try:
            cli._stars_login(settings)
        except LoginError as exc:
            return False, {"cancelled": "Pencere kapatıldı, giriş yapılmadı.",
                           "timeout": "5 dakika içinde giriş tamamlanmadı."}.get(
                exc.code, f"Tarayıcı açılamadı ({exc.detail})" if exc.code == "browser" else exc.code)
        return True, "STARS oturumu kaydedildi."

    def status() -> dict[str, Any]:
        store = cli._secret_store()
        return {"moodle": bool(store.get(MOODLE_TOKEN)), "mail": bool(store.get(IMAP_PASSWORD)),
                "stars_session": settings.stars_state_path.exists()}

    return Setup(moodle=moodle, mail=mail, stars=stars, status=status)


def _watch_parent() -> None:
    """Tauri stdin'i açık tutar; kapanınca (uygulama kapandı ya da çöktü) sunucu da kapanır."""
    def run() -> None:
        with contextlib.suppress(Exception):
            while sys.stdin.read(1024):
                pass
        os._exit(0)

    threading.Thread(target=run, name="parent-watch", daemon=True).start()


def serve(settings: Settings, make_ctx: Any, *, port: int = 0, watch_parent: bool = False) -> None:
    """make_ctx: port basıldıktan SONRA çağrılır. Keychain okuması (Moodle token'ı) macOS'ta izin
    penceresi açabilir; arayüz o sırada beklemesin, çekirdeğin açıldığını hemen görsün."""
    import uvicorn

    ensure_home(settings.home)
    token = secrets.token_urlsafe(32)
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    sock.bind(("127.0.0.1", port))
    print(json.dumps({"port": sock.getsockname()[1], "token": token}), flush=True)
    if watch_parent:
        _watch_parent()
    app = build_app(make_ctx(), token, setup=real_setup(settings))
    server = uvicorn.Server(uvicorn.Config(app, log_level="warning", access_log=False))
    anyio.run(lambda: server.serve(sockets=[sock]))

