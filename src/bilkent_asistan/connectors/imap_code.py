"""STARS doğrulama kodunu Bilkent IMAP'ten okur (M2b otomatik giriş).

Salt okunur: kutu `readonly` açılır, mailler `BODY.PEEK[]` ile alınır (okundu
bayrağı dahil sunucuda hiçbir şey değişmez). Model yoktur: kod düz regex ile
ayıklanır. Kod ve şifre hiçbir log'a, hata mesajına ya da ekrana yazılmaz.

Kod maili (Kemal'in örneği, 2026-11-09):
    gönderen  Bilkent Üniversitesi <noreply@bilkent.edu.tr>
    konu      Email Code
    gövde     "Your verification code is: 12345 for ABCDE"
"ABCDE" giriş denemesine özgü bir referanstır; doğrulama sayfasında da görünüyorsa
eşleşen mail seçilir, böylece eski ya da başka bir denemenin kodu kullanılmaz.
"""

from __future__ import annotations

import email
import imaplib
import logging
import re
import time
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from email.message import Message
from email.utils import parsedate_to_datetime

log = logging.getLogger(__name__)

CODE_SENDER = "noreply@bilkent.edu.tr"
CODE_SUBJECT = "Email Code"
CODE_RE = re.compile(r"verification code is:?\s*(\d{4,8})\s+for\s+([A-Z0-9]{3,12})\b", re.IGNORECASE)
TAG_RE = re.compile(r"<[^>]+>")
DEFAULT_HOST = "mail.bilkent.edu.tr"
DEFAULT_PORT = 993
WAIT_SECONDS = 90
POLL_SECONDS = 5
CLOCK_SKEW = timedelta(seconds=60)   # sunucu ve bilgisayar saati arasındaki fark payı
MAX_CANDIDATES = 5


class ImapCodeError(Exception):
    """Kodlar: connect, login, select, not_found. Mesajda gizli bilgi olmaz."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


@dataclass(frozen=True)
class CodeMail:
    code: str
    reference: str
    received_at: datetime


def _body_text(msg: Message) -> str:
    parts = []
    for part in (msg.walk() if msg.is_multipart() else [msg]):
        if part.get_content_maintype() != "text":
            continue
        payload = part.get_payload(decode=True)
        if not isinstance(payload, bytes):
            continue
        text = payload.decode(part.get_content_charset() or "utf-8", errors="replace")
        parts.append(TAG_RE.sub(" ", text) if part.get_content_subtype() == "html" else text)
    return " ".join(" ".join(parts).split())


def parse_code_mail(raw: bytes, received_at: datetime) -> CodeMail | None:
    msg = email.message_from_bytes(raw)
    sender = (msg.get("From") or "").lower()
    if CODE_SENDER not in sender:
        return None
    m = CODE_RE.search(_body_text(msg))
    if not m:
        return None
    return CodeMail(code=m.group(1), reference=m.group(2).upper(), received_at=received_at)


def _internaldate(meta: bytes) -> datetime | None:
    parsed = imaplib.Internaldate2tuple(meta)
    if parsed is None:
        return None
    return datetime.fromtimestamp(time.mktime(parsed), UTC)


def _received(meta: bytes, msg_raw: bytes) -> datetime | None:
    when = _internaldate(meta)
    if when is not None:
        return when
    try:
        return parsedate_to_datetime(email.message_from_bytes(msg_raw).get("Date", "")).astimezone(UTC)
    except (TypeError, ValueError):
        return None


ImapFactory = Callable[[str, int], imaplib.IMAP4]


class CodeFetcher:
    """Bir giriş denemesi için: `since`ten sonra gelen kod maillerini bekler."""

    def __init__(self, address: str, password: str, *, host: str = DEFAULT_HOST, port: int = DEFAULT_PORT,
                 imap_factory: ImapFactory = imaplib.IMAP4_SSL, sleep: Callable[[float], None] = time.sleep,
                 monotonic: Callable[[], float] = time.monotonic) -> None:
        self.address = address
        self._password = password
        self.host = host
        self.port = port
        self.imap_factory = imap_factory
        self.sleep = sleep
        self.monotonic = monotonic

    def check_login(self) -> None:
        """Yalnızca giriş + çıkış (kutu açılmaz). `auto-login enable` şifreyi böyle doğrular."""
        conn = self._connect()
        try:
            conn.logout()
        except (imaplib.IMAP4.error, OSError):
            pass

    def _connect(self) -> imaplib.IMAP4:
        try:
            conn = self.imap_factory(self.host, self.port)
        except (OSError, imaplib.IMAP4.error):
            raise ImapCodeError("connect") from None
        try:
            conn.login(self.address, self._password)
        except imaplib.IMAP4.error:
            raise ImapCodeError("login") from None
        return conn

    def wait(self, since: datetime, choose: Callable[[list[CodeMail]], CodeMail | None],
             timeout: float = WAIT_SECONDS) -> CodeMail:
        """`since`ten sonra gelen kod maillerini en çok `timeout` sn yoklar; `choose` birini seçer."""
        conn = self._connect()
        try:
            typ, _ = conn.select("INBOX", readonly=True)
            if typ != "OK":
                raise ImapCodeError("select")
            deadline = self.monotonic() + timeout
            while True:
                found = self._candidates(conn, since)
                picked = choose(found) if found else None
                if picked is not None:
                    return picked
                if self.monotonic() >= deadline:
                    raise ImapCodeError("not_found")
                self.sleep(POLL_SECONDS)
        finally:
            try:
                conn.logout()
            except (imaplib.IMAP4.error, OSError):
                pass

    def _candidates(self, conn: imaplib.IMAP4, since: datetime) -> list[CodeMail]:
        day = (since - timedelta(days=1)).strftime("%d-%b-%Y")
        typ, data = conn.uid("SEARCH", None, "SINCE", day, "FROM", f'"{CODE_SENDER}"',
                             "SUBJECT", f'"{CODE_SUBJECT}"')
        if typ != "OK" or not data or not data[0]:
            return []
        uids = data[0].split()[-MAX_CANDIDATES:]
        out = []
        for uid in reversed(uids):  # en yeni önce
            typ, parts = conn.uid("FETCH", uid, "(INTERNALDATE BODY.PEEK[])")
            if typ != "OK" or not parts or not isinstance(parts[0], tuple):
                continue
            meta, raw = parts[0]
            received = _received(meta, raw)
            if received is None or received < since - CLOCK_SKEW:
                continue
            mail = parse_code_mail(raw, received)
            if mail is not None:
                out.append(mail)
        return out
