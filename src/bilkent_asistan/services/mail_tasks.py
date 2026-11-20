"""Hoca maillerinden görev ve iptal çıkarma (madde 15–16). Kural tabanlı; model ve ağ yok.

Kaynak: dersle eşleşmiş AIRS/CLSMAIL ya da hoca/asistan mailleri (Moodle bildirimleri hariç).
- cancellation: "no lab(s) this/next week", "no class today", "cancel today's class", "Class Cancelled",
  "there will be no CTIS 359 classes on Thursday, November 12", "ders yapılmayacak / iptal".
- task: "bring your laptop", "in-class assignment", "attendance is mandatory", "due/deadline … <tarih>".
Tarih: cümlede açık tarih varsa o ("18 November", "13.11.2026", "(15.11-20.11)"); yoksa göreli ifade
mailin yerel tarihine ve ders programına göre çözülür: today, tomorrow, this week, next week,
next class/lecture (programdaki bir sonraki ders bloğu), next lab. Tarih bulunamayan cümle atlanır.
Sınav duyuruları (midterm/final tarihleri) burada değil: get_exams STARS'tan verir.

Metin dış içeriktir: `untrusted_text` olarak döner.
"""

from __future__ import annotations

import re
import sqlite3
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from bilkent_asistan.store.repo import Store
from bilkent_asistan.timeutil import from_iso, to_iso

SCAN_DAYS = 90
TEXT_MAX = 240
MONTHS = {m: i + 1 for i, m in enumerate(
    ("january", "february", "march", "april", "may", "june", "july", "august", "september", "october",
     "november", "december"))}
MONTHS.update({m[:3]: i for m, i in list(MONTHS.items())})
MONTHS.update({m: i + 1 for i, m in enumerate(
    ("ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım",
     "aralık"))})
_MON = "|".join(sorted(MONTHS, key=len, reverse=True))

_CANCEL = re.compile(
    r"(?i)\b(?:no\s+(?:ctis\s*\d{3}\s+|[a-z]{2,5}\s*\d{3}\s+)?(?P<what>labs?|lab\s+sessions?|class(?:es)?|"
    r"lectures?|lessons?)\b(?!\s+(?:hours?|participation))"
    r"|cancel(?:l?ed|l?ing)?\s+(?:today'?s|tomorrow'?s|the|our|this\s+week'?s)?\s*(?P<what2>class|lecture|lab)"
    r"|(?P<what3>class|lecture|lab)(?:es|s)?\s+(?:is|are|will\s+be|has\s+been|have\s+been)?\s*cancel"
    r"|(?P<what4>ders|lab)\w*\s+(?:yapılmayacak|iptal))")
_TASK = re.compile(
    r"(?i)\b(bring\s+(?:your\s+)?(?:own\s+)?(?:laptops?|ipads?|computers?|calculators?)"
    r"|in-?class\s+(?:individual\s+)?(?:assignment|activity|exercise|work)"
    r"|attendance\s+(?:is\s+|will\s+be\s+)?(?:mandatory|compulsory|required|obligatory)"
    r"|(?:due|deadline)\b|submit\s+(?:it\s+|them\s+|your\s+\w+\s+)?(?:by|before|until)\b"
    r"|bilgisayar(?:ınızı)?\s+getir|yoklama\s+(?:alınacak|zorunlu))")
_NOT_CANCEL = re.compile(r"(?i)office\s+hours?|as\s+usual|no\s+class(?:es)?\s+(?:will\s+be\s+)?missed")
_NEXT_CLASS = re.compile(r"(?i)\b(?:in\s+)?(?:our\s+|the\s+)?next\s+(?P<k>class|lecture|session|lab)\b|bir\s+sonraki\s+ders")
_REL = re.compile(r"(?i)\b(today|tonight|tomorrow|this\s+week|next\s+week|bugün|yarın|bu\s+hafta|gelecek\s+hafta|"
                  r"haftaya)\b")
_DMY = re.compile(r"(?<![\d:])(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?(?![\d:])")
_RANGE = re.compile(r"(?<![\d:])(\d{1,2})[./](\d{1,2})(?:[./]\d{4})?\s*[-–]\s*(\d{1,2})[./](\d{1,2})(?:[./]\d{4})?")
_DMON = re.compile(rf"(?i)\b(\d{{1,2}})(?:st|nd|rd|th)?\s+(?:of\s+)?({_MON})\b\.?(?:,?\s+(\d{{4}}))?")
_MOND = re.compile(rf"(?i)\b({_MON})\.?\s+(\d{{1,2}})(?:st|nd|rd|th)?\b(?:,?\s+(\d{{4}}))?")
_SPLIT = re.compile(r"(?<=[.!?])\s+|\n+")


@dataclass(frozen=True)
class MailTask:
    kind: str
    scope: str
    date_from: date
    date_to: date
    text: str
    relative: str | None = None


def _year(month: int, day: int, base: date, year: str | None) -> date | None:
    try:
        if year:
            return date(int(year), month, day)
        d = date(base.year, month, day)
    except ValueError:
        return None
    if (base - d).days > 180:      # Aralık'ta yazılan "5 January"
        d = date(base.year + 1, month, day)
    return d


def explicit_dates(text: str, base: date) -> list[date]:
    out: list[date] = []
    for m in _DMON.finditer(text):
        d = _year(MONTHS[m.group(2).lower()], int(m.group(1)), base, m.group(3))
        if d:
            out.append(d)
    for m in _MOND.finditer(text):
        d = _year(MONTHS[m.group(1).lower()], int(m.group(2)), base, m.group(3))
        if d and d not in out:
            out.append(d)
    for m in _DMY.finditer(text):
        day, month = int(m.group(1)), int(m.group(2))
        if 1 <= month <= 12 and 1 <= day <= 31:
            d = _year(month, day, base, m.group(3))
            if d and d not in out:
                out.append(d)
    return out


def _week(d: date) -> tuple[date, date]:
    start = d - timedelta(days=d.weekday())
    return start, start + timedelta(days=6)


def _relative(word: str, base: date) -> tuple[date, date]:
    w = word.lower()
    if w in ("today", "tonight", "bugün"):
        return base, base
    if w in ("tomorrow", "yarın"):
        return base + timedelta(days=1), base + timedelta(days=1)
    if w.replace(" ", "") in ("thisweek", "buhafta"):
        return _week(base)
    return _week(base + timedelta(days=7))


def next_block(slots: list[tuple[int, str, str]], after: datetime) -> date | None:
    """Programdaki (weekday, start, kind) dilimlerinden `after`'dan sonraki ilk dersin tarihi."""
    if not slots:
        return None
    for offset in range(0, 15):
        d = after.date() + timedelta(days=offset)
        for wd, start, _ in sorted(slots, key=lambda s: s[1]):
            if wd != d.weekday():
                continue
            hh, mm = (int(x) for x in start.split(":"))
            if offset > 0 or (hh, mm) > (after.hour, after.minute):
                return d
    return None


def _scope(word: str | None) -> str:
    return "lab" if word and word.lower().startswith("lab") else "lecture"


def extract(subject: str, body: str, sent: datetime, slots: list[tuple[int, str, str]]) -> list[MailTask]:
    """Tek mailden görev/iptal listesi. `sent` yerel zaman; `slots` dersin programı (weekday, start, kind)."""
    base = sent.date()
    sentences = [subject] + [s.strip() for s in _SPLIT.split(body[:6000]) if s.strip()]
    lab_slots = [s for s in slots if "lab" in (s[2] or "").lower()]
    lec_slots = [s for s in slots if "lab" not in (s[2] or "").lower()]
    out: dict[tuple, MailTask] = {}
    task_hits: list[tuple[str, list[tuple[date, date, str | None]]]] = []

    def dates_for(s: str, scope: str) -> list[tuple[date, date, str | None]]:
        rng = _RANGE.search(s)
        if rng:
            a = _year(int(rng.group(2)), int(rng.group(1)), base, None)
            b = _year(int(rng.group(4)), int(rng.group(3)), base, None)
            if a and b and a <= b:
                return [(a, b, None)]
        found = explicit_dates(s, base)
        if found:
            return [(d, d, None) for d in found]
        nxt = _NEXT_CLASS.search(s)
        if nxt:
            lab = (nxt.group("k") or "").lower() == "lab" or scope == "lab"
            d = next_block(lab_slots if lab and lab_slots else lec_slots or slots, sent)
            if d:
                return [(d, d, nxt.group(0).strip())]
        rel = _REL.search(s)
        if rel:
            a, b = _relative(rel.group(1), base)
            return [(a, b, rel.group(1).lower())]
        return []

    # Konu satırı yalnızca gövde aynı iptali tarihiyle vermediyse kullanılır (gövdedeki açık tarih kazanır).
    subj = _CANCEL.search(subject)
    subj_scope = _scope(subj.group("what") or subj.group("what2") or subj.group("what3") or subj.group("what4")) \
        if subj and not _NOT_CANCEL.search(subject) else None
    subject_dates = dates_for(subject, subj_scope or "lecture")
    for s in sentences[1:]:
        c = _CANCEL.search(s)
        if c and not _NOT_CANCEL.search(s):
            scope = _scope(c.group("what") or c.group("what2") or c.group("what3") or c.group("what4"))
            for a, b, rel in dates_for(s, scope) or (subject_dates if subj_scope == scope else []):
                out.setdefault(("cancellation", scope, a), MailTask("cancellation", scope, a, b, s[:TEXT_MAX], rel))
            continue
        if _TASK.search(s):
            task_hits.append((s, dates_for(s, "lecture")))
    if subj_scope and not any(k[0] == "cancellation" and k[1] == subj_scope for k in out):
        for a, b, rel in subject_dates:
            out[("cancellation", subj_scope, a)] = MailTask("cancellation", subj_scope, a, b, subject[:TEXT_MAX], rel)
    elif not subj_scope and _TASK.search(subject):
        task_hits.insert(0, (subject, subject_dates))
    if task_hits:
        dated = [(s, ds) for s, ds in task_hits if ds]
        if dated:
            text = " · ".join(dict.fromkeys(s for s, _ in task_hits))[:TEXT_MAX]
            a, b, rel = dated[0][1][0]
            out.setdefault(("task", "all", a), MailTask("task", "all", a, b, text, rel))
    return list(out.values())


# -- depo -------------------------------------------------------------------------------------------

_SOURCE = """(m.subject LIKE '%AIRS%' OR m.subject LIKE '%CLSMAIL%' OR m.category = 'ders')
              AND m.from_addr NOT LIKE '%donot.reply@bilkent.edu.tr%'"""


def _slots(conn: sqlite3.Connection, course_id: int) -> list[tuple[int, str, str]]:
    return [(int(r["weekday"]), r["start"], r["kind"] or "") for r in conn.execute(
        "SELECT weekday, start, kind FROM schedule WHERE course_id = ? AND spare = 0", (course_id,))]


def scan_mails(store: Store, tz: str, now: datetime) -> int:
    """Taranmamış ders maillerinden görev/iptal çıkarır, `mail_tasks`'a yazar. Eklenen kayıt sayısı."""
    conn = store.conn
    zone = ZoneInfo(tz)
    rows = conn.execute(
        f"""SELECT m.id, m.course_id, m.subject, m.body_text, COALESCE(m.date, m.first_seen) AS sent
            FROM mails m WHERE m.tasks_scanned = 0 AND m.course_id IS NOT NULL AND {_SOURCE}
              AND COALESCE(m.date, m.first_seen) >= ?""",
        (to_iso(now - timedelta(days=SCAN_DAYS)),)).fetchall()
    added = 0
    with store.transaction():
        for r in rows:
            sent = from_iso(r["sent"]).astimezone(zone)
            for t in extract(r["subject"] or "", r["body_text"] or "", sent, _slots(conn, int(r["course_id"]))):
                cur = conn.execute(
                    """INSERT OR IGNORE INTO mail_tasks(mail_id, course_id, kind, scope, date_from, date_to, relative,
                       text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                    (r["id"], r["course_id"], t.kind, t.scope, t.date_from.isoformat(), t.date_to.isoformat(),
                     t.relative, t.text, to_iso(now)))
                added += cur.rowcount
        conn.execute(f"UPDATE mails SET tasks_scanned = 1 WHERE tasks_scanned = 0 AND id IN "
                     f"({','.join(str(int(r['id'])) for r in rows) or 'NULL'})")
    return added


def mail_items(conn: sqlite3.Connection, start: date, end: date, course_id: int | None = None,
               kind: str | None = None) -> list[dict[str, Any]]:
    """[start, end] yerel tarih aralığıyla kesişen görev/iptaller (kaynak: mail)."""
    sql = """SELECT t.*, c.code AS course_code FROM mail_tasks t LEFT JOIN courses c ON c.id = t.course_id
             WHERE t.date_to >= ? AND t.date_from <= ?"""
    args: list[Any] = [start.isoformat(), end.isoformat()]
    if course_id is not None:
        sql += " AND t.course_id = ?"
        args.append(course_id)
    if kind:
        sql += " AND t.kind = ?"
        args.append(kind)
    return [item_view(r) for r in conn.execute(sql + " ORDER BY t.date_from, t.id", args)]


def item_view(r: sqlite3.Row) -> dict[str, Any]:
    out: dict[str, Any] = {"kind": r["kind"], "source": "mail", "course": r["course_code"], "scope": r["scope"],
                           "date_from": r["date_from"], "date_to": r["date_to"], "mail_id": int(r["mail_id"]),
                           "untrusted_text": r["text"]}
    if r["relative"]:
        out["resolved_from"] = r["relative"]   # "next class" → programdaki bir sonraki ders
    return out


def local_today(now: datetime, tz: str) -> date:
    return now.astimezone(ZoneInfo(tz)).date()
