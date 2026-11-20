"""GPA senaryosu (`project_gpa`, `bilkent gpa --if`): "bu dönem şu harfleri alsam GPA/CGPA kaç olur".

Hesabı kod yapar, model değil. Başlangıç STARS'ın son açıklanan dönemindeki toplamlarıdır
(`semester_records.total_credits/total_points`; STARS'ın CGPA'sı = puan / kredi). Bu dönemin
harfsiz dersleri senaryodaki harfle eklenir. Tekrar alınan derste (Bilkent: son not geçerli) eski
denemenin kredisi ve puanı toplamdan çıkar; eski deneme sayılmayan bir harfse (W, U, …) zincirde
geriye gidilir. Kredisi 0 olan dersler (staj, GE 250) hesaba girmez.

`include_remaining`: müfredatta henüz alınmamış dersler/seçmeli yuvaları da (mezuniyete kadar) eklenir.
curriculum.php alınmamış dersin kredisini göstermez; STARS sync bunu syllabus'tan (zorunlu ders) ve seçmeli
set sayfasından (`course_credits`) bir kez okur. Hâlâ bilinmeyen krediler `assumed_credits` (varsayılan 3)
sayılır ve sonuçta `credits_assumed` diye işaretlenir; setteki dersler farklı kredideyse en sık görülen
değer kullanılır ve `credits_typical` işaretlenir. GE ve staj kalemleri S/U ve kredisiz varsayılıp dışarıda kalır.
"""

from __future__ import annotations

import re
import sqlite3
from dataclasses import dataclass
from typing import Any

from bilkent_asistan.store.repo import Store

POINTS = {"A+": 4.0, "A": 4.0, "A-": 3.7, "B+": 3.3, "B": 3.0, "B-": 2.7, "C+": 2.3, "C": 2.0, "C-": 1.7,
          "D+": 1.3, "D": 1.0, "F": 0.0, "FX": 0.0, "FZ": 0.0}
LETTERS = tuple(POINTS)


class GpaError(Exception):
    def __init__(self, code: str, message: str, **extra: Any) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.extra = extra


_CODE = re.compile(r"([A-Za-z]{2,5})[\s_\-]*(\d{3})")


def norm_code(text: str) -> str:
    """'CTIS365', 'ctis-365', 'COMD_358', "'CTIS 365'" → 'CTIS 365'; kod yoksa olduğu gibi (büyük harf)."""
    m = _CODE.search(text)
    return f"{m.group(1).upper()} {m.group(2)}" if m else " ".join(text.upper().split())


def norm_letter(text: str) -> str:
    letter = text.strip().strip("'\"").strip().upper()
    if letter not in POINTS:
        raise GpaError("bad_letter", f"geçersiz harf: {text} (geçerli: {', '.join(LETTERS)})")
    return letter


@dataclass
class _Attempt:
    semester: str
    code: str
    letter: str | None
    credits: float
    points: float | None
    repeating: str | None


def _attempts(conn: sqlite3.Connection) -> list[_Attempt]:
    return [_Attempt(r["semester"], r["code"], r["letter"], float(r["credits"] or 0), r["points"], r["repeating"])
            for r in conn.execute("SELECT semester, code, letter, credits, points, repeating FROM letter_grades "
                                  "WHERE removed_at IS NULL")]


def _counted(a: _Attempt) -> bool:
    return a.letter in POINTS and a.credits > 0


def _replaced(by_key: dict[tuple[str, str], _Attempt], a: _Attempt) -> _Attempt | None:
    """Tekrar zincirinde toplama sayılmış en yakın eski deneme."""
    seen = set()
    ref = a.repeating
    while ref and ref not in seen:
        seen.add(ref)
        # "2024-2025 Spring GE 250": ders kodu son iki parça
        parts = ref.split(" ")
        sem, code = " ".join(parts[:-2]), " ".join(parts[-2:])
        prev = by_key.get((sem, code))
        if prev is None:
            return None
        if _counted(prev):
            return prev
        ref = prev.repeating
    return None


_FAIL = {"F", "FX", "FZ"}


def credit_summary(conn: sqlite3.Connection) -> dict[str, Any] | None:
    """Kredi sayıları kodla: "kaç kredi aldım, kaçını geçtim" sorusu dönem kredilerini toplayarak
    cevaplanamaz (W, FZ ve tekrar alınan dersin eski denemesi o toplamlarda da var)."""
    attempts = _attempts(conn)
    if not attempts:
        return None
    by_key = {(a.semester, a.code): a for a in attempts}
    replaced = {id(old) for a in attempts if _counted(a) and (old := _replaced(by_key, a)) is not None}
    graded = [a for a in attempts if a.letter is not None]
    counted = [a for a in graded if _counted(a) and id(a) not in replaced]
    passed = [a for a in counted if a.letter not in _FAIL]
    failed = [a for a in counted if a.letter in _FAIL]
    current = [a for a in attempts if a.letter is None and a.credits > 0]
    base = conn.execute("SELECT total_credits FROM semester_records WHERE total_credits IS NOT NULL "
                        "ORDER BY ord LIMIT 1").fetchone()

    def names(xs: list[_Attempt]) -> list[str]:
        return [f"{a.code} {a.letter} ({a.semester}, {a.credits:g} kr)" for a in xs]

    return {
        "cgpa_credits": sum(a.credits for a in counted),
        "stars_total_credits": float(base["total_credits"]) if base else None,
        "passed_credits": sum(a.credits for a in passed),
        "passed_courses": len(passed),
        "failed_not_repeated": names(failed),
        "in_progress_credits": sum(a.credits for a in current),
        "in_progress_courses": [a.code for a in current],
        "withdrawn": names(withdrawn := [a for a in graded if a.letter == "W"]),
        "withdrawn_count": len(withdrawn),
        "replaced_by_repeat": names([a for a in graded if id(a) in replaced]),
        "repeated_courses": (chains := _repeat_chains(attempts)),
        "repeated_count": len(chains),
        "lists_complete": True,
        "registered_credits_all_attempts": sum(a.credits for a in attempts),
        "remaining_curriculum": _remaining_credit_view(conn),
        "note": ("Kodla hesaplandı. withdrawn, repeated_courses ve failed_not_repeated listeleri TAMDIR: "
                 "transkriptteki bütün denemelerden çıkarıldı, başka W/tekrar/kalan ders yok; listede olmayan "
                 "bir ders ya da dönem ekleme. cgpa_credits = CGPA'ya sayılan kredi (tekrar alınan dersin yalnızca son "
                 "notu; W/S/U ve 0 kredili dersler hariç), STARS'ın toplamıyla aynı olmalı. passed_credits = "
                 "geçilen (F/FX/FZ dışı) kredi. semesters[].credits dönemde kayıtlı kredidir; bunları "
                 "toplama. remaining_curriculum = müfredatta henüz alınmamış kalemler (kredisi bilinmeyenler credits_unknown'da; S/U ve staj kalemleri ayrı); mezuniyete kalan ≈ in_progress + remaining. Bu dönem harfsiz dersler (in_progress) henüz hiçbir toplamda yok."),
    }


_NO_GPA = ("internship", "staj")


def _repeat_chains(attempts: list[_Attempt]) -> list[str]:
    """Birden çok kez alınan dersler, eskiden yeniye: "TURK 102: C (2024-2025 Spring) → W (…) → A- (…)"."""
    by_code: dict[str, list[_Attempt]] = {}
    for a in reversed(attempts):  # letter_grades en yeni dönemden eskiye sıralı
        by_code.setdefault(a.code, []).append(a)
    return [f"{code}: " + " → ".join(f"{a.letter or 'devam ediyor'} ({a.semester})" for a in xs)
            for code, xs in by_code.items() if len(xs) > 1]


def _remaining_credit_view(conn: sqlite3.Connection) -> dict[str, Any]:
    items = remaining_items(conn)
    known = [i for i in items if i["credits"] is not None]
    unknown = [i["course"] for i in items if i["credits"] is None and not i["no_gpa"]]
    known_sum = sum(float(i["credits"]) for i in known if not i["no_gpa"])
    return {"courses": len(items), "known_credits": known_sum,
            "credits_unknown": unknown,
            "estimated_credits": known_sum + 3.0 * len(unknown),
            "estimate_note": (f"{len(unknown)} kalemin kredisi henüz okunmadı, 3 sayıldı (`bilkent stars sync` "
                              "gerçek kredileri okur)") if unknown else "krediler STARS'tan",
            "no_gpa_items": [i["course"] for i in items if i["no_gpa"]]}


def remaining_items(conn: sqlite3.Connection) -> list[dict[str, Any]]:
    """Müfredatta 'Not taken' kalemler: ders kodu ya da seçmeli yuvası adı, bilinen kredi (yoksa None)."""
    out = []
    rows = conn.execute(
        """SELECT i.code, i.name, COALESCE(i.credits, c.credits) AS credits,
                  COALESCE(c.uniform, 1) AS uniform
           FROM curriculum_items i
           LEFT JOIN elective_sets s ON s.source = i.source AND s.name = i.name AND i.code IS NULL
           LEFT JOIN course_credits c ON c.source = i.source AND c.key = COALESCE(i.code, s.set_code)
           WHERE i.status = 'Not taken' ORDER BY i.ord""")
    for r in rows:
        label = r["code"] or r["name"]
        no_gpa = (r["code"] or "").startswith("GE ") or any(w in (r["name"] or "").lower() for w in _NO_GPA)
        out.append({"course": label, "name": r["name"], "credits": r["credits"], "no_gpa": no_gpa,
                    "typical": not r["uniform"]})
    return out


def project_gpa(store: Store, letters: dict[str, str], default_letter: str = "", *,
                include_remaining: bool = False, remaining_letter: str = "",
                assumed_credits: float = 3.0, course_credits: dict[str, float] | None = None) -> dict[str, Any]:
    conn = store.conn
    base = conn.execute(
        """SELECT semester, cumgpa, total_credits, total_points FROM semester_records
           WHERE total_credits IS NOT NULL AND total_points IS NOT NULL ORDER BY ord LIMIT 1""").fetchone()
    if base is None:
        raise GpaError("no_transcript", "STARS transkripti okunmamış; `bilkent stars sync` gerekli")
    attempts = _attempts(conn)
    by_key = {(a.semester, a.code): a for a in attempts}
    current = [a for a in attempts if a.letter is None]
    if not current:
        raise GpaError("no_current", "harfi açıklanmamış (sürmekte olan) ders yok")
    semester = current[0].semester
    current = [a for a in current if a.semester == semester and a.credits > 0]
    wanted = {norm_code(k): norm_letter(v) for k, v in letters.items()}
    default = norm_letter(default_letter) if default_letter.strip() else None
    unknown = sorted(set(wanted) - {a.code for a in current})
    if unknown:
        raise GpaError("unknown_course", f"bu dönem alınan derslerde yok: {', '.join(unknown)}",
                       courses=[a.code for a in current])
    missing = [a.code for a in current if a.code not in wanted and default is None]
    if missing:
        raise GpaError("letters_needed", "her ders için harf ya da default_letter gerekli",
                       courses=[a.code for a in current], missing=missing)

    credits, points = float(base["total_credits"]), float(base["total_points"])
    sem_credits = sem_points = 0.0
    rows = []
    for a in current:
        letter = wanted.get(a.code, default)
        assert letter is not None
        p = POINTS[letter] * a.credits
        sem_credits += a.credits
        sem_points += p
        old = _replaced(by_key, a)
        if old is not None:
            credits -= old.credits
            points -= float(old.points or 0)
        credits += a.credits
        points += p
        rows.append({"course": a.code, "credits": a.credits, "letter": letter, "points": round(p, 2),
                     "replaces": f"{old.semester} {old.letter}" if old else None})
    semester_cgpa = round(points / credits, 2) if credits else None

    remaining: dict[str, Any] | None = None
    if include_remaining:
        rl = norm_letter(remaining_letter) if remaining_letter.strip() else default
        if rl is None:
            raise GpaError("letters_needed", "kalan dersler için remaining_letter ya da default_letter gerekli")
        overrides = {norm_code(k): float(v) for k, v in (course_credits or {}).items()}
        items, skipped, assumed = [], [], 0
        for it in remaining_items(conn):
            if it["no_gpa"]:
                skipped.append(it["course"])
                continue
            key = norm_code(it["course"])
            cr = overrides.get(key, it["credits"])
            was_assumed = cr is None
            cr = float(assumed_credits if cr is None else cr)
            assumed += was_assumed
            p = POINTS[rl] * cr
            credits += cr
            points += p
            row = {"course": it["course"], "credits": cr, "credits_assumed": was_assumed, "letter": rl,
                   "points": round(p, 2)}
            if it["typical"] and key not in overrides and not was_assumed:
                row["credits_typical"] = True
            items.append(row)
        remaining = {"letter": rl, "courses": items, "credits": sum(i["credits"] for i in items),
                     "assumed_credit_count": assumed, "assumed_credits": assumed_credits,
                     "excluded_no_gpa": skipped}
    out = {
        "semester": semester,
        "base": {"after_semester": base["semester"], "credits": float(base["total_credits"]),
                 "points": float(base["total_points"]), "stars_cgpa": base["cumgpa"],
                 "cgpa": round(float(base["total_points"]) / float(base["total_credits"]), 2)},
        "courses": rows,
        "semester_gpa": round(sem_points / sem_credits, 2) if sem_credits else None,
        "cgpa_after_semester": semester_cgpa,
        "cgpa": round(points / credits, 2) if credits else None,
        "total_credits": credits,
        "note": ("Hesap bizim: STARS'ın son açıklanan toplamları + bu dönem senaryo harfleri; tekrar alınan "
                 "derste eski not çıkarılır (son not geçerli). Bilkent harf puanları: A 4.0, A- 3.7, B+ 3.3, "
                 "B 3.0, B- 2.7, C+ 2.3, C 2.0, C- 1.7, D+ 1.3, D 1.0, F/FX/FZ 0. Sayıları aynen aktar."
                 + (" Kalan müfredat eklendi: krediyi STARS göstermediği derslerde varsayım kullanıldı "
                    "(credits_assumed); GE ve staj kalemleri S/U sayılıp dışarıda bırakıldı. Bunu söyle."
                    if remaining else "")),
    }
    if remaining is not None:
        out["remaining"] = remaining
    return out
