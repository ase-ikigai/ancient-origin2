"""scripts/check-live.sh, which watches the site for the pushed version, and the workflow that runs it on
another machine when one can't see the site. curl, git and sleep are stood in for."""
import os
import subprocess
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "check-live.sh"
PUSHED, OLD, NEWER = "a" * 40, "b" * 40, "c" * 40


def watch(tmp_path, answers, page="up", newest=PUSHED, **env):
    """Runs the script against a site that gives these answers in turn; the last one repeats."""
    (tmp_path / "answers").write_text("\n".join(answers) + "\n")
    (tmp_path / "looks").write_text("")
    tools = {
        "curl": f"""dir="$(dirname "$0")"
case "$*" in *healthz*) [ {page} = up ]; exit ;; esac
echo "$*" >> "$dir/looks"
n=$(wc -l < "$dir/looks"); last=$(wc -l < "$dir/answers")
v=$(sed -n "$(( n < last ? n : last ))p" "$dir/answers")
[ "$v" != lost ] || exit 28
[ "$v" != starting ] || {{ echo "Bad gateway"; exit 0; }}
ok=true; [ "$v" = "${{v#down }}" ] || ok=false
printf '{{"ok":%s,"db":"up","version":"%s"}}' "$ok" "${{v#down }}" """,
        "git": f"printf '{newest}\\trefs/heads/main\\n'",
    }
    for name, does in tools.items():
        (tmp_path / name).write_text("#!/usr/bin/env bash\n" + does + "\n")
        (tmp_path / name).chmod(0o755)
    out = tmp_path / "out"
    out.write_text("")
    run = subprocess.run(["bash", str(SCRIPT)], capture_output=True, text=True, env={
        **os.environ, "PATH": f"{tmp_path}:{os.environ['PATH']}", "SITE_URL": "https://shop.example.com", "GITHUB_SHA": PUSHED,
        "GITHUB_OUTPUT": str(out), "LAST_MACHINE": "false", "TRIES": "5", "DELAY": "0", **env})
    return run, out.read_text(), len((tmp_path / "looks").read_text().splitlines())


@pytest.mark.parametrize("answers, looks", [
    ([PUSHED], 1),
    ([OLD, OLD, PUSHED], 3),
    # The site can blink while its containers are replaced, once it has been seen
    ([OLD, "starting", "lost", "lost", PUSHED], 5),
    ([OLD, "lost", "lost", "lost", PUSHED], 5),
])
def test_it_waits_until_the_version_is_live(tmp_path, answers, looks):
    run, said, looked = watch(tmp_path, answers)
    assert run.returncode == 0 and "::notice::aaaaaaa is live." in run.stdout
    assert said == "seen=yes\n" and looked == looks


def test_a_newer_version_counts_too(tmp_path):
    run, said, _ = watch(tmp_path, [NEWER], newest=NEWER)
    assert run.returncode == 0 and "ccccccc is live" in run.stdout and said == "seen=yes\n"


@pytest.mark.parametrize("answers, page, on", [
    ([OLD], "up", OLD),                # it was never put live
    (["down " + PUSHED], "up", PUSHED),  # it was, but it can't reach its database
    ([PUSHED], "down", PUSHED),        # or its pages don't open
    (["starting"], "up", "an unknown version"),
])
def test_a_version_that_never_works_is_a_failure_that_says_where_to_look(tmp_path, answers, page, on):
    run, said, looked = watch(tmp_path, answers, page)
    assert run.returncode == 1 and looked == 5
    assert f"::error::aaaaaaa did not go live; the site is on {on}." in run.stdout
    assert "journalctl -u ancient-origin-update" in run.stdout and "Deploy by hand" in run.stdout
    assert said == "seen=yes\n"  # another machine would only see the same


def test_a_machine_that_cannot_see_the_site_leaves_it_to_the_next_and_only_the_last_fails(tmp_path):
    run, said, looked = watch(tmp_path, ["lost"])
    assert run.returncode == 0 and "another one looks" in run.stdout and said == "seen=no\n" and looked == 3
    run, said, _ = watch(tmp_path, ["lost"], LAST_MACHINE="true")
    assert run.returncode == 1 and "::error::The site can't be seen" in run.stdout and said == ""


@pytest.mark.parametrize("missing", ["SITE_URL", "GITHUB_SHA"])
def test_it_refuses_to_run_without_its_settings(tmp_path, missing):
    run, said, looked = watch(tmp_path, [PUSHED], **{missing: ""})
    assert run.returncode != 0 and said == "" and looked == 0


def test_a_push_is_tested_and_then_only_looked_at():
    from test_deploy_script import goes_on
    text = (ROOT / ".github/workflows/deploy.yml").read_text()
    jobs = yaml.safe_load(text)["jobs"]
    assert list(jobs) == ["test", "live", "live-2", "live-3"]
    # The server fetches the version itself: nothing here holds a key to it or waits for another push
    assert "secrets" not in text and "concurrency" not in text
    assert jobs["live"]["needs"] == "test" and jobs["live"]["if"] == "github.event_name == 'push'"
    for before, job in (("live", "live-2"), ("live-2", "live-3")):
        cond = jobs[job]["if"].replace("outputs.seen", "outputs.reached")
        assert jobs[job]["needs"] == before and f"needs.{before}.result" in cond
        assert goes_on(cond, "success", "no") and goes_on(cond, "cancelled", "")
        assert not goes_on(cond, "success", "yes") and not goes_on(cond, "failure", "yes")
        assert not goes_on(cond, "skipped", "") and not goes_on(cond, "cancelled", "", cancelled=True)
    assert [jobs[k]["with"].get("last", False) for k in ("live", "live-2", "live-3")] == [False, False, True]
    look = yaml.safe_load((ROOT / ".github/workflows/check-live.yml").read_text())["jobs"]["look"]
    assert look["outputs"]["seen"] == "${{ steps.look.outputs.seen }}"
    step = next(s for s in look["steps"] if s.get("id") == "look")
    assert step["run"] == "bash scripts/check-live.sh" and step["env"]["LAST_MACHINE"] == "${{ inputs.last }}"
    assert look["timeout-minutes"] * 60 > 80 * 15  # the script always gets to say what it saw
