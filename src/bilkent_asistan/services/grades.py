"""Not listesi (`bilkent grades`, `list_grades`): Moodle esastır (Kemal'in kararı, 2026-11-12).

Aynı kalem hem Moodle'da hem STARS'ta notlanmışsa Moodle'ınki gösterilir, STARS'ınki gizlenir
(`stars_shadowed`). STARS'ta olup Moodle'da karşılığı olmayan notlar "yalnızca STARS" diye kalır.
Eşleşme başlıktan türe ve numaraya göredir (services/planning.py ile aynı kural). Kod not hesaplamaz;
değerler kaynakların gösterdiği metinlerdir.
"""

from __future__ import annotations

import sqlite3
from datetime import datetime
from typing import Any

from bilkent_asistan.services.common import envelope, grade_view
from bilkent_asistan.services.planning import _category, _number
from bilkent_asistan.store import read
from bilkent_asistan.store.repo import Store

NOTE = ("Moodle esastır: aynı kalem iki yerde notlandıysa Moodle'ınki geçerli, STARS'ınki gizlendi "
        "(stars_shadowed). source='stars' olanlar Moodle'da karşılığı bulunmayan notlardır. source='syllabus' "
        "olanlar syllabus'ta olup henüz notlanmamış kalemlerdir (graded: false; weight syllabus ağırlığı).")


def _graded(row: sqlite3.Row) -> bool:
    return row["grade_raw"] is not None or (row["grade_text"] or "-").strip() not in ("", "-")


def _key(row: sqlite3.Row) -> tuple[str | None, int | None]:
    return _category(f"{row['title']} {row['item_type'] or ''}"), _number(row["title"] or "")


def shadowed_by_moodle(rows: list[sqlite3.Row]) -> set[int]:
    """Moodle'da notlanmış aynı türde (ve numara tutuyorsa aynı numarada) kalemi olan STARS notları."""
    moodle = [_key(r) for r in rows if r["source"] == "moodle" and r["item_type"] != "course" and _graded(r)]
    out = set()
    for r in rows:
        if r["source"] != "stars" or not _graded(r):
            continue
        cat, num = _key(r)
        if cat is None:
            continue
        if any(mc == cat and (mn == num or mn is None or num is None) for mc, mn in moodle):
            out.add(int(r["id"]))
    return out


def _pct(x: float) -> str:
    return f"{x:g} %" if float(x).is_integer() else f"{x:.2f} %"


def ungraded_components(store: Store, course: read.CourseRef, rows: list[sqlite3.Row]) -> list[dict[str, Any]]:
    """Syllabus'ta olup henüz not defterinde notu olmayan kalemler (`graded: false`, source='syllabus').

    Birden çok adetli bileşen ("Lab Quiz ×2") kalan adetlere açılır; not defterinde notsuz da olsa
    kaydı bulunan kalem (ör. "HW1 (Upload)") tekrar listelenmez.
    """
    from bilkent_asistan.services.planning import build_grade_plan

    plan = build_grade_plan(store, course)
    present = {_key(r) for r in rows if r["item_type"] != "course"}
    out = []
    for c in plan["components"]:
        if c["done_fraction"] >= 1 or c["multi"]:
            continue
        count = c["count"] or 1
        done = round(c["done_fraction"] * count)
        names = ([c["untrusted_name"]] if count == 1
                 else [f"{c['untrusted_name']} {i}" for i in range(done + 1, count + 1)])
        each = float(c["weight"]) / count
        for name in names:
            if (c["category"], _number(name)) in present and c["category"] is not None:
                continue
            out.append({"id": None, "source": "syllabus", "untrusted_title": name, "type": c["category"],
                        "graded": False, "grade": None, "range": None, "weight": _pct(each)})
    return out


def course_grades(store: Store, course: read.CourseRef, tz: str, *, graded_only: bool = False) -> dict[str, Any]:
    rows = read.grades(store.conn, course.id)
    hidden = shadowed_by_moodle(rows)
    total = next((r for r in rows if r["item_type"] == "course" and r["source"] == "moodle"), None)
    items = [r for r in rows if r["item_type"] != "course" and int(r["id"]) not in hidden
             and (_graded(r) or not graded_only)]
    items.sort(key=lambda r: (r["source"] != "moodle", r["id"]))
    views = [grade_view(r, tz, with_course=False) for r in items]
    if not graded_only:
        views += ungraded_components(store, course, rows)
    return {
        "course": course.label,
        "count": len(views),
        "graded": sum(1 for r in items if _graded(r)),
        "items": views,
        "course_total": grade_view(total, tz, with_course=False) if total is not None else None,
        "stars_shadowed": [r["title"] for r in rows if int(r["id"]) in hidden],
    }


def build_grades(store: Store, now: datetime, tz: str, course: read.CourseRef | None = None,
                 *, graded_only: bool = False) -> dict[str, Any]:
    if course is not None:
        courses = [course]
    else:
        courses = [read.CourseRef(int(r["id"]), r["code"], r["name"]) for r in store.conn.execute(
            """SELECT DISTINCT c.id, c.code, c.name FROM grades g JOIN courses c ON c.id = g.course_id
               WHERE g.removed_at IS NULL ORDER BY COALESCE(c.code, c.name)""")]
    out = [course_grades(store, c, tz, graded_only=graded_only) for c in courses]
    if course is None:
        out = [c for c in out if c["count"] or (c["course_total"] or {}).get("graded")]
    return envelope(store, now, tz, note=NOTE, graded_only=graded_only, courses=out)
