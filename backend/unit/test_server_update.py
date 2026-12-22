"""scripts/server-update.sh, which keeps the server on the newest tested version. Git is real here, with
a folder standing in for GitHub; docker, curl, flock and systemctl are stood in for."""
import json
import os
import re
import shutil
import subprocess
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "server-update.sh"
FAKE = """#!/usr/bin/env bash
echo "{name} $*" >> "{log}"
"""


def git(where, *args):
    return subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", *args], cwd=where, check=True, capture_output=True, text=True).stdout.strip()


class Server:
    def __init__(self, tmp):
        self.github, self.site, self.tools, self.log = tmp / "github", tmp / "site", tmp / "tools", tmp / "log"
        (self.github / "scripts").mkdir(parents=True)
        self.tools.mkdir()
        shutil.copy(SCRIPT, self.github / "scripts")
        git(self.github, "init", "-q", "-b", "main")
        self.first = self.push("one")
        git(tmp, "clone", "-q", str(self.github), str(self.site))
        self.tests("success")
        self.tool("docker", '[ "$2" != build ] || [ ! -e "$(dirname "$0")/broken" ]')
        self.tool("flock", '[ ! -e "$(dirname "$0")/busy" ]')
        self.tool("curl", 'cat "$(dirname "$0")/answer"')

    def tool(self, name, then=""):
        (self.tools / name).write_text(FAKE.format(name=name, log=self.log) + then + "\n")
        (self.tools / name).chmod(0o755)

    def tests(self, conclusion):
        runs = [{"name": "Unit tests", "status": "completed" if conclusion else "in_progress", "conclusion": conclusion}]
        (self.tools / "answer").write_text(json.dumps({"total_count": 1, "check_runs": runs}, indent=2))

    def push(self, text):
        (self.github / "page").write_text(text)
        git(self.github, "add", "-A")
        git(self.github, "commit", "-qm", text)
        return git(self.github, "rev-parse", "HEAD")

    def look(self, *args, **env):
        self.log.write_text("")
        run = subprocess.run(["bash", str(self.site / "scripts/server-update.sh"), *args], capture_output=True, text=True,
                             env={**os.environ, "PATH": f"{self.tools}:{os.environ['PATH']}", **env})
        self.did = self.log.read_text().splitlines()
        return run

    @property
    def live(self):
        f = self.site / ".deployed/commit"
        return f.read_text().strip() if f.exists() else None


@pytest.fixture
def vps(tmp_path):
    return Server(tmp_path)


def test_a_tested_version_goes_live_once(vps):
    new = vps.push("two")
    run = vps.look()
    assert run.returncode == 0, run.stderr
    assert vps.live == new and (vps.site / "page").read_text() == "two"
    assert vps.did.index("docker compose build") < vps.did.index("docker compose up -d")
    assert f"/commits/{new}/check-runs" in "".join(vps.did)
    # Nothing new: it neither builds nor uses up GitHub's hourly allowance
    assert vps.look().returncode == 0
    assert vps.did == ["flock -n 9"]


@pytest.mark.parametrize("conclusion", [None, "failure", "cancelled"])
def test_nothing_goes_live_unless_its_tests_passed(vps, conclusion):
    vps.push("two")
    vps.tests(conclusion)
    assert vps.look().returncode == 0
    assert vps.live is None and not any("compose" in d for d in vps.did) and (vps.site / "page").read_text() == "one"
    vps.tests("success")
    vps.look()
    assert vps.live


def test_it_waits_for_a_deploy_under_way_and_can_be_turned_off(vps):
    vps.push("two")
    (vps.tools / "busy").touch()
    assert vps.look().returncode == 0 and vps.did == ["flock -n 9"]
    (vps.tools / "busy").unlink()
    (vps.site / ".deployed/off").touch()
    assert vps.look().returncode == 0 and vps.did == [] and vps.live is None


def test_a_version_that_cannot_be_built_is_left_after_three_tries(vps):
    vps.push("two")
    (vps.tools / "broken").touch()
    for _ in range(3):
        assert vps.look().returncode == 1
        assert "docker compose build" in vps.did and "docker compose up -d" not in vps.did
    assert vps.look().returncode == 0 and not any("compose" in d for d in vps.did) and vps.live is None
    (vps.tools / "broken").unlink()
    fixed = vps.push("three")
    assert vps.look().returncode == 0 and vps.live == fixed and not (vps.site / ".deployed/failed").exists()


def test_files_edited_on_the_server_are_not_overwritten(vps):
    vps.push("two")
    (vps.site / "page").write_text("edited here")
    assert vps.look().returncode == 1
    assert (vps.site / "page").read_text() == "edited here" and not any("compose" in d for d in vps.did)


def test_commits_made_on_the_server_stop_it_instead_of_looping(vps):
    (vps.site / "page").write_text("made here")
    git(vps.site, "commit", "-qam", "here")
    for _ in range(3):
        assert vps.look().returncode == 1 and not any("compose" in d for d in vps.did)
    assert vps.look().returncode == 0 and vps.did == ["flock -n 9"]


def test_github_not_answering_changes_nothing(vps):
    vps.push("two")
    vps.tool("curl", "exit 22")
    assert vps.look().returncode == 1 and vps.live is None
    shutil.rmtree(vps.github)
    assert vps.look().returncode != 0 and vps.live is None


def test_it_is_set_to_look_every_two_minutes(vps, tmp_path):
    units = tmp_path / "units"
    units.mkdir()
    vps.tool("systemctl")
    vps.tool("id", "echo 0")
    assert vps.look("install", UNIT_DIR=str(units)).returncode == 0
    assert vps.did[-2:] == ["systemctl daemon-reload", "systemctl enable --now ancient-origin-update.timer"]
    assert f"{vps.site.resolve()}/scripts/server-update.sh" in (units / "ancient-origin-update.service").read_text()
    assert "OnCalendar=*:0/2" in (units / "ancient-origin-update.timer").read_text()
    vps.tool("id", "echo 1000")
    assert vps.look("install", UNIT_DIR=str(units)).returncode == 1 and not any("systemctl" in d for d in vps.did)


def test_it_asks_about_the_job_that_runs_the_tests():
    from urllib.parse import unquote
    name = yaml.safe_load((ROOT / ".github/workflows/deploy.yml").read_text())["jobs"]["test"]["name"]
    assert unquote(re.search(r"CHECK='(.+?)'", SCRIPT.read_text())[1]) == name
    assert "./.deployed:/app/.deployed:ro" in yaml.safe_load((ROOT / "docker-compose.yaml").read_text())["services"]["backend"]["volumes"]
