"""`bilkent mcp install` / `uninstall` ve `bilkent init` (gerçek Claude ayarına dokunmadan)."""

import json
from pathlib import Path

import pytest
from typer.testing import CliRunner

from bilkent_asistan.interfaces import cli
from bilkent_asistan.secrets import MOODLE_TOKEN, MemorySecretStore
from bilkent_asistan.services import mcp_clients

runner = CliRunner()


@pytest.fixture
def desktop_config(tmp_path, monkeypatch):
    path = tmp_path / "Claude" / "claude_desktop_config.json"
    monkeypatch.setattr(mcp_clients, "claude_desktop_config_path", lambda platform=None: path)
    monkeypatch.setattr(mcp_clients, "bilkent_executable", lambda: "/opt/venv/bin/bilkent")
    return path


def test_config_paths(monkeypatch):
    monkeypatch.setenv("APPDATA", r"C:\Users\o\AppData\Roaming")
    assert str(mcp_clients.claude_desktop_config_path("darwin")).endswith(
        "Library/Application Support/Claude/claude_desktop_config.json")
    assert mcp_clients.claude_desktop_config_path("win32").parts[-2:] == ("Claude", "claude_desktop_config.json")
    monkeypatch.setenv("XDG_CONFIG_HOME", "/x/cfg")
    assert mcp_clients.claude_desktop_config_path("linux") == Path("/x/cfg/Claude/claude_desktop_config.json")


def test_uvx_entry_for_ephemeral_env():
    exe = "/Users/o/.cache/uv/archive-v0/AbC/bin/bilkent"
    entry = mcp_clients.server_entry(exe, uvx="/opt/homebrew/bin/uvx")
    assert entry.args == ["bilkent-asistan", "mcp"] and entry.command.endswith("uvx")
    assert mcp_clients.server_entry("/opt/venv/bin/bilkent").as_json() == {
        "command": "/opt/venv/bin/bilkent", "args": ["mcp"]}


def test_install_keeps_other_servers_and_backs_up(desktop_config):
    desktop_config.parent.mkdir(parents=True)
    original = {"mcpServers": {"other": {"command": "x", "args": []}}, "theme": "dark"}
    desktop_config.write_text(json.dumps(original))
    result = runner.invoke(cli.app, ["mcp", "install"], input="y\n")
    assert result.exit_code == 0, result.output
    data = json.loads(desktop_config.read_text())
    assert data["theme"] == "dark" and data["mcpServers"]["other"] == {"command": "x", "args": []}
    assert data["mcpServers"]["bilkent-asistan"] == {"command": "/opt/venv/bin/bilkent", "args": ["mcp"]}
    assert json.loads(desktop_config.with_name("claude_desktop_config.json.bak").read_text()) == original

    again = runner.invoke(cli.app, ["mcp", "install"])
    assert "zaten kayıtlı" in again.output

    removed = runner.invoke(cli.app, ["mcp", "uninstall"])
    assert "silindi" in removed.output
    assert json.loads(desktop_config.read_text())["mcpServers"] == {"other": {"command": "x", "args": []}}


def test_install_declined_writes_nothing(desktop_config):
    result = runner.invoke(cli.app, ["mcp", "install"], input="n\n")
    assert result.exit_code == 0 and "Değişiklik yapılmadı" in result.output
    assert not desktop_config.exists()


def test_install_refuses_broken_json(desktop_config):
    desktop_config.parent.mkdir(parents=True)
    desktop_config.write_text("{bozuk")
    result = runner.invoke(cli.app, ["mcp", "install", "-y"])
    assert result.exit_code == 1 and "dokunulmadı" in result.output
    assert desktop_config.read_text() == "{bozuk"


def test_install_warns_about_existing_registration(desktop_config):
    desktop_config.parent.mkdir(parents=True)
    desktop_config.write_text(json.dumps({"mcpServers": {"bilkent": {"command": "/a/.venv/bin/bilkent",
                                                                     "args": ["mcp"]}}}))
    result = runner.invoke(cli.app, ["mcp", "install", "-y"])
    assert "'bilkent' adıyla kayıtlı" in result.output


def test_claude_code_without_cli(desktop_config, monkeypatch):
    monkeypatch.setattr(cli.shutil, "which", lambda name: None)
    result = runner.invoke(cli.app, ["mcp", "install", "--client", "claude-code"])
    assert result.exit_code == 0
    assert "claude mcp add --scope user bilkent-asistan -- /opt/venv/bin/bilkent mcp" in result.output


def test_init_runs_steps_in_order(isolated_home, desktop_config, monkeypatch):
    secrets = MemorySecretStore()
    secrets.set(MOODLE_TOKEN, "t")
    monkeypatch.setattr(cli, "_secret_store", lambda: secrets)
    steps = []
    monkeypatch.setattr(cli, "_run_step", lambda args: steps.append(args) or True)
    monkeypatch.setattr(cli, "schedule_backend", lambda: object())
    monkeypatch.setattr(cli.shutil, "which", lambda name: None)
    # mail: hayır, STARS: hayır, Claude Desktop: evet, arka plan: evet
    result = runner.invoke(cli.app, ["init"], input="n\nn\ny\ny\n")
    assert result.exit_code == 0, result.output
    assert "zaten kayıtlı" in result.output
    assert steps == [["sync"], ["mcp", "install", "--client", "claude-desktop"], ["schedule", "install"]]


def test_run_step_invokes_real_command(isolated_home, desktop_config):
    assert cli._run_step(["mcp", "install", "-y"]) is True
    assert cli._run_step(["mcp", "install", "--client", "nope"]) is False
    assert json.loads(desktop_config.read_text())["mcpServers"]["bilkent-asistan"]["args"] == ["mcp"]
