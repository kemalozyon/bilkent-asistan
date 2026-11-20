"""Hoca maillerinden görev ve iptal (madde 15–16): kural çıkarma, göreli tarih, tool'lara yansıma."""

from __future__ import annotations

import json
from datetime import UTC, date, datetime, timedelta
from zoneinfo import ZoneInfo

import pytest

from bilkent_asistan.harness.tools import ToolContext
from bilkent_asistan.services import mail_tasks as M
from bilkent_asistan.store.db import connect
from bilkent_asistan.store.repo import Store
from bilkent_asistan.timeutil import to_iso
from bilkent_asistan.tools.read import build_registry

TZ = "Europe/Istanbul"
NOW = datetime(2026, 11, 16, 6, 0, tzinfo=UTC)          # Pazartesi 09:00 yerel
LEC = [(2, "13:30", "Face-to-face Lecture"), (2, "14:30", "Face-to-face Lecture")]   # Çarşamba
LAB = [(3, "10:30", "Face-to-face Lab/Studio")]                                       # Perşembe


def local(y, m, d, h=12):
    return datetime(y, m, d, h, tzinfo=ZoneInfo(TZ))


# -- çıkarma (gerçek maillerden) ---------------------------------------------------------------------

def test_no_labs_next_week_explicit_range_wins_over_subject():
    got = M.extract("[AIRS: ALLCLSMAIL] CTIS365 - No Lab Sessions Next Week",
                    "Dear Students,\n\nThere will be no labs next week(15.11-20.11)\n\nGood luck on your LQ2 :)",
                    local(2026, 11, 13), LEC + LAB)
    [c] = got
    assert (c.kind, c.scope, c.date_from, c.date_to) == ("cancellation", "lab", date(2026, 11, 15), date(2026, 11, 20))


def test_no_lab_this_week_resolves_week():
    [c] = M.extract("[AIRS: ALLCLSMAIL] CTIS365 - No Lab This Week",
                    "This is a reminder that there will be no CTIS 365 lab sessions this week.", local(2026, 10, 26),
                    LAB)
    assert (c.scope, c.date_from, c.date_to, c.relative) == ("lab", date(2026, 10, 26), date(2026, 11, 1), "this week")


def test_no_classes_on_two_named_days():
    got = M.extract("[AIRS: ALLCLSMAIL] About CTIS 359 November 12 & 13 Classes",
                    "Please note that since Midterm Exam is scheduled for 13.11.2026, Friday, there will be no CTIS 359 "
                    "classes on Thursday, November 12, or Friday, November 13, 2026.", local(2026, 11, 10), LEC)
    assert sorted(c.date_from for c in got) == [date(2026, 11, 12), date(2026, 11, 13)]
    assert {c.scope for c in got} == {"lecture"}


def test_class_cancelled_today():
    [c] = M.extract("[AIRS: CLSMAIL (20261-HCIV-101-14)] NO CLASS TODAY - The instructor is ill",
                    "I'm sorry to announce that I have to cancel today's class.", local(2026, 10, 22, 9), LEC)
    assert (c.kind, c.date_from) == ("cancellation", date(2026, 10, 22))


def test_next_class_task_resolved_from_schedule():
    """COMD 358: Pazar akşamı gelen "In our next class … Bring Your Laptop" → Çarşamba dersi."""
    [t] = M.extract("[AIRS: CLSMAIL (20261-COMD-358-6)] In-Class Assignment – HW3 (Bring Your Laptop/iPad)",
                    "Dear all,\n\nIn our next class, you will complete HW 3 – In-Class Individual Assignment.",
                    local(2026, 11, 15, 19), LEC)
    assert (t.kind, t.date_from, t.relative) == ("task", date(2026, 11, 18), "In our next class")
    assert "Bring Your Laptop" in t.text


@pytest.mark.parametrize("subject,body", [
    ("Running Late to Class", "I'm running a little late due to traffic."),
    ("Reminder – Tomorrow's Class", "we will have our class tomorrow as usual"),
    ("No Office Hour Today", "I will not be holding my regular office hour today."),
])
def test_not_cancellations(subject, body):
    assert [t for t in M.extract(subject, body, local(2026, 11, 3), LEC) if t.kind == "cancellation"] == []


def test_next_block_same_day_later_slot():
    assert M.next_block(LEC, local(2026, 11, 18, 9)) == date(2026, 11, 18)
    assert M.next_block(LEC, local(2026, 11, 18, 15)) == date(2026, 11, 25)


# -- depo ve tool'lar -------------------------------------------------------------------------------

@pytest.fixture
def store():
    s = Store(connect(":memory:"))
    c = s.conn
    s.cid = c.execute("INSERT INTO courses(code, name) VALUES ('CTIS 365', 'x')").lastrowid
    for wd, start, kind in LEC + LAB:
        c.execute("INSERT INTO schedule(source, course_id, weekday, start, \"end\", room, kind, spare) "
                  "VALUES ('stars', ?, ?, ?, ?, 'B', ?, 0)", (s.cid, wd, start, start[:2] + ":20", kind))
    for uid, subj, body, when in [
            (1, "[AIRS: ALLCLSMAIL] CTIS365 - No Lab Sessions Next Week", "There will be no labs next week(15.11-20.11)",
             NOW - timedelta(days=3)),
            (2, "[AIRS: ALLCLSMAIL] CTIS 365 – Bring your laptop", "Please bring your laptop to our next class.",
             NOW - timedelta(hours=1))]:
        c.execute("""INSERT INTO mails(uidvalidity, uid, from_addr, subject, date, body_text, course_id, first_seen,
                     last_seen) VALUES (1, ?, 'Efe <efe@bilkent.edu.tr>', ?, ?, ?, ?, ?, ?)""",
                  (uid, subj, to_iso(when), body, s.cid, to_iso(when), to_iso(when)))
    assert M.scan_mails(s, TZ, NOW) == 2
    return s


def test_scan_is_idempotent(store):
    assert M.scan_mails(store, TZ, NOW) == 0


def _call(store, name, **args):
    return build_registry().call(name, json.dumps(args), ToolContext(store=store, clock=lambda: NOW, tz=TZ))


def test_upcoming_and_week_include_mail_items(store):
    up = _call(store, "list_upcoming", days=7)
    kinds = {(i["kind"], i["source"], i["date_from"]) for i in up["mail_items"]}
    assert kinds == {("cancellation", "mail", "2026-11-15"), ("task", "mail", "2026-11-18")}
    assert "mail_items" in up["mail_note"]
    wk = _call(store, "get_week", days_each_side=3)
    assert wk["window"]["days_each_side"] == 3 and len(wk["from_mail"]) == 2
    assert _call(store, "get_week", days=3)["window"]["days_each_side"] == 3   # eski ad


def test_schedule_marks_cancelled_lab_block(store):
    blocks = _call(store, "get_schedule")["blocks"]
    lab = next(b for b in blocks if "Lab" in b["kind"])
    lec = next(b for b in blocks if "Lecture" in b["kind"])
    assert lab["cancelled"] is True and lab["cancelled_date"] == "2026-11-19" and lab["cancel_mail_id"]
    assert "cancelled" not in lec
