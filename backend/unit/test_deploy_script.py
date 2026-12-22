"""scripts/deploy-vps.sh, run against a fake ssh: connection failures are retried, real
failures on the server are not."""
import os
import subprocess
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "deploy-vps.sh"

# A stand-in for ssh: logs each call and the script it was sent, then exits with the next code
# from its list (the last code repeats)
FAKE_SSH = """#!/usr/bin/env bash
dir="$(dirname "$0")"
echo "$@" >> "$dir/calls"
cat > "$dir/remote"
codes=($(cat "$dir/codes"))
n=$(wc -l < "$dir/calls")
i=$(( n <= ${#codes[@]} ? n - 1 : ${#codes[@]} - 1 ))
exit "${codes[$i]}"
"""


def deploy(tmp_path, codes, **env):
    bin_dir = tmp_path / "bin"
    bin_dir.mkdir()
    (bin_dir / "ssh").write_text(FAKE_SSH)
    (bin_dir / "ssh").chmod(0o755)
    (bin_dir / "codes").write_text(" ".join(map(str, codes)))
    run = subprocess.run(
        ["bash", str(SCRIPT)],
        env={**os.environ, "PATH": f"{bin_dir}:{os.environ['PATH']}", "VPS_HOST": "203.0.113.9", "VPS_USER": "root", "VPS_KEY_FILE": "/k", "DEPLOY_RETRY_DELAY": "0", **env},
        capture_output=True,
        text=True,
    )
    calls = (bin_dir / "calls").read_text().splitlines() if (bin_dir / "calls").exists() else []
    remote = (bin_dir / "remote").read_text() if (bin_dir / "remote").exists() else ""
    return run, calls, remote


def test_a_connection_timeout_is_tried_again_until_it_connects(tmp_path):
    run, calls, remote = deploy(tmp_path, [255, 255, 0])
    assert run.returncode == 0
    assert len(calls) == 3
    assert run.stdout.count("::warning::Could not connect") == 2
    # it reaches the right server with the deploy key, on port 22 unless told otherwise
    assert calls[0].startswith("-i /k -p 22 ") and calls[0].endswith("root@203.0.113.9 bash -s")
    assert "ConnectTimeout=20" in calls[0]
    # and runs the deploy there
    assert "cd /opt/ancient-origin" in remote
    assert "git pull --ff-only origin main" in remote
    assert "docker compose up -d --build" in remote


def test_a_failure_on_the_server_is_not_retried(tmp_path):
    run, calls, _ = deploy(tmp_path, [1])
    assert run.returncode == 1
    assert len(calls) == 1
    assert "::error::The deploy failed on the server (exit 1)" in run.stdout


def test_it_gives_up_after_the_last_try_and_says_where_to_look(tmp_path):
    run, calls, _ = deploy(tmp_path, [255], DEPLOY_TRIES="3", VPS_PORT="2222")
    assert run.returncode == 1
    assert len(calls) == 3
    assert " -p 2222 " in f" {calls[0]} "
    assert "after 3 tries" in run.stdout and "Hostinger firewall" in run.stdout


@pytest.mark.parametrize("missing", ["VPS_HOST", "VPS_USER", "VPS_KEY_FILE"])
def test_it_refuses_to_run_without_its_settings(tmp_path, missing):
    run, calls, _ = deploy(tmp_path, [0], **{missing: ""})
    assert run.returncode != 0
    assert calls == []
