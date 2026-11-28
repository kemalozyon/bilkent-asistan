"""Madde 11e: sync(source=all)'da STARS adımı arkadan geliyorsa 'stars sync çalıştır' ipucu basılmaz;
list_features'taki STARS giriş metni gerçek ayardan (auto_login) üretilir."""

from typer.testing import CliRunner

from bilkent_asistan.interfaces import cli
from bilkent_asistan.interfaces.mcp_server import SYNC_ARGS
from bilkent_asistan.services.features import build_features
from bilkent_asistan.services.sync import SyncOutcome

runner = CliRunner()


def _fake_sync(monkeypatch):
    from bilkent_asistan.connectors.base import SyncResult

    def run_sync(settings, **kw):
        out = SyncOutcome()
        out.results["moodle"] = SyncResult(source="moodle", ok=True, baseline=False, requests=1, counts={},
                                           errors=[])
        out.skipped["stars"] = "session_old"
        return out

    monkeypatch.setattr(cli, "run_sync", run_sync)


def test_hint_hidden_when_stars_step_follows(isolated_home, monkeypatch):
    _fake_sync(monkeypatch)
    plain = runner.invoke(cli.app, ["sync"])
    assert "bilkent stars sync" in plain.output
    follows = runner.invoke(cli.app, ["sync", "--stars-next"])
    assert "bilkent stars sync" not in follows.output and "STARS" not in follows.output


def test_mcp_all_passes_flag():
    assert SYNC_ARGS["all"][0] == ["sync", "--stars-next"] and SYNC_ARGS["all"][1] == ["stars", "sync"]
    assert SYNC_ARGS["moodle"] == [["sync"]]   # tek başına moodle sync'te ipucu kalır


def test_features_login_text_follows_setting():
    auto = " ".join(build_features([], stars_auto_login=True)["limits"])
    manual = " ".join(build_features([], stars_auto_login=False)["limits"])
    assert "otomatik girişi açık" in auto and "kendisi giriş yapmaz" not in auto
    assert "kendisi giriş yapmaz" in manual
