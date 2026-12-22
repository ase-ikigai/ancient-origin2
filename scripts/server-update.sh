#!/usr/bin/env bash
# Keeps the server on the newest tested version by itself, so a deploy doesn't depend on GitHub's
# machines being able to reach it: the server asks GitHub, never the other way round.
#   scripts/server-update.sh            look once, and deploy if there is something new
#   scripts/server-update.sh install    look every two minutes from now on (each deploy does this)
# See what it has been doing:  journalctl -u ancient-origin-update
# Turn it off:                 touch .deployed/off   (delete the file to turn it back on)
#
# A version is deployed only once its unit tests have passed on GitHub. One that can't be built is
# tried three times and then left until something newer is pushed; the site stays as it was.
# .deployed/ keeps `commit` (what is live, shown by /api/health), `failed` and `off`.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
UNIT=ancient-origin-update
UNITS="${UNIT_DIR:-/etc/systemd/system}"
CHECK='Unit%20tests%20%2895%25%20coverage%20gate%29'  # the test job's name in deploy.yml

install_timer() {
  if [ "$(id -u)" -ne 0 ] || ! command -v systemctl >/dev/null; then
    echo "The server can't be set to update itself: that needs root and systemd."
    return 1
  fi
  cat >"$UNITS/$UNIT.service" <<UNIT_FILE
[Unit]
Description=Put the newest tested version of Ancient Origin live
After=network-online.target docker.service
Wants=network-online.target

[Service]
Type=oneshot
User=root
Environment=HOME=${HOME:-/root}
ExecStart=/usr/bin/env bash $PWD/scripts/server-update.sh
TimeoutStartSec=40min
UNIT_FILE
  cat >"$UNITS/$UNIT.timer" <<UNIT_FILE
[Unit]
Description=Look for a new version of Ancient Origin every two minutes

[Timer]
OnCalendar=*:0/2
AccuracySec=5s

[Install]
WantedBy=timers.target
UNIT_FILE
  systemctl daemon-reload
  systemctl enable --now "$UNIT.timer"
  echo "The server looks for new versions every two minutes."
}

put_live() {
  git fetch origin main && git merge --ff-only "$1" || return 1
  [ "$(git rev-parse HEAD)" = "$1" ] || { echo "The server has commits that aren't on GitHub."; return 1; }
  docker image prune -f || true
  docker builder prune -f --filter until=48h || true
  docker compose build && docker compose up -d || return 1
  git rev-parse HEAD >.deployed/commit
  docker image prune -f || true
}

update() {
  mkdir -p .deployed
  [ ! -e .deployed/off ] || return 0
  # One deploy at a time, whichever way it came
  exec 9>.git/deploy.lock
  flock -n 9 || return 0
  local new repo answer sha tries
  new="$(git ls-remote origin refs/heads/main | cut -f1)"
  [ -n "$new" ] || { echo "GitHub didn't say what the newest version is."; return 1; }
  [ "$new" != "$(cat .deployed/commit 2>/dev/null)" ] || return 0
  read -r sha tries 2>/dev/null <.deployed/failed || true
  [ "${sha:-}" = "$new" ] || tries=0
  [ "$tries" -lt 3 ] || return 0

  repo="$(git remote get-url origin | sed -E 's#^.*github\.com[:/]##; s#\.git$##')"
  answer="$(curl -fsS --max-time 20 "https://api.github.com/repos/$repo/commits/$new/check-runs?check_name=$CHECK")" || { echo "GitHub didn't say whether ${new:0:7} passed its tests."; return 1; }
  case "$(grep -oE '"conclusion": *"[a-z_]+"' <<<"$answer" | head -n 1)" in
    *'"success"') ;;
    '') return 0 ;;  # still running
    *) echo "${new:0:7} did not pass its tests, so it is not deployed."; return 0 ;;
  esac

  echo "Putting ${new:0:7} live"
  if put_live "$new"; then
    rm -f .deployed/failed
    echo "The server is now on ${new:0:7}"
  else
    echo "$new $((tries + 1))" >.deployed/failed
    echo "${new:0:7} could not be put live (try $((tries + 1)) of 3). The reason is above."
    return 1
  fi
}

# Read whole before it runs, since an update can replace this very file
case "${1:-}" in
  install) install_timer; exit ;;
  *) update; exit ;;
esac
