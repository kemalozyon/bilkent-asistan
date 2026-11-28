"""STARS connector: izinli sayfaları okur, ayrıştırır, store'a yazar.

- Dönemin ders listesi (courses.php) her sync'te okunur: ders adı, şube, hoca, kredi, tür.
- Müfredat, bilgi kartı (yalnızca akademik alanlar) ve çekilme hakları günde bir kez okunur
  (`DAILY_PAGES`); syllabus (değerlendirme ağırlıkları, FZ kuralı) ders başına dönemde bir kez.
  Syllabus okunamazsa sync hatası sayılmaz, bir sonraki sync'te yeniden denenir.

- Sınavlar → items (kind = 'exam', source = 'stars'); başlangıç = kartlardaki gerçek
  başlangıç saati (yoksa ayrılan bloğun başı), bitiş = bloğun sonu, derslik = location.
- Notlar → grades (source = 'stars'). Devam → attendance + STARS'ın kendi devam oranı.
- Program → schedule (her sync'te baştan). Ders adı ve şubesi STARS'tan (kanonik).
- Kaynağın ilk başarılı sync'i ve yeni görülen bir ders baseline'dır (değişiklik yazılmaz).
- Bir sayfa okunamaz ya da ayrıştırılamazsa yalnızca o kısım atlanır; o kısmın kayıtları
  silinmiş sayılmaz. Oturum bitmişse hiçbir şey yazılmaz ve hata `session_expired` olur.

Model çağırmaz, bildirim göndermez (mimari §4.2).
"""

from __future__ import annotations

import logging
import re
from collections import Counter
from datetime import datetime, timedelta
from types import SimpleNamespace
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

from bilkent_asistan.connectors.base import SyncContext, SyncResult
from bilkent_asistan.grade_match import shadowed_ids
from bilkent_asistan.connectors.stars_client import (
    STARS_READ_PATHS,
    SessionExpired,
    StarsClient,
    StarsError,
)
from bilkent_asistan.connectors.stars_parse import (
    AcademicStatus,
    AttendancePage,
    Curriculum,
    InfoCard,
    SemesterCourses,
    Syllabus,
    WithdrawInfo,
    ExamCard,
    ExamRow,
    GradesPage,
    SemesterRecord,
    SlotRow,
    StarsCourse,
    StarsParseError,
    parse_attendance,
    parse_curriculum,
    parse_elective_set,
    parse_exam_cards,
    parse_finals,
    parse_grades,
    parse_info_card,
    parse_schedule,
    parse_semester_courses,
    parse_syllabus,
    parse_syllabus_credits,
    parse_transcript,
    parse_user_info,
    parse_withdraw_info,
)
from bilkent_asistan.store.repo import (
    AttendanceRecord,
    GradeRecord,
    ItemRecord,
    ScheduleSlot,
    Store,
)
from bilkent_asistan.timeutil import to_iso

log = logging.getLogger(__name__)

SOURCE = "stars"
# Kemal'in STARS öncelikleri: GPA/CGPA, devam, sınav tarihleri, haftalık program (+ not kayıtları).
SYNC_PAGES = ("courses", "user_info", "transcript", "exams_finals", "exams", "grades", "attendance",
              "schedule_weekly")
# Seyrek değişen sayfalar: son başarılı okumadan bu kadar zaman geçmediyse istenmez.
DAILY_PAGES = ("curriculum", "info_card", "withdraw_info")
DAILY_MAX_AGE = timedelta(hours=20)
CREDIT_RETRY_AFTER = timedelta(days=30)  # bulunamayan ders/set kredisi bu kadar sonra yeniden denenir
_PARSERS = {"courses": parse_semester_courses, "user_info": parse_user_info, "transcript": parse_transcript,
            "exams_finals": parse_finals, "exams": parse_exam_cards, "grades": parse_grades,
            "attendance": parse_attendance, "schedule_weekly": parse_schedule, "curriculum": parse_curriculum,
            "info_card": parse_info_card, "withdraw_info": parse_withdraw_info, "syllabus": parse_syllabus,
            "elective_set": parse_elective_set}
_SYLLABUS_PATH_RE = re.compile(r"^/syllabus/view/([A-Z]{2,5})/(\d{3}[A-Z]?)/(\d{4}[123])\?section=(\d{1,3})$")


def local_iso(date: str, hhmm: str | None, tz: str) -> str:
    """'2026-12-16', '17:45' (yerel) → UTC ISO. Saat yoksa günün başı."""
    h, m = (int(x) for x in (hhmm or "00:00").split(":"))
    y, mo, d = (int(x) for x in date.split("-"))
    return to_iso(datetime(y, mo, d, h, m, tzinfo=ZoneInfo(tz)))


def _stale(fetched_at: str | None, now: datetime) -> bool:
    if fetched_at is None:
        return True
    return now - datetime.fromisoformat(fetched_at.replace("Z", "+00:00")) >= DAILY_MAX_AGE


def _dedupe(seen: Counter[str], key: str) -> str:
    seen[key] += 1
    return key if seen[key] == 1 else f"{key}#{seen[key]}"


def _stored_curriculum(store: Store) -> Any:
    """`_remaining_credits` için depodaki müfredat (yalnız kullandığı alanlar); hiç okunmadıysa None."""
    conn = store.conn
    items = [SimpleNamespace(status=r["status"], code=r["code"], name=r["name"]) for r in conn.execute(
        "SELECT status, code, name FROM curriculum_items WHERE source = ? ORDER BY ord", (SOURCE,))]
    sets = [SimpleNamespace(name=r["name"], set_code=r["set_code"]) for r in conn.execute(
        "SELECT name, set_code FROM elective_sets WHERE source = ?", (SOURCE,))]
    return SimpleNamespace(items=items, elective_sets=sets) if items else None


def _semester_code(offering: SemesterCourses | None) -> str | None:
    """Bu dönemin kodu (YYYYT), derslerin syllabus linklerinden."""
    for c in offering.courses if offering else ():
        m = _SYLLABUS_PATH_RE.match(c.syllabus_path or "")
        if m:
            return m.group(3)
    return None


def _recent_semesters(code: str, n: int) -> list[str]:
    """`code` ve ondan önceki dönemler: 20261 → 20261, 20253, 20252, 20251 (T: 1 güz, 2 bahar, 3 yaz)."""
    year, term = int(code[:4]), int(code[4])
    out = []
    for _ in range(n):
        out.append(f"{year}{term}")
        year, term = (year - 1, 3) if term == 1 else (year, term - 1)
    return out


def syllabus_filename(dept: str, number: str, semester_code: str) -> str:
    return f"{dept}-{number}-{semester_code}.html"


def _save_page(path: Path, page: Any) -> None:
    """Sayfayı kullanıcının açabileceği biçimde yazar: göreli linkler STARS'a gitsin diye <base> eklenir,
    script'ler çıkarılır (yerelde çalışmasın). Kullanıcının kendi verisi: dizin 0700, dosya 0600."""
    html = re.sub(r"<script\b[\s\S]*?</script>", "", page.text, flags=re.I)
    base = f'<base href="{page.final_url}">'
    html, n = re.subn(r"<head([^>]*)>", lambda m: f"<head{m.group(1)}>{base}", html, count=1, flags=re.I)
    if not n:
        html = base + html
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(html, encoding="utf-8")
    tmp.chmod(0o600)
    tmp.replace(path)


class StarsConnector:
    name = SOURCE

    def __init__(self, client: StarsClient, tz: str, syllabus_dir: Path | None = None) -> None:
        self.client = client
        self.tz = tz
        # Verilirse syllabus sayfaları burada tam haliyle (HTML) de saklanır; kullanıcı açıp okuyabilsin.
        self.syllabus_dir = syllabus_dir
        self._last_page: Any = None

    def _read(self, name: str, params: dict[str, str] | None = None,
              parse: Any = None) -> tuple[Any, str | None]:
        """(ayrıştırılmış sayfa, None) ya da (None, hata kodu). Oturum bitmişse `SessionExpired`."""
        try:
            page = self.client.fetch(name, params=params)
        except SessionExpired:
            raise
        except StarsError as exc:
            return None, exc.code
        self._last_page = page
        try:
            return (parse or _PARSERS[name])(page.text), None
        except StarsParseError as exc:
            log.warning("STARS ayrıştırma hatası: %s", exc)
            return None, "parse"

    def fetch(self, store: Store | None = None, now: datetime | None = None) -> tuple[dict[str, Any], list[str]]:
        """Sayfaları sırayla okur ve ayrıştırır. `store` verilirse seyrek sayfalar ve syllabus'lar
        yalnızca gerektiğinde istenir. Oturum bitmişse `SessionExpired` yükselir."""
        parsed: dict[str, Any] = {}
        errors: list[str] = []
        due = [p for p in DAILY_PAGES if store is None or now is None or _stale(store.page_fetched_at(SOURCE, p), now)]
        for name in (*SYNC_PAGES, *due):
            result, error = self._read(name)
            if error:
                errors.append(f"{name}:{error}")
            else:
                parsed[name] = result
        if "courses" in parsed and store is not None:
            parsed["syllabi"] = self._syllabi(parsed["courses"], store)
        if store is not None:
            # Müfredat bu sync'te okunmadıysa depodaki son hali kullanılır; bilinen krediler yeniden istenmez.
            cur = parsed.get("curriculum") or _stored_curriculum(store)
            if cur is not None:
                retry = to_iso((now or datetime.now().astimezone()) - CREDIT_RETRY_AFTER)
                parsed["credits"] = self._remaining_credits(cur, parsed.get("courses"), store, retry)
        return parsed, errors

    def _remaining_credits(self, cur: Any, offering: SemesterCourses | None,
                           store: Store, retry_before: str) -> dict[str, tuple[float | None, bool, str]]:
        """Müfredatta alınmamış derslerin kredisi (curriculum.php göstermez); bir kez okunur.
        Zorunlu ders: syllabus'taki 'Credits: Bilkent N' (bu dönemden geriye en çok 4 dönem; açılmayan
        dönemin sayfası boştur). Seçmeli yuva: set sayfasındaki derslerin kredisi (en sık görülen)."""
        known = store.course_credit_keys(SOURCE, retry_before)
        sets = {s.name: s.set_code for s in cur.elective_sets if s.set_code}
        semester = _semester_code(offering)
        out: dict[str, tuple[float | None, bool, str]] = {}
        for it in cur.items:
            if it.status != "Not taken":
                continue
            key = it.code or sets.get(it.name)
            if key is None or key in known or key in out:
                continue
            if it.code is None:
                found, error = self._read("elective_set", {"code": key})
                if found:
                    value, n = Counter(found).most_common(1)[0]
                    out[key] = (value, n == len(found), "elective_set")
                else:
                    log.info("STARS seçmeli seti okunamadı: %s (%s)", key, error or "boş")
                    out[key] = (None, True, "not_found")
                continue
            if semester is None or " " not in it.code:
                continue
            dept, number = it.code.split()
            for sem in _recent_semesters(semester, 4):
                params = {"dept": dept, "number": number, "semester": sem, "section": "1"}
                credits, error = self._read("syllabus", params, parse=parse_syllabus_credits)
                if credits:
                    out[key] = (credits, True, f"syllabus:{sem}")
                    break
            else:
                out[key] = (None, True, "not_found")
        return out

    def _syllabi(self, offering: SemesterCourses, store: Store) -> dict[str, Syllabus]:
        """Bu dönem için henüz okunmamış syllabus'lar. Okunamayanlar hata sayılmaz (sonra yeniden denenir)."""
        out: dict[str, Syllabus] = {}
        for c in offering.courses:
            m = _SYLLABUS_PATH_RE.match(c.syllabus_path or "")
            cid = store.course_id_for(SOURCE, c.code)
            if c.withdrawn or m is None:
                continue
            params = dict(zip(("dept", "number", "semester", "section"), m.groups(), strict=True))
            file = self._syllabus_file(params)
            known = cid is not None and store.syllabus_semester(cid) == offering.semester
            if known and (file is None or file.exists()):
                continue
            result, error = self._read("syllabus", params)
            if error:
                log.info("STARS syllabus okunamadı: %s (%s)", c.code, error)
                continue
            out[c.code] = result
            if file is not None:
                _save_page(file, self._last_page)
        return out

    def _syllabus_file(self, params: dict[str, str]) -> Path | None:
        if self.syllabus_dir is None:
            return None
        return self.syllabus_dir / syllabus_filename(params["dept"], params["number"], params["semester"])

    def sync(self, ctx: SyncContext) -> SyncResult:
        store = ctx.store
        now = to_iso(ctx.clock())
        baseline = not store.has_successful_run(SOURCE)
        run_id = store.start_run(SOURCE, now, baseline=baseline)
        try:
            parsed, errors = self.fetch(store, ctx.clock())
        except SessionExpired:
            store.finish_run(run_id, to_iso(ctx.clock()), ok=False, errors=["session_expired"],
                             counts={}, requests=self.client.requests)
            return SyncResult(source=SOURCE, ok=False, baseline=baseline, requests=self.client.requests,
                              errors=["session_expired"])

        applier = _Applier(store, now, baseline, self.tz, self.client.base_url)
        with store.transaction():
            applier.apply(parsed)
        counts = dict(applier.counts)
        store.finish_run(run_id, to_iso(ctx.clock()), ok=not errors, errors=errors, counts=counts,
                         requests=self.client.requests)
        return SyncResult(source=SOURCE, ok=not errors, baseline=baseline, requests=self.client.requests,
                          counts=counts, errors=errors)


class _Applier:
    def __init__(self, store: Store, now: str, baseline: bool, tz: str, base_url: str) -> None:
        self.store = store
        self.now = now
        self.baseline = baseline
        self.tz = tz
        self.base = base_url
        self.course_ids: dict[str, int] = {}
        self.counts: Counter[str] = Counter()

    # -- dersler ----------------------------------------------------------------------

    def _courses(self, parsed: dict[str, Any]) -> None:
        names: dict[str, str] = {}
        sections: dict[str, str] = {}
        offering: SemesterCourses | None = parsed.get("courses")
        for o in offering.courses if offering else ():
            names[o.code] = o.name           # dönemin ders listesi kanonik kaynaktır
            sections[o.code] = f"{o.section:03d}"
        for page in (parsed.get("grades"), parsed.get("attendance")):
            for c in getattr(page, "courses", []) or []:
                assert isinstance(c, StarsCourse)
                names.setdefault(c.code, c.name)
        for card in parsed.get("exams") or []:
            names.setdefault(card.code, card.course_name)
        for row in [*(parsed.get("exams_finals") or []), *(parsed.get("schedule_weekly") or [])]:
            if row.section:
                sections.setdefault(row.code, row.section)
            names.setdefault(row.code, "")
        for code in sorted(names):
            name = names[code] or code
            cid = self.store.upsert_course_alias(SOURCE, code, f"{code} {names[code]}".strip(), code, name)
            self.store.set_course_details(cid, name=names[code] or None, section=sections.get(code))
            self.course_ids[code] = cid
        self.counts["courses"] = len(self.course_ids)
        for o in offering.courses if offering else ():
            self.store.set_course_offering(
                self.course_ids[o.code], section=f"{o.section:03d}", instructor=", ".join(o.instructors) or None,
                semester=offering.semester, credits=o.credits, ects=o.ects, course_type=o.course_type,
                withdrawn=o.withdrawn)

    def apply(self, parsed: dict[str, Any]) -> None:
        self._courses(parsed)
        if "exams_finals" in parsed:
            self._exams(parsed["exams_finals"], parsed.get("exams") or [])
        if "grades" in parsed:
            self._grades(parsed["grades"])
        if "attendance" in parsed:
            self._attendance(parsed["attendance"])
        if "schedule_weekly" in parsed:
            self._schedule(parsed["schedule_weekly"])
        if "user_info" in parsed:
            self._status(parsed["user_info"])
        if "transcript" in parsed:
            self._transcript(parsed["transcript"])
        if "curriculum" in parsed:
            self._curriculum(parsed["curriculum"])
        for key, (credits, uniform, origin) in (parsed.get("credits") or {}).items():
            self.store.set_course_credit(SOURCE, key, credits, uniform=uniform, origin=origin, now=self.now)
            self.counts["course_credits"] += credits is not None
        if "info_card" in parsed:
            self._info_card(parsed["info_card"])
        if "withdraw_info" in parsed:
            self._withdraw(parsed["withdraw_info"])
        for name in DAILY_PAGES:
            if name in parsed:
                self.store.mark_page_fetched(SOURCE, name, self.now)
        offering: SemesterCourses | None = parsed.get("courses")
        for code, syl in (parsed.get("syllabi") or {}).items():
            self._syllabus(self.course_ids[code], syl, offering.semester if offering else syl.semester)

    # -- sınavlar -----------------------------------------------------------------------

    def _exams(self, rows: list[ExamRow], cards: list[ExamCard]) -> None:
        by_key = {(c.code, c.name, c.date): c for c in cards}
        fresh_course = {cid for code, cid in self.course_ids.items()
                        if not self.store.course_has_items(SOURCE, cid)}
        seen: Counter[str] = Counter()
        ids = []
        for r in rows:
            card = by_key.get((r.code, r.name, r.date))
            start = card.start if card and card.start else r.block_start
            body = [f"Tür: {r.type}", f"Ayrılan blok: {r.block_start} - {r.block_end}"]
            if r.session:
                body.append(f"Oturum: {r.session}")
            if card and card.start and card.start != r.block_start:
                body.append(f"Başlangıç: {card.start}")
            note = card.rooms_note if card else None
            if note and r.rooms and note.endswith(r.rooms):
                note = note[: -len(r.rooms)].strip()  # "Will be announced by the instructor CE-104" → not
            if note and note != r.rooms:
                body.append(f"Derslik notu: {note}")
            cid = self.course_ids[r.code]
            ext = _dedupe(seen, f"exam:{r.code}:{r.name}")
            ids.append(ext)
            rec = ItemRecord(source=SOURCE, external_id=ext, kind="exam", title=r.name, course_id=cid,
                             module=r.type.lower(), due_at=local_iso(r.date, start, self.tz),
                             ends_at=local_iso(r.date, r.block_end, self.tz), location=r.rooms,
                             body="\n".join(body), url=self.base + STARS_READ_PATHS["exams_finals"])
            outcome = self.store.upsert_item(rec, self.now, baseline=self.baseline or cid in fresh_course)
            self.counts[f"exams_{outcome}"] += 1
        self.counts["exams_removed"] += self.store.mark_removed(SOURCE, self.now, kind="exam", seen=ids)

    # -- notlar ---------------------------------------------------------------------------

    def _grades(self, page: GradesPage) -> None:
        listed = {c.code for c in page.courses}
        fresh = {code for code in listed if not self.store.course_has_grades(SOURCE, self.course_ids[code])}
        seen: Counter[str] = Counter()
        per_course: dict[str, list[str]] = {code: [] for code in listed}
        for r in page.rows:
            cid = self.course_ids[r.code]
            ext = _dedupe(seen, f"grade:{r.code}:{r.category or ''}:{r.title}:{r.date or ''}")
            per_course.setdefault(r.code, []).append(ext)
            rec = GradeRecord(source=SOURCE, external_id=ext, course_id=cid, title=r.title,
                              item_type=r.type or r.category, grade_raw=r.grade_raw, grade_text=r.grade_text,
                              range_text=f"0–{r.max_text}" if r.max_text else None, feedback=r.comment,
                              graded_at=local_iso(r.date, None, self.tz) if r.date else None)
            # Moodle'da aynı not varsa (grade_match) STARS kopyası için not olayı yazılmaz (madde 1).
            outcome = self.store.upsert_grade(rec, self.now, baseline=self.baseline or r.code in fresh,
                                              record_event=not self._shadowed(rec))
            self.counts[f"grades_{outcome}"] += 1
        for code, ids in per_course.items():
            if code in self.course_ids:
                self.counts["grades_removed"] += self.store.mark_grades_removed(
                    SOURCE, self.now, course_id=self.course_ids[code], seen=ids)

    def _shadowed(self, rec: GradeRecord) -> bool:
        if not rec.has_grade:
            return False
        rows = [dict(r) for r in self.store.conn.execute(
            """SELECT id, source, title, item_type, grade_raw, grade_text, range_text, feedback FROM grades
               WHERE course_id = ? AND removed_at IS NULL AND (source = 'moodle' OR
                     (source = 'stars' AND external_id != ?))""", (rec.course_id, rec.external_id))]
        rows.append({"id": -1, "source": "stars", "title": rec.title, "item_type": rec.item_type,
                     "grade_raw": rec.grade_raw, "grade_text": rec.grade_text, "range_text": rec.range_text,
                     "feedback": rec.feedback})
        return -1 in shadowed_ids(rows)

    # -- devam -------------------------------------------------------------------------------

    def _attendance(self, page: AttendancePage) -> None:
        listed = {c.code for c in page.courses}
        fresh = {code for code in listed if not self.store.course_has_attendance(SOURCE, self.course_ids[code])}
        seen: Counter[str] = Counter()
        per_course: dict[str, list[str]] = {code: [] for code in listed}
        for r in page.rows:
            cid = self.course_ids[r.code]
            ext = _dedupe(seen, f"{r.code}:{r.date}:{r.title}")
            per_course.setdefault(r.code, []).append(ext)
            rec = AttendanceRecord(source=SOURCE, external_id=ext, course_id=cid, title=r.title, date=r.date,
                                   attended=r.attended, hours=r.hours)
            outcome = self.store.upsert_attendance(rec, self.now, baseline=self.baseline or r.code in fresh)
            self.counts[f"attendance_{outcome}"] += 1
        for code, ids in per_course.items():
            self.store.mark_attendance_removed(SOURCE, self.now, course_id=self.course_ids[code], seen=ids)
            ratio = page.ratios.get(code)
            self.store.set_attendance_summary(SOURCE, self.course_ids[code], ratio[0] if ratio else None,
                                              ratio[1] if ratio else None, self.now)

    # -- program ------------------------------------------------------------------------------

    def _schedule(self, rows: list[SlotRow]) -> None:
        self.counts["schedule_slots"] = self.store.replace_schedule(SOURCE, [
            ScheduleSlot(course_id=self.course_ids.get(r.code), weekday=r.weekday, start=r.start, end=r.end,
                         room=r.room, kind=r.kind, spare=r.spare, section=r.section) for r in rows])

    # -- akademik durum -------------------------------------------------------------------------

    def _status(self, st: AcademicStatus) -> None:
        self.store.set_academic_status(
            SOURCE, self.now, cgpa_text=st.cgpa_text, cgpa=st.cgpa, standing=st.standing,
            class_year=st.class_year, curriculum_semester=st.curriculum_semester,
            registration_semester=st.registration_semester)
        self.counts["academic_status"] = 1

    def _transcript(self, semesters: list[SemesterRecord]) -> None:
        # Baseline tablo başına: transkript ilk kez okunduğunda geçmiş dönemler "yeni not" sayılmaz.
        sem_baseline = self.baseline or not self.store.has_semester_records(SOURCE)
        letter_baseline = self.baseline or not self.store.has_letter_grades(SOURCE)
        seen = []
        for sem in semesters:
            outcome = self.store.upsert_semester(
                SOURCE, self.now, semester=sem.semester, order=sem.order, gpa_text=sem.gpa_text, gpa=sem.gpa,
                cumgpa_text=sem.cumgpa_text, cumgpa=sem.cumgpa, standing=sem.standing, credits=sem.credits,
                points=sem.points, total_credits=sem.total_credits, total_points=sem.total_points,
                baseline=sem_baseline)
            self.counts[f"semesters_{outcome}"] += 1
            for c in sem.courses:
                cid = self.course_ids.get(c.code) or self.store.course_id_for(SOURCE, c.code)
                outcome = self.store.upsert_letter(
                    SOURCE, self.now, semester=sem.semester, code=c.code, name=c.name, course_id=cid,
                    letter=c.letter, credits=c.credits, points=c.points, repeating=c.repeating,
                    baseline=letter_baseline)
                self.counts[f"letters_{outcome}"] += 1
                seen.append(f"{sem.semester}:{c.code}")
        self.store.mark_letters_removed(SOURCE, self.now, seen)

    # -- sayfa haritası: müfredat, bilgi kartı, çekilme, syllabus -------------------------------

    def _curriculum(self, cur: Curriculum) -> None:
        items = [{"year": i.year, "term": i.term, "code": i.code, "name": i.name, "status": i.status,
                  "grade": i.grade, "credits": i.credits, "semester": i.semester, "taken_instead": i.taken_instead,
                  "attempts": [a.__dict__ for a in i.earlier_attempts]} for i in cur.items]
        self.counts["curriculum_items"] = self.store.replace_curriculum(
            SOURCE, items, [(s.name, s.required, s.set_code) for s in cur.elective_sets])
        self.store.set_academic_profile(
            SOURCE, nominal_credit_load=cur.nominal_credit_load, course_load_min=cur.min_course_load,
            course_load_max=cur.max_course_load, curriculum_program=cur.program, curriculum_counts=cur.counts)

    def _info_card(self, card: InfoCard) -> None:
        # Bilgi kartının yük sınırları müfredattakiyle aynıdır; hangisi okunduysa o yazılır.
        self.store.set_academic_profile(
            SOURCE, advisor_name=card.advisor_name, advisor_email=card.advisor_email,
            nominal_credit_load=card.nominal_credit_load, course_load_min=card.course_load_min,
            course_load_max=card.course_load_max, cohort=card.cohort, agpa=card.agpa, rank=card.rank,
            rank_of=card.rank_of, scholarship=card.scholarship)
        self.counts["academic_profile"] = 1

    def _withdraw(self, w: WithdrawInfo) -> None:
        self.store.set_academic_profile(
            SOURCE, withdraw_limit=w.limit, withdraw_used=w.used, withdraw_remaining=w.remaining,
            withdraw_start=w.period_start, withdraw_deadline=w.deadline)
        self.counts["withdraw_info"] = 1

    def _syllabus(self, course_id: int, syl: Syllabus, semester: str | None) -> None:
        self.counts["syllabus_assessments"] += self.store.replace_syllabus(
            SOURCE, course_id, self.now, semester=semester, section=syl.section, coordinator=syl.coordinator,
            instructors=list(syl.instructors), prerequisites=syl.prerequisites,
            final_requirement=syl.final_requirement, weekly=list(syl.weekly),
            assessments=[(a.type, a.label, a.count, a.weight) for a in syl.assessments])
        self.counts["syllabi"] += 1
