#!/usr/bin/env bash
# Pulls and rebuilds the site on the VPS over SSH. Run by .github/workflows/deploy-attempt.yml.
#
# GitHub runs every job on a different machine, and the server can't be reached at all from some
# of them: ssh waits, then times out. Trying again from the same machine doesn't help (it never
# once did), so after two tries this hands over: it reports reached=no and the workflow starts
# again on another machine. Only on the last machine is that a failure.
#
# ssh exits 255 when it cannot connect or is cut off, so only that is tried again; any other exit
# is the deploy itself failing on the server, and stops at once with its output above. A deploy
# that was cut off is safe to repeat: the second waits for the first, then finds nothing to do.
#
# Needs VPS_HOST, VPS_USER and VPS_KEY_FILE (the private key on disk); VPS_PORT defaults to 22.
# LAST_MACHINE=true makes not connecting a failure, as does running it outside GitHub.
# The server also updates itself (server-update.sh). So when it can't be reached over SSH, this
# watches the site (SITE_URL) for the new version, and that counts as deployed.
# WATCH_TRIES, WATCH_DELAY, DEPLOY_TRIES and DEPLOY_RETRY_DELAY (seconds) are there for the tests.
set -uo pipefail
: "${VPS_HOST:?}" "${VPS_USER:?}" "${VPS_KEY_FILE:?}"
PORT="${VPS_PORT:-22}"
TRIES="${DEPLOY_TRIES:-2}"
DELAY="${DEPLOY_RETRY_DELAY:-10}"

report() { [ -z "${GITHUB_OUTPUT:-}" ] || echo "reached=$1" >>"$GITHUB_OUTPUT"; }

# What runs on the server. --ff-only refuses rather than merges if someone edited files there.
# Fetching from GitHub, Docker Hub, npm or PyPI can fail for a moment, so those are tried three
# times. Old images and build leftovers go first, so that a day of deploys can't fill the disk.
# The site keeps running on the old version until everything has been built. The script arrives on
# standard input, so the commands are kept from reading it.
REMOTE='set -euo pipefail
cd /opt/ancient-origin
exec 9>.git/deploy.lock
flock -w 900 9
again() {
  local n
  for n in 1 2 3; do
    "$@" </dev/null && return 0
    echo "Failed (try $n of 3): $*"
    [ "$n" -eq 3 ] || sleep "${AGAIN_DELAY:-15}"
  done
  return 1
}
docker image prune -f || true
docker builder prune -f --filter until=48h || true
again git pull --ff-only origin main
again docker compose build
docker compose up -d </dev/null
mkdir -p .deployed
git rev-parse HEAD >.deployed/commit
docker image prune -f || true
bash scripts/server-update.sh install </dev/null || echo "::warning::The server is not set to update itself; see DEPLOY.md."
echo "The server is now on $(git rev-parse --short HEAD)"'

# Whether the site comes to show this commit, or a newer one. Gives up at once if the site doesn't
# say what it's on, and soon if this machine can't reach the site either.
updated_itself() {
  local n lost=0 answer live
  [ -n "${SITE_URL:-}" ] && [ -n "${GITHUB_SHA:-}" ] || return 1
  for ((n = 1; n <= ${WATCH_TRIES:-32}; n++)); do
    if answer="$(curl -sS --max-time 10 "$SITE_URL/api/health")"; then
      live="$(sed -nE 's/.*"version": *"([0-9a-f]{40})".*/\1/p' <<<"$answer")"
      [ "$n" -gt 1 ] || [ -n "$live" ] || return 1
      if [ -n "$live" ] && { [ "$live" = "$GITHUB_SHA" ] || [ "$live" = "$(git ls-remote origin refs/heads/main | cut -f1)" ]; }; then
        echo "::notice::The server can't be reached over SSH from here, but it has updated itself."
        return 0
      fi
    else
      lost=$((lost + 1))
      [ "$lost" -lt 3 ] || return 1
    fi
    sleep "${WATCH_DELAY:-15}"
  done
  return 1
}

for ((i = 1; i <= TRIES; i++)); do
  ssh -i "$VPS_KEY_FILE" -p "$PORT" \
    -o BatchMode=yes -o StrictHostKeyChecking=accept-new \
    -o ConnectTimeout=20 -o ServerAliveInterval=30 -o ServerAliveCountMax=4 \
    "$VPS_USER@$VPS_HOST" bash -s <<<"$REMOTE"
  status=$?
  if [ "$status" -eq 0 ]; then
    report yes
    exit 0
  fi
  if [ "$status" -ne 255 ]; then
    report yes # it got through, so another machine would only fail the same way
    echo "::error::The deploy failed on the server (exit $status); its output is above."
    exit "$status"
  fi
  [ "$i" -eq "$TRIES" ] || sleep "$DELAY"
done

if updated_itself; then
  report yes
  exit 0
fi
if [ -n "${GITHUB_OUTPUT:-}" ] && [ "${LAST_MACHINE:-true}" != "true" ]; then
  echo "::notice::The server can't be reached from this GitHub machine, so the deploy moves to another one."
  report no
  exit 0
fi
echo "::error::Could not connect to the server over SSH. If the site is up, its firewall may be refusing GitHub's machines; if it isn't, check the VPS in the Hostinger panel. The site stays on its previous version."
exit 1
