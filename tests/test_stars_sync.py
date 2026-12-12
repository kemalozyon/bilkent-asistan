"""STARS: ayrıştırıcılar (temizlenmiş gerçek sayfalar), sync, değişiklikler, komutlar ve tool'lar."""

import sys
import json
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from typer.testing import CliRunner

from bilkent_asistan.config import load_settings
from bilkent_asistan.connectors import stars_client
from bilkent_asistan.connectors.base import SyncContext
from bilkent_asistan.connectors.stars import StarsConnector, local_iso
from bilkent_asistan.connectors.stars_client import STARS_READ_PATHS, StarsClient
from bilkent_asistan.connectors.stars_parse import (
    StarsParseError,
    parse_attendance,
    parse_exam_cards,
    parse_finals,
    parse_grades,
    parse_schedule,
)
from bilkent_asistan.connectors.stars_session import (
    STARS_LOGIN_AT,
    STARS_LOGIN_NEEDED,
    STARS_LOGIN_NOTIFIED,
    write_state,
)
from bilkent_asistan.harness.tools import ToolContext
from bilkent_asistan.interfaces import cli
from bilkent_asistan.notify import RecordingNotifier
from bilkent_asistan.secrets import MemorySecretStore
from bilkent_asistan.services.sync import run_sync
from bilkent_asistan.store.db import connect
from bilkent_asistan.store.repo import Store
from bilkent_asistan.timeutil import to_iso
from bilkent_asistan.tools.read import build_registry

from .stars_world import SIGNIN_HOST, STARS, FakeStars, state

FIX = Path(__file__).parent / "fixtures" / "stars"
TZ = "Europe/Istanbul"
NOW = datetime(2026, 11, 11, 15, 0, tzinfo=UTC)  # 18:00 yerel, Çarşamba
runner = CliRunner()


def page(name: str) -> str:
    return (FIX / f"{name}.html").read_text(encoding="utf-8")


# Sayfa haritası fixture'ları gerçek ders kodlarıyla kaydedildi; eski fixture'ların sahte kodlarına çevrilir.
_FAKE_COURSES = [("CTIS", "365", "ABC", "Applied Data Analysis", "Data Things"),
                 ("CTIS", "359", "ABC", "Principles of Software Engineering", "Software Craft"),
                 ("CTIS", "290", "ABC", "Summer Internship", "Internship"),
                 ("COMD", "358", "XYZ", "Professional Communication", "Writing Well"),
                 ("HCIV", "102", "HIS", "History of Civilization II", "World History II"),
                 ("HCIV", "101", "HIS", "History of Civilization I", "World History I")]


def faked(html: str) -> str:
    for dept, num, fake, name, fake_name in _FAKE_COURSES:
        html = html.replace(f"{dept} {num}", f"{fake} {num}").replace(f"/{dept}/{num}/", f"/{fake}/{num}/")
        html = html.replace(name, fake_name)
    return (html.replace("GE 250", "GE 100").replace("/GE/250/", "/GE/100/")
            .replace("Collegiate Activities Program I", "Campus Program"))


SYLLABUS_COURSES = ("ABC 365", "GE 100", "HIS 101", "HIS 102", "ABC 359", "XYZ 358", "ABC 290")


def syllabus_path(code: str) -> str:
    dept, num = code.split()
    return f"/syllabus/view/{dept}/{num}/20261"


def pages() -> dict[str, str]:
    out = {STARS_READ_PATHS[n]: page(n) for n in
           ("home", "user_info", "transcript", "exams_finals", "exams", "grades", "attendance",
            "schedule_weekly")}
    out.update({STARS_READ_PATHS[n]: faked(page(n)) for n in ("courses", "curriculum", "info_card", "withdraw_info")})
    generic = faked(page("syllabus_ge"))
    for code in SYLLABUS_COURSES:
        out[syllabus_path(code)] = (faked(page("syllabus")) if code == "ABC 365" else
                                    generic.replace("Syllabus of GE 100", f"Syllabus of {code}"))
    out.update(credit_pages())
    return out


# Müfredatta alınmamış dersler (fixture sırasıyla) ve kredileri; syllabus'u yalnızca bu dönem var.
REMAINING_CREDITS = {"GE 251": 1, "CTIS 487": 4, "CTIS 310": 10, "CTIS 411": 3, "CTIS 496": 3, "CTIS 456": 3}
ELECTIVE_SET_PATH = "/srs-v2/curriculum/courses/electives/elective-code/"
REMAINING_PATHS = ([syllabus_path(c) for c in ("GE 251", "CTIS 487", "CTIS 310", "CTIS 411", "CTIS 496")]
                   + [ELECTIVE_SET_PATH + "CTIS_ACE", ELECTIVE_SET_PATH + "CTIS_F_RE", syllabus_path("CTIS 456"),
                      ELECTIVE_SET_PATH + "CTIS_HCE"])


def credit_pages() -> dict[str, str]:
    out = {syllabus_path(c): f"<html><body><h1>Syllabus of {c} - X</h1><p>Credits: Bilkent {n} ECTS 5</p></body></html>"
           for c, n in REMAINING_CREDITS.items()}
    mixed = page("elective_set")  # 3, 3, 4 kredi
    out[ELECTIVE_SET_PATH + "CTIS_HCE"] = mixed
    out[ELECTIVE_SET_PATH + "CTIS_ACE"] = mixed.replace('"text-center">4<', '"text-center">3<')
    out[ELECTIVE_SET_PATH + "CTIS_F_RE"] = mixed.replace('"text-center">4<', '"text-center">3<')
    return out


FIRST_SYNC_PATHS = [STARS_READ_PATHS[n] for n in
                    ("courses", "user_info", "transcript", "exams_finals", "exams", "grades", "attendance",
                     "schedule_weekly", "curriculum", "info_card", "withdraw_info")] + [
                    syllabus_path(c) for c in SYLLABUS_COURSES] + REMAINING_PATHS


@pytest.fixture(autouse=True)
def no_pause(monkeypatch):
    monkeypatch.setattr(stars_client, "PAUSE_SECONDS", 0)


@pytest.fixture
def store():
    return Store(connect(":memory:"))


def sync(store, fake, now=NOW):
    with fake.http() as http:
        http.cookies.set("SRSSESSID", fake.valid_session, domain="stars.example.test", path="/")
        client = StarsClient(STARS, SIGNIN_HOST, http)
        return StarsConnector(client, TZ).sync(SyncContext(store=store, clock=lambda: now))


# -- ayrıştırıcılar ----------------------------------------------------------------------

def test_parse_finals():
    rows = parse_finals(page("exams_finals"))
    assert len(rows) == 10
    first, hist = rows[0], rows[7]
    assert (first.code, first.section, first.type, first.name) == ("ABC 365", "001", "Quiz", "ABC 365: Lab Quiz I")
    assert (first.date, first.block_start, first.block_end) == ("2026-10-14", "17:30", "19:00")
    assert first.session == "Face-to-face" and first.rooms.count(",") == 3
    assert hist.code == "HIS 102" and hist.rooms is None  # derslik henüz yok


def test_parse_exam_cards_have_real_start_and_room_note():
    cards = {(c.code, c.name): c for c in parse_exam_cards(page("exams"))}
    lab = cards[("ABC 365", "ABC 365: Lab Exam")]
    assert lab.start == "17:45" and lab.block == ("17:30", "19:30") and not lab.past
    assert lab.course_name == "Data Things"
    quiz2 = cards[("ABC 359", "ABC 359 Quiz 2")]
    assert quiz2.rooms_note.startswith("Will be announced by the instructor")
    assert cards[("ABC 365", "ABC 365: Midterm Exam")].past


def test_parse_grades_and_course_list():
    g = parse_grades(page("grades"))
    assert [c.code for c in g.courses] == ["ABC 290", "ABC 359", "GE 100", "XYZ 358", "HIS 101", "ABC 365",
                                           "HIS 102"]
    [row] = g.rows
    assert (row.code, row.category, row.title, row.date) == ("ABC 359", "QME", "Quiz", "2026-10-23")
    assert (row.grade_text, row.grade_raw, row.max_text, row.comment) == ("71,5", 71.5, "100", "first quiz")


def test_parse_attendance():
    a = parse_attendance(page("attendance"))
    assert len(a.rows) == 40 and a.with_data == {"ABC 359", "XYZ 358", "ABC 365", "HIS 102"}
    assert a.ratios["ABC 359"] == ("56.00%", 56.0)
    assert a.rows[0].title == "Week1-1" and a.rows[0].date == "2026-09-17" and a.rows[0].hours == 1.0


def test_parse_schedule():
    slots = parse_schedule(page("schedule_weekly"))
    assert len(slots) == 22
    s = slots[0]
    assert (s.code, s.section, s.weekday, s.start, s.end) == ("ABC 359", "001", 1, "08:30", "09:20")
    assert s.spare and s.kind == "Face-to-face Lecture"
    assert any(x.kind == "Face-to-face Lab/Studio" for x in slots)


@pytest.mark.parametrize("parser, html", [
    (parse_finals, "<html><table><tr><th>Ders</th></tr></table></html>"),
    (parse_grades, "<html><h4>Something else</h4></html>"),
    (parse_attendance, "<html></html>"),
    (parse_schedule, "<html><table><tr><td>x</td></tr></table></html>"),
])
def test_changed_layout_fails_loudly(parser, html):
    with pytest.raises(StarsParseError):
        parser(html)


def test_local_iso():
    assert local_iso("2026-12-16", "17:45", TZ) == "2026-12-16T14:45:00Z"
    assert local_iso("2026-10-23", None, TZ) == "2026-10-22T21:00:00Z"


# -- sync ----------------------------------------------------------------------------------

def test_first_sync_is_baseline_and_writes_everything(store):
    fake = FakeStars(pages())
    res = sync(store, fake)
    assert res.ok and res.baseline and res.requests == len(FIRST_SYNC_PATHS) == 27
    assert [r.url.path for r in fake.requests] == FIRST_SYNC_PATHS
    assert store.conn.execute("SELECT COUNT(*) FROM changes").fetchone()[0] == 0

    lab = store.conn.execute("SELECT * FROM items WHERE title = 'ABC 365: Lab Exam'").fetchone()
    assert lab["kind"] == "exam" and lab["source"] == "stars" and lab["module"] == "other"
    assert lab["due_at"] == "2026-12-16T14:45:00Z" and lab["ends_at"] == "2026-12-16T16:30:00Z"
    assert "Başlangıç: 17:45" in lab["body"] and lab["location"].startswith("R-")

    course = store.conn.execute("SELECT * FROM courses WHERE code = 'ABC 365'").fetchone()
    assert course["name"] == "Data Things" and course["section"] == "001"
    assert store.conn.execute("SELECT COUNT(*) FROM courses").fetchone()[0] == 7
    grade = store.conn.execute("SELECT * FROM grades WHERE source = 'stars'").fetchone()
    assert grade["grade_text"] == "71,5" and grade["range_text"] == "0–100" and grade["feedback"] == "first quiz"
    assert store.conn.execute("SELECT COUNT(*) FROM attendance").fetchone()[0] == 40
    assert store.conn.execute("SELECT COUNT(*) FROM schedule").fetchone()[0] == 22
    assert res.counts["exams_new"] == 10 and res.counts["schedule_slots"] == 22


def test_stars_merges_with_moodle_course_by_code(store):
    cid = store.upsert_course_alias("moodle", "101", "ABC 365 (All Sections)", "ABC 365", "ABC 365 (All Sections)")
    sync(store, FakeStars(pages()))
    assert store.course_id_for("stars", "ABC 365") == cid
    assert store.conn.execute("SELECT name FROM courses WHERE id = ?", (cid,)).fetchone()[0] == "Data Things"


def test_second_sync_records_exam_move_room_grade_and_absence(store):
    fake = FakeStars(pages())
    sync(store, fake)
    p = pages()
    finals = STARS_READ_PATHS["exams_finals"]
    p[finals] = p[finals].replace("04.12.2026&nbsp;17:30 - 19:30", "07.12.2026&nbsp;17:30 - 19:30")
    p[finals] = p[finals].replace("<td></td>", "<td>R-999</td>", 1)  # HIS 102 vizesine derslik geldi
    cards = STARS_READ_PATHS["exams"]
    p[cards] = p[cards].replace("<td class=\"bold\">04.12.2026</td>", "<td class=\"bold\">07.12.2026</td>")
    grades = STARS_READ_PATHS["grades"]
    p[grades] = p[grades].replace(
        "</table></div></div>",
        "<tr><td>Quiz</td><td>QME</td><td>06/11/2026</td><td><b>88</b> / 100</td><td>second</td></tr>"
        "</table></div></div>", 1)
    att = STARS_READ_PATHS["attendance"]
    p[att] = p[att].replace("</table><div>Attendance Ratio",
                            "<tr><td>Week10-1</td><td>11.11.2026</td><td><b>0</b> / 2</td></tr>"
                            "</table><div>Attendance Ratio", 1)
    fake.pages = p
    res = sync(store, fake, NOW + timedelta(hours=7))
    assert res.ok and not res.baseline

    kinds = {}
    for r in store.conn.execute("SELECT kind, entity, old, new FROM changes"):
        kinds.setdefault(r["kind"], []).append(r)
    assert json.loads(kinds["due_changed"][0]["new"]) == {"due_at": "2026-12-07T14:30:00Z"}
    loc = [r for r in kinds["updated"] if "location" in json.loads(r["new"])["fields"]]
    assert loc and json.loads(loc[0]["new"])["location"] == "R-999"
    assert json.loads(kinds["grade_posted"][0]["new"])["grade"] == "88"
    absence = kinds["absence_added"][0]
    assert absence["entity"] == "attendance" and json.loads(absence["new"])["hours"] == 2.0

    from bilkent_asistan.services.changes import build_changes
    data = build_changes(store, NOW + timedelta(hours=7), TZ)
    assert data["important"] == data["total"] == 4
    lines = [x for g in data["groups"] for x in g["items"]]
    from bilkent_asistan.services.changes import describe_change
    texts = {describe_change(v) for v in lines}
    assert "ABC 359 Quiz 2 (sınav): son tarih 04.12 17:30 → 07.12 17:30" in texts
    assert any(t.startswith("devamsızlık: Week10-1 (2026-11-11), katılım 0/2 saat") for t in texts)


def test_failed_page_keeps_its_records(store):
    fake = FakeStars(pages())
    sync(store, fake)
    p = pages()
    p[STARS_READ_PATHS["exams_finals"]] = "<html><table><tr><th>?</th></tr></table></html>"
    fake.pages = p
    res = sync(store, fake, NOW + timedelta(hours=7))
    assert not res.ok and res.errors == ["exams_finals:parse"]
    active = store.conn.execute("SELECT COUNT(*) FROM items WHERE kind='exam' AND removed_at IS NULL").fetchone()[0]
    assert active == 10  # tablo okunamadı diye sınavlar silinmedi


def test_expired_session_writes_nothing(store):
    fake = FakeStars(pages(), valid_session="other")
    with fake.http() as http:
        res = StarsConnector(StarsClient(STARS, SIGNIN_HOST, http), TZ).sync(
            SyncContext(store=store, clock=lambda: NOW))
    assert not res.ok and res.errors == ["session_expired"]
    assert store.conn.execute("SELECT COUNT(*) FROM items").fetchone()[0] == 0
    run = store.last_run("stars")
    assert run["ok"] == 0 and run["error"] == "session_expired"


# -- orkestrasyon (run_sync) ----------------------------------------------------------------

@pytest.fixture
def settings(isolated_home):
    isolated_home.mkdir(parents=True, exist_ok=True)
    (isolated_home / "config.toml").write_text(
        f'[stars]\nbase_url = "{STARS}"\nsignin_host = "{SIGNIN_HOST}"\n', encoding="utf-8")
    return load_settings()


def _run(settings, fake, now, **kw):
    def no_moodle():
        raise AssertionError("bu testte Moodle yok")

    return run_sync(settings, secrets=MemorySecretStore(), http_factory=no_moodle, clock=lambda: now,
                    moodle=False, stars_http_factory=fake.http, **kw)


def test_session_age_gate_and_stale_notification(settings):
    fake = FakeStars(pages())
    write_state(settings.stars_state_path, state())
    store = Store(connect(settings.db_path))
    rec = RecordingNotifier()

    # Giriş zamanı bilinmiyor: arka plan STARS'a hiç istek atmaz.
    out = _run(settings, fake, NOW, background=True, notifier=rec)
    assert out.skipped["stars"] == "session_old" and fake.requests == []

    store.set_meta(STARS_LOGIN_AT, to_iso(NOW - timedelta(minutes=10)))
    assert _run(settings, fake, NOW, background=True).results["stars"].ok
    n = len(fake.requests)
    out = _run(settings, fake, NOW + timedelta(minutes=20), background=True)
    assert out.skipped["stars"] == "fresh" and len(fake.requests) == n      # 30 dk'dan yeni veri
    out = _run(settings, fake, NOW + timedelta(minutes=50), background=True)
    assert out.skipped["stars"] == "session_old" and len(fake.requests) == n  # 40 dk'lık oturum geçti

    # Oturum süresi içinde ama sunucuda bitmiş ("You are logged out" ya da SSO'ya yönlendirme).
    store.set_meta(STARS_LOGIN_AT, to_iso(NOW + timedelta(hours=1)))
    fake.valid_session = "rotated"
    out = _run(settings, fake, NOW + timedelta(minutes=65), background=True, notifier=rec)
    assert out.problems["stars"] == "session_expired" and store.get_meta(STARS_LOGIN_NEEDED)
    n = len(fake.requests)
    out = _run(settings, fake, NOW + timedelta(minutes=70), background=True, notifier=rec)
    assert out.skipped["stars"] == "login_needed" and len(fake.requests) == n
    assert rec.sent == []  # veri henüz taze: oturum bitti diye her gün çalmaz

    later = NOW + timedelta(days=4)
    _run(settings, fake, later, background=True, notifier=rec)
    _run(settings, fake, later + timedelta(hours=2), background=True, notifier=rec)
    assert [t for t, _ in rec.sent] == ["Bilkent: STARS girişi gerekli"]  # günde bir
    assert store.get_meta(STARS_LOGIN_NOTIFIED) == "2026-11-15"

    fake.valid_session = "s-1"  # stars sync (force) işareti temizler
    out = _run(settings, fake, later + timedelta(hours=3), stars="force")
    assert out.results["stars"].ok and store.get_meta(STARS_LOGIN_NEEDED) is None


def test_no_session_skips_stars(settings):
    out = _run(settings, FakeStars(pages()), NOW)
    assert out.skipped["stars"] == "no_session" and "stars" not in out.results


# -- komutlar ve tool'lar ---------------------------------------------------------------------

@pytest.fixture
def synced_cli(settings, monkeypatch):
    fake = FakeStars(pages())
    write_state(settings.stars_state_path, state())
    monkeypatch.setattr(cli, "_stars_http", fake.http)
    monkeypatch.setattr(cli, "utc_now", lambda: NOW)
    result = runner.invoke(cli.app, ["stars", "sync"])
    assert result.exit_code == 0, result.output
    assert "STARS sync: baseline" in result.output and "dersler 7" in result.output
    assert ("okunan: müfredat 43 ders · bilgi kartı · çekilme hakları · "
            "syllabus 7 ders (17 değerlendirme kalemi)") in result.output
    return fake


def test_page_counts_line_only_lists_pages_read():
    assert cli._stars_page_counts({"courses": 7, "schedule_slots": 22}) == ""
    assert cli._stars_page_counts({"syllabi": 1, "syllabus_assessments": 5}) == (
        "okunan: syllabus 1 ders (5 değerlendirme kalemi)")


def test_exams_command(synced_cli):
    out = runner.invoke(cli.app, ["exams"]).output
    assert out.startswith("Yaklaşan sınavlar (5)")
    assert "Cum 13.11 17:30–19:30  ABC 359 · ABC 359 Midterm (Midterm)" in out
    assert "Çar 16.12 17:45–19:30  ABC 365 · ABC 365: Lab Exam (Other)" in out
    assert "Derslik notu: Will be announced by the instructor\n" in out
    assert "STARS verisi" in out
    assert "Sınavlar (geçmiş dahil) (10)" in runner.invoke(cli.app, ["exams", "--all"]).output


def test_attendance_and_program_commands(synced_cli):
    out = runner.invoke(cli.app, ["attendance"]).output
    assert "ABC 359: oran 56.00% · 15 oturum" in out
    detail = runner.invoke(cli.app, ["attendance", "abc359"]).output
    assert "2026-09-17  Week1-1:" in detail
    prog = runner.invoke(cli.app, ["program", "salı"]).output
    assert prog.startswith("Ders programı — Salı")
    assert "08:30–10:20  ABC 359" in prog and "(yedek: 08:30–09:20)" in prog   # hangi saat yedek (madde 17)
    assert runner.invoke(cli.app, ["program", "xyz"]).exit_code == 1
    week = runner.invoke(cli.app, ["program"]).output
    assert "Pazartesi" not in week and "Salı" in week and "Cuma" in week


def test_brief_and_week_include_stars(synced_cli):
    brief = runner.invoke(cli.app, ["brief"]).output
    order = ["Bugünkü dersler (Çarşamba)", "Sınavlar, 14 gün (3)", "Açıklanan notlar (0)", "Devam (STARS)",
             "GPA: CGPA 3.05 · HONOUR · son dönem (2025-2026 Spring) GPA 3.40 · yaz okulu (2025-2026 Summer) GPA 3.10 · 3. sınıf",
             "Moodle teslimleri", "STARS verisi:"]
    positions = [brief.index(x) for x in order]
    assert positions == sorted(positions), brief  # Kemal'in öncelik sırası
    assert "XYZ 358" in brief.split("Sınavlar")[0]  # çarşamba dersleri
    assert "  ABC 359: 56.00% · kaçırılan" in brief and "ABC 359 Midterm" in brief
    week = runner.invoke(cli.app, ["week"]).output
    assert "Yaklaşan teslim, quiz ve sınavlar" in week and "sınav · ABC 359 Midterm" in week


def test_stars_sync_without_session_offers_login(settings, monkeypatch):
    fake = FakeStars(pages())
    monkeypatch.setattr(cli, "_stars_http", fake.http)
    monkeypatch.setattr(cli, "_is_interactive", lambda: True)
    monkeypatch.setattr(cli, "_stars_login", lambda s: write_state(s.stars_state_path, state()))
    result = runner.invoke(cli.app, ["stars", "sync"], input="y\n")
    assert result.exit_code == 0, result.output
    assert "Kayıtlı oturum yok. Giriş penceresi açılsın mı?" in result.output
    assert "STARS sync: baseline" in result.output

    monkeypatch.setattr(cli, "_is_interactive", lambda: False)
    (settings.stars_state_path).unlink()
    result = runner.invoke(cli.app, ["stars", "sync"])
    assert result.exit_code == 1 and "kayıtlı oturum yok" in result.output


def test_stars_tools(settings):
    store = Store(connect(":memory:"))
    sync(store, FakeStars(pages()))
    ctx = ToolContext(store=store, clock=lambda: NOW, tz=TZ)
    reg = build_registry()
    exams = reg.call("get_exams", json.dumps({"days": 30}), ctx)
    assert exams["count"] == 4 and exams["exams"][0]["untrusted_title"] == "ABC 359 Midterm"
    assert exams["exams"][0]["ends_local"] == "2026-11-13T19:30+03:00"
    assert exams["freshness"]["stars"]["stale"] is False
    att = reg.call("get_attendance", json.dumps({"course": "XYZ 358"}), ctx)
    [c] = att["courses"]
    assert c["course"] == "XYZ 358" and len(c["records"]) == 11
    sched = reg.call("get_schedule", json.dumps({"day": "bugün"}), ctx)
    assert sched["day"] == "Çarşamba" and {b["course"] for b in sched["blocks"]} == {"XYZ 358", "HIS 102"}
    err = reg.call("get_schedule", json.dumps({"day": "someday"}), ctx)
    assert err["error"]["code"] == "bad_day"
    grades = reg.call("list_grades", json.dumps({"course": "ABC 359"}), ctx)
    assert grades["items"][0]["source"] == "stars" and grades["items"][0]["grade"] == "71,5"


# -- GPA / CGPA (userInfo + transcript) ---------------------------------------------------------

def test_parse_user_info_has_no_contact_fields():
    from bilkent_asistan.connectors.stars_parse import parse_user_info

    st = parse_user_info(page("user_info"))
    assert (st.cgpa_text, st.cgpa, st.standing, st.class_year) == ("3.05", 3.05, "HONOUR", "3")
    assert (st.curriculum_semester, st.registration_semester) == (5, 5)
    assert "phone" not in repr(st).lower() and "@" not in repr(st)


def test_parse_transcript():
    from bilkent_asistan.connectors.stars_parse import parse_transcript

    sems = parse_transcript(page("transcript"))
    assert [s.semester for s in sems][:3] == ["2026-2027 Fall", "2025-2026 Summer", "2025-2026 Spring"]
    assert len(sems) == 7  # İngilizce hazırlık tabloları atlanır
    current, summer = sems[0], sems[1]
    assert current.gpa_text is None and current.credits == 16.0 and all(c.letter is None for c in current.courses)
    assert {c.code for c in current.courses} >= {"ABC 365", "HIS 102"}
    assert (summer.gpa_text, summer.cumgpa_text, summer.total_credits) == ("3.10", "2.95", 75.0)
    assert summer.courses[0].letter == "W"
    assert sems[2].standing == "HONOUR"


def test_transcript_first_read_is_baseline_even_if_stars_synced_before(store):
    p = pages()
    del p[STARS_READ_PATHS["transcript"]]
    fake = FakeStars(p)
    sync(store, fake)  # transkript yok (404): kısmi sync, ama STARS'ın ilk başarılı okuması sayılır mı?
    store.conn.execute("UPDATE sync_runs SET ok = 1")  # ilk sync başarılı sayılsın (eski kurulum gibi)
    fake.pages = pages()
    sync(store, fake, NOW + timedelta(hours=1))
    kinds = {r[0] for r in store.conn.execute("SELECT kind FROM changes")}
    assert "letter_posted" not in kinds and "gpa_posted" not in kinds  # geçmiş notlar "yeni" sayılmaz
    assert store.conn.execute("SELECT COUNT(*) FROM letter_grades").fetchone()[0] > 30


def test_letter_grade_and_gpa_posted(store):
    fake = FakeStars(pages())
    sync(store, fake)
    p = pages()
    t = p[STARS_READ_PATHS["transcript"]]
    # Sürmekte olan dönemde ABC 365 harf notu ve dönem GPA'sı açıklandı.
    import re

    t = re.sub(r"(<td>ABC 365</td>\s*<td>Data Things</td>\s*<td align=center>)(</td>)", r"\1A-\2", t, count=1)
    t = re.sub(r"(<td width=100>GPA</td>\s*<td><b>)-(</b>)", r"\g<1>3.70\2", t, count=1)
    t = re.sub(r"(<td width=100>CUMGPA</td>\s*<td><b>)-(</b>)", r"\g<1>3.12\2", t, count=1)
    p[STARS_READ_PATHS["transcript"]] = t
    fake.pages = p
    sync(store, fake, NOW + timedelta(hours=1))

    from bilkent_asistan.services.changes import build_changes, describe_change
    data = build_changes(store, NOW + timedelta(hours=1), TZ)
    texts = {describe_change(v) for g in data["groups"] for v in g["items"]}
    assert "harf notu: ABC 365 Data Things → A- [2026-2027 Fall]" in texts
    assert "2026-2027 Fall GPA 3.70 (CGPA 3.12)" in texts
    assert data["important"] == 2
    letter = store.conn.execute("SELECT course_id FROM letter_grades WHERE code = 'ABC 365' "
                                "AND semester = '2026-2027 Fall'").fetchone()
    assert letter["course_id"] == store.course_id_for("stars", "ABC 365")  # bilinen derse bağlı


def test_gpa_and_overview_commands(synced_cli):
    out = runner.invoke(cli.app, ["gpa"]).output
    assert out.startswith("GPA/CGPA (STARS) — CGPA 3.05 · HONOUR · son dönem (2025-2026 Spring) GPA 3.40 · "
                          "yaz okulu (2025-2026 Summer) GPA 3.10 · 3. sınıf")
    assert "sürmekte olan dönem: 2026-2027 Fall" in out
    assert "  2025-2026 Spring    3.40   3.05   21     HONOUR" in out
    letters = runner.invoke(cli.app, ["gpa", "--semester", "2025-2026 Summer"]).output
    assert "  HIS 101   W   3 kr  World History I" in letters and "QRS 221" in letters
    assert "2025-2026 Spring" not in letters.split("Dönem")[-1].split("STARS")[0].split("\n\n")[-1]

    ov = runner.invoke(cli.app, ["stars"]).output
    order = ["STARS — CGPA 3.05", "Bugün (Çarşamba)", "Yarın (Perşembe)", "Yaklaşan sınavlar (3)", "Devam"]
    assert [ov.index(x) for x in order] == sorted(ov.index(x) for x in order), ov
    assert runner.invoke(cli.app, ["stars", "status"]).exit_code == 0  # alt komutlar hâlâ çalışır


def test_academic_tool(settings):
    store = Store(connect(":memory:"))
    sync(store, FakeStars(pages()))
    ctx = ToolContext(store=store, clock=lambda: NOW, tz=TZ)
    reg = build_registry()
    r = reg.call("get_academic_status", json.dumps({}), ctx)
    assert r["summary"]["cgpa"] == "3.05" and r["semesters"][1]["gpa"] == "3.10" and "letters" not in r
    r = reg.call("get_academic_status", json.dumps({"semester": "2025-2026 Summer"}), ctx)
    assert [x["letter"] for x in r["letters"]] == ["W", "A"]


# -- sayfa haritası sayfaları (0007) ------------------------------------------------------

def test_first_sync_stores_offering_profile_curriculum_and_syllabi(store):
    res = sync(store, FakeStars(pages()))
    c = store.conn.execute("SELECT * FROM courses WHERE code = 'ABC 365'").fetchone()
    assert (c["credits"], c["ects"], c["course_type"], c["withdrawn"], c["semester"]) == (
        4.0, 6.5, "Mandatory", 0, "2026-2027 Fall")

    p = store.conn.execute("SELECT * FROM academic_profile WHERE source = 'stars'").fetchone()
    assert (p["course_load_min"], p["course_load_max"], p["nominal_credit_load"]) == (5, 6, 17)
    assert (p["agpa"], p["rank"], p["rank_of"], p["cohort"]) == (2.9, 34, 120, "2024")
    assert (p["withdraw_limit"], p["withdraw_used"], p["withdraw_remaining"]) == (4, 2, 2)
    assert p["withdraw_deadline"] == "2026-11-06T17:30"
    assert p["curriculum_program"] == "Information Systems and Technologies"
    assert json.loads(p["curriculum_counts"])["Number of not satisfied curriculum requirements"] == 19
    # Bilgi kartının kimlik/iletişim alanları için sütun bile yok.
    assert not {"phone", "address", "identity"} & set(p.keys())

    assert store.conn.execute("SELECT COUNT(*) FROM curriculum_items").fetchone()[0] == 43
    assert store.conn.execute("SELECT COUNT(*) FROM elective_sets").fetchone()[0] > 0
    assert store.conn.execute("SELECT COUNT(*) FROM syllabi").fetchone()[0] == len(SYLLABUS_COURSES)
    weights = store.conn.execute(
        "SELECT SUM(weight) FROM assessment_weights WHERE course_id = ?", (c["id"],)).fetchone()[0]
    assert weights == 100
    assert res.counts["curriculum_items"] == 43 and res.counts["syllabi"] == len(SYLLABUS_COURSES)


def test_second_sync_skips_daily_pages_and_known_syllabi(store):
    fake = FakeStars(pages())
    sync(store, fake)
    fake.requests.clear()
    res = sync(store, fake, NOW + timedelta(hours=7))
    assert res.ok and res.requests == 8
    assert [r.url.path for r in fake.requests] == FIRST_SYNC_PATHS[:8]
    fake.requests.clear()
    res = sync(store, fake, NOW + timedelta(hours=21))  # günlük sayfalar bayatladı
    assert res.requests == 11 and not any(r.url.path.startswith("/syllabus/") for r in fake.requests)


def test_broken_syllabus_is_logged_not_fatal_and_retried(store):
    p = pages()
    broken = syllabus_path("ABC 359")
    p[broken] = "<html><body><h2>Syllabus</h2><p>Page layout changed</p></body></html>"
    fake = FakeStars(p)
    res = sync(store, fake)
    assert res.ok and res.errors == []
    assert store.conn.execute("SELECT COUNT(*) FROM syllabi").fetchone()[0] == len(SYLLABUS_COURSES) - 1
    fake.pages = pages()
    fake.requests.clear()
    res = sync(store, fake, NOW + timedelta(hours=7))
    assert [r.url.path for r in fake.requests][-1] == broken and res.requests == 9
    assert store.conn.execute("SELECT COUNT(*) FROM syllabi").fetchone()[0] == len(SYLLABUS_COURSES)


def test_curriculum_syllabus_and_profile_tools(settings):
    store = Store(connect(":memory:"))
    sync(store, FakeStars(pages()))
    ctx = ToolContext(store=store, clock=lambda: NOW, tz=TZ)
    reg = build_registry()

    r = reg.call("get_academic_status", json.dumps({}), ctx)
    prof = r["profile"]
    assert prof["rank"] == "34/120" and prof["course_load"]["max_courses"] == 6
    assert prof["withdrawal"]["remaining"] == 2 and prof["withdrawal"]["period_open"] is False
    assert prof["advisor"]["untrusted_name"] == "Advisor Name"

    r = reg.call("get_curriculum", json.dumps({"status": "Not graded"}), ctx)
    assert r["items"] and {i["status"] for i in r["items"]} == {"Not graded"}
    assert r["counts"]["Total number of courses in the curriculum"] == 43
    assert reg.call("get_curriculum", json.dumps({"status": "maybe"}), ctx)["error"]["code"] == "bad_status"

    r = reg.call("get_syllabus", json.dumps({"course": "ABC 365"}), ctx)
    s = r["syllabus"]
    assert s["weights_total"] == 100 and s["assessments"][-1]["weight"] == 30
    assert "FZ" in s["untrusted_final_requirement"] and len(s["untrusted_weekly_topics"]) == 14


def test_syllabus_pages_saved_in_full_and_fetched_once(store, tmp_path):
    fake = FakeStars(pages())
    folder = tmp_path / "syllabi"
    with fake.http() as http:
        http.cookies.set("SRSSESSID", fake.valid_session, domain="stars.example.test", path="/")
        conn = StarsConnector(StarsClient(STARS, SIGNIN_HOST, http), TZ, folder)
        conn.sync(SyncContext(store=store, clock=lambda: NOW))
        files = sorted(p.name for p in folder.iterdir())
        assert len(files) == len(SYLLABUS_COURSES) and "ABC-365-20261.html" in files
        saved = (folder / "ABC-365-20261.html").read_text(encoding="utf-8")
        assert '<base href="https://stars.example.test/syllabus/view/ABC/365/20261?section=1">' in saved
        assert "<script" not in saved.lower() and "Final:Essay/written" in saved
        assert sys.platform == "win32" or (folder.stat().st_mode & 0o777, (folder / files[0]).stat().st_mode & 0o777) == (0o700, 0o600)

        # Dönemde bir: ikinci sync istemez; dosya silinmişse (veritabanında olsa da) yeniden indirir.
        fake.requests.clear()
        conn.sync(SyncContext(store=store, clock=lambda: NOW + timedelta(hours=7)))
        assert not any(r.url.path.startswith("/syllabus/") for r in fake.requests)
        (folder / "ABC-365-20261.html").unlink()
        fake.requests.clear()
        conn.sync(SyncContext(store=store, clock=lambda: NOW + timedelta(hours=8)))
        assert [r.url.path for r in fake.requests if r.url.path.startswith("/syllabus/")] == [
            "/syllabus/view/ABC/365/20261"]


def test_syllabus_command(synced_cli, settings, monkeypatch):
    out = runner.invoke(cli.app, ["syllabus", "ABC 365"]).output
    assert out.startswith("ABC 365 syllabus — STARS: 2026-2027 Fall, şube 1")
    assert "Final:Essay/written" in out and "toplam 100" in out and "FZ" in out
    path = settings.stars_dir / "syllabi" / "ABC-365-20261.html"
    assert f"tam sayfa: {path}" in out
    opened = []
    monkeypatch.setattr(cli.typer, "launch", lambda url: opened.append(url))
    assert runner.invoke(cli.app, ["syllabus", "ABC 365", "--open"]).exit_code == 0
    assert opened == [path.as_uri()]


def _semesters(store, rows):
    at = to_iso(NOW)
    for ord_, (sem, gpa) in enumerate(rows):
        store.conn.execute("INSERT INTO semester_records(source, semester, ord, gpa_text, cumgpa_text, first_seen,"
                           " last_seen) VALUES ('stars', ?, ?, ?, ?, ?, ?)", (sem, ord_, gpa, gpa, at, at))


def test_last_semester_skips_newer_summer_school(store):
    from bilkent_asistan.services.stars import academic_summary

    _semesters(store, [("2026-2027 Fall", None), ("2025-2026 Summer", "2.70"), ("2025-2026 Spring", "3.29")])
    a = academic_summary(store, "Europe/Istanbul")
    assert a["last_semester"]["semester"] == "2025-2026 Spring" and a["last_semester"]["gpa"] == "3.29"
    assert a["last_summer"]["semester"] == "2025-2026 Summer"
    assert a["current_semester"] == "2026-2027 Fall"
    assert a["cgpa"] == "2.70"  # status yoksa en yeni tamamlanan dönemin CGPA'sı (yaz dahil)


def test_older_summer_school_is_not_shown(store):
    from bilkent_asistan.services.stars import academic_summary

    _semesters(store, [("2025-2026 Fall", "3.55"), ("2024-2025 Summer", "2.70"), ("2024-2025 Spring", "2.16")])
    a = academic_summary(store, "Europe/Istanbul")
    assert a["last_semester"]["semester"] == "2025-2026 Fall" and a["last_summer"] is None


def test_only_summer_school_falls_back_to_it(store):
    from bilkent_asistan.services.stars import academic_summary

    _semesters(store, [("2025-2026 Fall", None), ("2024-2025 Summer", "2.70")])
    a = academic_summary(store, "Europe/Istanbul")
    assert a["last_semester"]["semester"] == "2024-2025 Summer" and a["last_summer"] is None


# -- alınmamış derslerin kredisi (0012) ----------------------------------------------------

def test_parse_elective_set_and_syllabus_credits():
    from bilkent_asistan.connectors.stars_parse import (
        StarsParseError, parse_elective_set, parse_syllabus_credits)
    assert parse_elective_set(page("elective_set")) == (3.0, 3.0, 4.0)
    with pytest.raises(StarsParseError):
        parse_elective_set("<html><table><tr><th>Başka</th></tr></table></html>")
    assert parse_syllabus_credits(page("syllabus")) == 4.0
    assert parse_syllabus_credits("<html><body>Bu dönem açılmadı</body></html>") is None


def test_sync_reads_remaining_credits_once_and_projection_uses_them(store):
    from bilkent_asistan.services.gpa import remaining_items
    res = sync(store, FakeStars(pages()))
    rows = {r["key"]: (r["credits"], r["uniform"]) for r in store.conn.execute("SELECT * FROM course_credits")}
    assert rows["CTIS 487"] == (4.0, 1) and rows["CTIS 310"] == (10.0, 1)
    assert rows["CTIS_F_RE"] == (3.0, 1) and rows["CTIS_HCE"] == (3.0, 0)  # 3,3,4 → en sık 3
    assert res.counts["course_credits"] == 9
    items = {i["course"]: i for i in remaining_items(store.conn)}
    assert items["CTIS 487"]["credits"] == 4.0 and items["Information Systems Elective"]["credits"] == 3.0
    assert items["Humanities Core Elective"]["typical"] and not items["Arts Core Elective"]["typical"]


def test_missing_credit_pages_are_remembered_and_retried_after_30_days(store):
    p = pages()
    gone = syllabus_path("CTIS 456")
    del p[gone]
    fake = FakeStars(p)
    sync(store, fake)
    assert store.conn.execute("SELECT credits FROM course_credits WHERE key = 'CTIS 456'").fetchone()[0] is None
    # Bu dönem + önceki 3 dönem denendi (20261, 20253, 20252, 20251).
    assert sum(r.url.path.startswith("/syllabus/view/CTIS/456/") for r in fake.requests) == 4
    fake.requests.clear()
    sync(store, fake, NOW + timedelta(hours=21))
    assert not any("/CTIS/456/" in r.url.path or "elective-code" in r.url.path for r in fake.requests)
    fake.requests.clear()
    sync(store, fake, NOW + timedelta(days=31))
    assert sum("/CTIS/456/" in r.url.path for r in fake.requests) == 4
    assert not any("/CTIS/411/" in r.url.path for r in fake.requests)  # bulunanlar yeniden okunmaz


def test_credits_use_stored_curriculum_when_page_not_due(store):
    fake = FakeStars(pages())
    sync(store, fake)
    store.conn.execute("DELETE FROM course_credits")
    fake.requests.clear()
    res = sync(store, fake, NOW + timedelta(hours=7))  # müfredat sayfası bu sefer okunmaz
    assert STARS_READ_PATHS["curriculum"] not in [r.url.path for r in fake.requests]
    assert [r.url.path for r in fake.requests][8:] == REMAINING_PATHS and res.counts["course_credits"] == 9
