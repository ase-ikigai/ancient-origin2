"""scripts/deploy-vps.sh, run against a fake ssh: connection failures are retried, then handed to
another machine; real failures on the server are not. And the workflow that does the handing."""
import os
import re
import subprocess
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "deploy-vps.sh"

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
        env={**{k: v for k, v in os.environ.items() if k != "GITHUB_OUTPUT"}, "PATH": f"{bin_dir}:{os.environ['PATH']}", "VPS_HOST": "203.0.113.9", "VPS_USER": "root", "VPS_KEY_FILE": "/k", "DEPLOY_RETRY_DELAY": "0", **env},
        capture_output=True,
        text=True,
    )
    calls = (bin_dir / "calls").read_text().splitlines() if (bin_dir / "calls").exists() else []
    remote = (bin_dir / "remote").read_text() if (bin_dir / "remote").exists() else ""
    return run, calls, remote


def test_a_connection_timeout_is_tried_again_until_it_connects(tmp_path):
    out = tmp_path / "out"
    run, calls, remote = deploy(tmp_path, [255, 0], GITHUB_OUTPUT=str(out), LAST_MACHINE="false")
    assert run.returncode == 0
    assert len(calls) == 2
    assert out.read_text() == "reached=yes\n"
    # it reaches the right server with the deploy key, on port 22 unless told otherwise
    assert calls[0].startswith("-i /k -p 22 ") and calls[0].endswith("root@203.0.113.9 bash -s")
    assert "ConnectTimeout=20" in calls[0]
    # and runs the deploy there
    assert "cd /opt/ancient-origin" in remote
    assert "git pull --ff-only origin main" in remote
    # everything is built before anything is replaced
    assert remote.index("docker compose build") < remote.index("docker compose up -d")


def test_a_failure_on_the_server_is_not_retried(tmp_path):
    out = tmp_path / "out"
    run, calls, _ = deploy(tmp_path, [1], GITHUB_OUTPUT=str(out), LAST_MACHINE="false")
    assert run.returncode == 1
    assert out.read_text() == "reached=yes\n"  # nor handed to another machine
    assert len(calls) == 1
    assert "::error::The deploy failed on the server (exit 1)" in run.stdout


def test_a_machine_that_cannot_connect_hands_over_to_the_next(tmp_path):
    out = tmp_path / "out"
    run, calls, _ = deploy(tmp_path, [255], GITHUB_OUTPUT=str(out), LAST_MACHINE="false", VPS_PORT="2222")
    assert run.returncode == 0 and "::notice::" in run.stdout and "::error::" not in run.stdout
    assert len(calls) == 2 and " -p 2222 " in f" {calls[0]} "
    assert out.read_text() == "reached=no\n"


@pytest.mark.parametrize("on_github", [True, False])
def test_the_last_machine_fails_and_says_where_to_look(tmp_path, on_github):
    out = tmp_path / "out"
    env = {"GITHUB_OUTPUT": str(out), "LAST_MACHINE": "true"} if on_github else {}
    run, _, _ = deploy(tmp_path, [255], **env)
    assert run.returncode == 1 and "::error::Could not connect" in run.stdout
    assert not out.exists()


NEW, OLD = "a" * 40, "b" * 40


@pytest.mark.parametrize("answers, reached, looks", [
    ([OLD, OLD, NEW], "yes", 3),  # it updates itself while this watches
    ([OLD], "no", 4),             # it never does
    ([""], "no", 1),              # it doesn't say what it's on, so there is nothing to wait for
    (["lost"], "no", 3),          # the site can't be reached from here either
])
def test_a_server_that_updated_itself_counts_as_deployed(tmp_path, answers, reached, looks):
    out, tools = tmp_path / "out", tmp_path / "tools"
    tools.mkdir()
    (tools / "answers").write_text("\n".join(answers) + "\n")
    (tools / "curl").write_text("""#!/usr/bin/env bash
dir="$(dirname "$0")"
echo x >> "$dir/looks"
n=$(wc -l < "$dir/looks"); last=$(wc -l < "$dir/answers")
v=$(sed -n "$(( n < last ? n : last ))p" "$dir/answers")
[ "$v" != lost ] || exit 28
printf '{"ok":true,"db":"up","version":"%s"}' "$v"
""")
    (tools / "git").write_text("#!/usr/bin/env bash\n")
    for t in ("curl", "git"):
        (tools / t).chmod(0o755)
    path = os.environ["PATH"]
    os.environ["PATH"] = f"{tools}:{path}"
    try:
        run, _, _ = deploy(tmp_path, [255], GITHUB_OUTPUT=str(out), LAST_MACHINE="false", SITE_URL="https://shop.example.com", GITHUB_SHA=NEW, WATCH_TRIES="4", WATCH_DELAY="0")
    finally:
        os.environ["PATH"] = path
    assert run.returncode == 0 and out.read_text() == f"reached={reached}\n"
    assert len((tools / "looks").read_text().splitlines()) == looks


def on_the_server(tmp_path, pull_fails):
    """Runs what is sent to the server, with git and docker stood in for."""
    _, _, remote = deploy(tmp_path, [0])
    site, tools = tmp_path / "site", tmp_path / "tools"
    (site / ".git").mkdir(parents=True)
    tools.mkdir()
    log = tmp_path / "log"
    for name in ("git", "docker", "flock"):
        (tools / name).write_text(f"""#!/usr/bin/env bash
echo "{name} $*" >> "{log}"
[ "$1" != rev-parse ] || echo abc1234
[ "{name} $2" != "docker prune" ] || exit 1
[ "$1" != pull ] || [ "$(grep -c '^git pull' "{log}")" -gt {pull_fails} ]
""")
        (tools / name).chmod(0o755)
    run = subprocess.run(["bash", "-s"], input=remote.replace("/opt/ancient-origin", str(site)), capture_output=True, text=True,
                         env={**os.environ, "PATH": f"{tools}:{os.environ['PATH']}", "AGAIN_DELAY": "0"})
    return run, log.read_text().splitlines()


def test_the_server_tries_a_failed_download_again_and_tidies_up(tmp_path):
    run, did = on_the_server(tmp_path, pull_fails=2)
    assert run.returncode == 0 and "now on abc1234" in run.stdout
    assert did[0].startswith("flock")  # two deploys never overlap
    assert sum(d.startswith("git pull") for d in did) == 3
    # What is live is noted, and not being able to set up self-updating (no script here) is only a warning
    assert (tmp_path / "site/.deployed/commit").read_text() == "abc1234\n" and "::warning::The server is not set" in run.stdout
    # Tidying up failing (as it does here) never stops a deploy
    assert did.index("docker compose build") < did.index("docker compose up -d") and "docker builder prune -f --filter until=48h" in did


def test_nothing_is_replaced_when_the_code_cannot_be_fetched(tmp_path):
    run, did = on_the_server(tmp_path, pull_fails=9)
    assert run.returncode != 0
    assert sum(d.startswith("git pull") for d in did) == 3 and not any("compose" in d for d in did)


def goes_on(condition, result, reached, cancelled=False):
    """Works out a job's `if` for how the machine before it ended."""
    c = re.sub(r"needs\.[\w-]+\.result", repr(result), condition.strip("${} "))
    c = re.sub(r"needs\.[\w-]+\.outputs\.reached", repr(reached), c).replace("!cancelled()", str(not cancelled))
    return eval(c.replace("&&", "and"), {"__builtins__": {}})


def test_each_attempt_follows_one_that_did_not_get_through():
    jobs = yaml.safe_load((ROOT / ".github/workflows/deploy.yml").read_text())["jobs"]
    attempt = yaml.safe_load((ROOT / ".github/workflows/deploy-attempt.yml").read_text())
    chain = [k for k in jobs if k.startswith("deploy")]
    assert len(chain) == 4 and jobs["deploy"]["needs"] == "test"
    for before, job in zip(chain, chain[1:]):
        cond = jobs[job]["if"]
        assert jobs[job]["needs"] == before and set(re.findall(r"needs\.([\w-]+)\.", cond)) == {before}
        assert goes_on(cond, "success", "no")
        # A machine GitHub never handed out, or that died, says nothing: that once ended the deploy
        assert goes_on(cond, "cancelled", "") and goes_on(cond, "failure", "")
        assert not goes_on(cond, "success", "yes") and not goes_on(cond, "failure", "yes")
        assert not goes_on(cond, "success", "none") and not goes_on(cond, "skipped", "")
        assert not goes_on(cond, "cancelled", "", cancelled=True)
    # Only the last one fails for want of a connection, and none is on the same kind of machine as the one before
    assert [jobs[k]["with"].get("last", False) for k in chain] == [False, False, False, True]
    machines = [jobs[k]["with"]["machine"] for k in chain]
    assert all(a != b for a, b in zip(machines, machines[1:]))
    assert all(m.startswith("ubuntu-") for m in machines)  # GitHub runs out of macOS machines
    assert all(jobs[k]["uses"] == "./.github/workflows/deploy-attempt.yml" and jobs[k]["secrets"] == "inherit" for k in chain)
    steps = attempt["jobs"]["deploy"]["steps"]
    assert any(st.get("id") == "deploy" and "deploy-vps.sh" in st["run"] for st in steps)
    assert attempt["jobs"]["deploy"]["outputs"]["reached"] == "${{ steps.deploy.outputs.reached || steps.none.outputs.reached }}"
    assert any(st.get("id") == "none" and "reached=none" in st["run"] for st in steps)


def test_a_failed_deploy_is_run_again_but_not_failed_tests_or_forever(tmp_path):
    flows = ROOT / ".github/workflows"
    retry = yaml.safe_load((flows / "deploy-retry.yml").read_text())
    deploy_flow = yaml.safe_load((flows / "deploy.yml").read_text())
    # YAML reads the key `on` as True
    assert retry[True]["workflow_run"] == {"workflows": [deploy_flow["name"]], "types": ["completed"]}
    assert deploy_flow["jobs"]["test"]["name"].startswith("Unit tests")  # how the retry finds it
    job = retry["jobs"]["retry"]
    assert "run_attempt < 3" in job["if"] and "conclusion == 'failure'" in job["if"] and "head_branch == 'main'" in job["if"]
    for name in ("gh", "sleep"):
        (tmp_path / name).write_text(f'''#!/usr/bin/env bash
echo "{name} $*" >> "{tmp_path}/log"
[ "$1" != api ] || echo "$TESTS"
''')
        (tmp_path / name).chmod(0o755)
    for tests, again in (("success", True), ("failure", False), ("", False)):
        (tmp_path / "log").write_text("")
        subprocess.run(["bash", "-e", "-c", job["steps"][0]["run"]], check=True, capture_output=True,
                       env={**os.environ, "PATH": f"{tmp_path}:{os.environ['PATH']}", "TESTS": tests, "RUN_ID": "7", "GH_REPO": "o/r"})
        assert ("gh run rerun 7 --failed" in (tmp_path / "log").read_text()) is again


@pytest.mark.parametrize("missing", ["VPS_HOST", "VPS_USER", "VPS_KEY_FILE"])
def test_it_refuses_to_run_without_its_settings(tmp_path, missing):
    run, calls, _ = deploy(tmp_path, [0], **{missing: ""})
    assert run.returncode != 0
    assert calls == []
