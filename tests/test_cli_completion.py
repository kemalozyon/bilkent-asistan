"""Kabuk tamamlama (Tab): komut açıklamaları, ders/gün/dönem önerileri, Türkçe --help.

Tamamlama, kabuğun yaptığı gibi ortam değişkenleriyle tetiklenir:
`_BILKENT_COMPLETE=complete_zsh` ve `_TYPER_COMPLETE_ARGS="bilkent …"`.
"""

import sys
import socket

import pytest
from typer.testing import CliRunner

from bilkent_asistan.interfaces import cli
from bilkent_asistan.interfaces.completion import HELP_WIDTH, short_description
from bilkent_asistan.services.features import COMMANDS
from bilkent_asistan.store.db import connect
from bilkent_asistan.store.repo import Store
from bilkent_asistan.timeutil import to_iso

from .harness_world import SYNC_AT, no_sleep, sync  # noqa: F401 — no_sleep autouse
from .moodle_world import standard_world

runner = CliRunner()


def complete(line: str, shell: str = "zsh") -> str:
    result = runner.invoke(
        cli.app, [], prog_name="bilkent",
        env={"_BILKENT_COMPLETE": f"complete_{shell}", "_TYPER_COMPLETE_ARGS": line},
    )
    assert result.exit_code == 0, result.output
    return result.output


def entries(output: str) -> dict[str, str]:
    """zsh çıktısı → {değer: açıklama}. Biçim: _arguments '*: :(("v":"açıklama" ...))'."""
    assert output.startswith("_arguments '*: :(("), output
    body = output[len("_arguments '*: :(("):].rstrip().removesuffix("))'")
    out: dict[str, str] = {}
    for line in body.split("\n"):
        value, _, help_ = line.partition('":"')
        out[value.strip('"').replace("\\\\:", ":")] = help_.rstrip('"').replace("\\\\:", ":")
    return out


@pytest.fixture
def no_network(monkeypatch):
    def refuse(*args, **kwargs):
        raise AssertionError("tamamlama ağa çıkmamalı")

    monkeypatch.setattr(socket, "create_connection", refuse)
    monkeypatch.setattr(socket.socket, "connect", refuse)


@pytest.fixture
def store(isolated_home, no_network):
    s = Store(connect(isolated_home / "data.db"))
    sync(standard_world(), s, at=SYNC_AT)
    at = to_iso(SYNC_AT)
    for ord_, (sem, gpa) in enumerate([("2025-2026 Spring", "3.29"), ("2025-2026 Fall", "3.55"),
                                       ("2024-2025 Spring", None)]):
        s.conn.execute(
            "INSERT INTO semester_records(source, semester, ord, gpa_text, first_seen, last_seen)"
            " VALUES ('stars', ?, ?, ?, ?, ?)", (sem, ord_, gpa, at, at))
    course_id = s.conn.execute("SELECT id FROM courses WHERE code = 'CTIS 365'").fetchone()[0]
    for start in ("08:30", "09:30"):
        s.conn.execute(
            "INSERT INTO schedule(source, course_id, weekday, start, \"end\", spare) VALUES ('stars', ?, 0, ?, ?, 0)",
            (course_id, start, start))
    s.conn.execute("INSERT INTO schedule(source, course_id, weekday, start, \"end\", spare)"
                   " VALUES ('stars', ?, 1, '10:30', '11:20', 1)", (course_id,))
    return s


# -- komutlar ---------------------------------------------------------------------------------

def test_top_level_commands_carry_features_descriptions(isolated_home, no_network):
    got = entries(complete("bilkent "))
    assert set(got) == set(COMMANDS)
    for name, text in COMMANDS.items():
        assert got[name] == short_description(text).replace("'", "’"), name


def test_prefix_filters_commands(isolated_home):
    got = entries(complete("bilkent st"))
    assert set(got) == {"stars"}
    assert got["stars"].startswith("STARS: komutsuz özet")


def test_subcommands_have_docstring_descriptions(isolated_home):
    got = entries(complete("bilkent stars "))
    assert set(got) == {"login", "sync", "status", "logout", "auto-login", "install-browser"}
    assert got["logout"].startswith("Kayıtlı STARS oturum dosyasını siler")
    assert set(entries(complete("bilkent stars auto-login "))) >= {"enable", "disable"}
    assert set(entries(complete("bilkent model "))) >= {"use", "key", "forget", "status"}


def test_descriptions_are_single_line_and_capped(isolated_home):
    out = complete("bilkent ")
    lines = out.strip().split("\n")
    assert len(lines) == len(COMMANDS)  # Rich satır kırmadı
    assert all(len(h) <= HELP_WIDTH for h in entries(out).values())
    assert "''" not in out  # tek tırnak zsh'te kaybolmasın diye ’ olur
    assert "STARS’ı" in entries(complete("bilkent stars "))["sync"]


def test_option_names_with_help(isolated_home):
    got = entries(complete("bilkent gpa --"))
    assert got["--letters"] == "Dönem dönem harf notları da."
    assert got["--semester"].startswith("Tek dönemin harf notları")
    assert got["--help"] == "Bu yardımı gösterir."


# -- değerler (yalnızca lokal depo) -------------------------------------------------------------

def test_course_codes_from_local_store(store):
    got = entries(complete("bilkent exams --course "))
    assert {"CTIS365", "HCIV101"} <= set(got)
    assert all(" " not in v for v in got)
    for line in ("bilkent changes --course ", "bilkent attendance ", "bilkent course ", "bilkent syllabus ",
                 "bilkent people ", "bilkent search x -c "):
        assert "CTIS365" in entries(complete(line)), line


def test_course_completion_follows_typed_case(store):
    assert set(entries(complete("bilkent course ctis"))) == {"ctis365"}
    assert set(entries(complete("bilkent course CTIS"))) == {"CTIS365"}


def test_course_completion_without_store_falls_back_to_files(isolated_home, no_network):
    assert complete("bilkent exams --course ").strip() == "_files"
    assert not (isolated_home / "data.db").exists()  # tamamlama depo oluşturmaz


def test_semesters_newest_first_with_gpa(store):
    got = entries(complete("bilkent gpa --semester "))
    assert list(got) == ["2025-2026 Spring", "2025-2026 Fall", "2024-2025 Spring"]
    assert got["2025-2026 Spring"] == "dönem GPA 3.29"
    assert got["2024-2025 Spring"] == ""
    assert list(entries(complete("bilkent gpa --semester 2024"))) == ["2024-2025 Spring"]


def test_days_with_lesson_counts(store):
    got = entries(complete("bilkent program "))
    assert list(got)[:2] == ["bugün", "yarın"]
    assert got["pazartesi"] == "2 ders saati"
    assert got["salı"] == "ders yok"  # boş saat sayılmaz
    assert set(entries(complete("bilkent program pa"))) == {"pazartesi", "pazar"}


def test_roles_and_providers(isolated_home):
    assert set(entries(complete("bilkent people --role "))) == {"kadro", "öğrenci"}
    got = entries(complete("bilkent model use o"))
    assert set(got) == {"ollama", "openai", "openrouter"}
    assert got["ollama"] == "Ollama (bu bilgisayar)"


def test_bash_completion_still_works(store):
    out = runner.invoke(cli.app, [], prog_name="bilkent",
                        env={"_BILKENT_COMPLETE": "complete_bash", "COMP_WORDS": "bilkent exams --course CT",
                             "COMP_CWORD": "3"}).output
    assert "CTIS365" in out


# -- kurulum ve --help -----------------------------------------------------------------------------

def test_completion_script_for_zsh(isolated_home, monkeypatch):
    monkeypatch.setenv("_TYPER_COMPLETE_TEST_DISABLE_SHELL_DETECTION", "1")
    result = runner.invoke(cli.app, ["--show-completion", "zsh"], prog_name="bilkent")
    assert result.exit_code == 0, result.output
    assert result.output.startswith("#compdef bilkent")  # ilk satır olmalı, yoksa compinit görmez
    assert "_BILKENT_COMPLETE=complete_zsh" in result.output


@pytest.mark.skipif(sys.platform == "win32", reason="zsh kurulumu Windows'ta yok")
def test_install_completion_for_zsh(isolated_home, tmp_path, monkeypatch):
    monkeypatch.setenv("HOME", str(tmp_path))
    monkeypatch.setenv("_TYPER_COMPLETE_TEST_DISABLE_SHELL_DETECTION", "1")
    result = runner.invoke(cli.app, ["--install-completion", "zsh"], prog_name="bilkent")
    assert result.exit_code == 0, result.output
    assert (tmp_path / ".zfunc" / "_bilkent").read_text().startswith("#compdef bilkent")
    assert "fpath+=~/.zfunc" in (tmp_path / ".zshrc").read_text()


def test_root_help_is_turkish_and_lists_features_text(isolated_home, monkeypatch):
    monkeypatch.setenv("COLUMNS", "250")
    out = runner.invoke(cli.app, ["--help"], prog_name="bilkent").output
    assert "Tab tamamlamayı bu kabuğa kurar" in out
    assert "Bu yardımı gösterir." in out and "Show this message" not in out
    assert COMMANDS["week"] in out
    assert "bilkent --install-completion" in out


def test_subcommand_help_is_turkish(isolated_home, monkeypatch):
    monkeypatch.setenv("COLUMNS", "250")
    for args in (["gpa", "--help"], ["stars", "--help"], ["stars", "login", "--help"], ["model", "use", "--help"]):
        out = runner.invoke(cli.app, args, prog_name="bilkent").output
        assert "Bu yardımı gösterir." in out and "Show this message" not in out, args
