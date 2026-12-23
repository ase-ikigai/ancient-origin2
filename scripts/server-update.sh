#!/usr/bin/env bash
# Keeps the server on the newest version by itself, so a deploy doesn't depend on GitHub's machines
# being able to reach it: the server asks GitHub, never the other way round.
#   scripts/server-update.sh            look once, and deploy if there is something new
#   scripts/server-update.sh install    look every 20 seconds from now on (each deploy does this)
# See what it has been doing:  journalctl -u ancient-origin-update
# Turn it off:                 touch .deployed/off   (delete the file to turn it back on)
#
# The owner asked for the quickest deploy with the fewest checks, so it doesn't wait for the tests: they
# run on GitHub at the same time and only report. What is left is that the version must build and its
# backend must start. One that can't is tried three times and then left until something newer is pushed;
# the site stays as it was.
# .deployed/ keeps `commit` (what is live, shown by /api/health), `failed` and `off`.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
UNIT=ancient-origin-update
UNITS="${UNIT_DIR:-/etc/systemd/system}"
EVERY='*:*:0/20'

install_timer() {
  if [ "$(id -u)" -ne 0 ] || ! command -v systemctl >/dev/null; then
    echo "The server can't be set to update itself: that needs root and systemd."
    return 1
  fi
  cat >"$UNITS/$UNIT.service" <<UNIT_FILE
[Unit]
Description=Put the newest version of Ancient Origin live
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
Description=Look for a new version of Ancient Origin every 20 seconds

[Timer]
OnCalendar=$EVERY
AccuracySec=1s

[Install]
WantedBy=timers.target
UNIT_FILE
  systemctl daemon-reload
  systemctl enable "$UNIT.timer"
  systemctl restart "$UNIT.timer"
  echo "The server looks for new versions every 20 seconds."
}

# A timer set by an earlier version of this script keeps its old pace until it is written again
keep_pace() {
  [ ! -e "$UNITS/$UNIT.timer" ] || grep -qxF "OnCalendar=$EVERY" "$UNITS/$UNIT.timer" || install_timer || true
}

put_live() {
  git fetch origin main && git merge --ff-only "$1" || return 1
  [ "$(git rev-parse HEAD)" = "$1" ] || { echo "The server has commits that aren't on GitHub."; return 1; }
  docker compose build || return 1
  # The one check: a backend that can't even start would take the whole shop down
  docker compose run --rm --no-deps -T backend python -c "import server" </dev/null || { echo "The new backend doesn't start."; return 1; }
  docker compose up -d || return 1
  git rev-parse HEAD >.deployed/commit
  # Old images and build leftovers go once it is live, so that a day of deploys can't fill the disk
  docker image prune -f || true
  docker builder prune -f --filter until=48h || true
}

update() {
  mkdir -p .deployed
  [ ! -e .deployed/off ] || return 0
  keep_pace
  # One deploy at a time, whichever way it came
  exec 9>.git/deploy.lock
  flock -n 9 || return 0
  local new sha tries
  new="$(git ls-remote origin refs/heads/main | cut -f1)"
  [ -n "$new" ] || { echo "GitHub didn't say what the newest version is."; return 1; }
  [ "$new" != "$(cat .deployed/commit 2>/dev/null)" ] || return 0
  read -r sha tries 2>/dev/null <.deployed/failed || true
  [ "${sha:-}" = "$new" ] || tries=0
  [ "$tries" -lt 3 ] || return 0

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
