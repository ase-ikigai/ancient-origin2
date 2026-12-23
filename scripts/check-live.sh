#!/usr/bin/env bash
# Watches the site until it shows the version that was just pushed. The server fetches new versions
# itself (server-update.sh), so nothing here connects to it: this only reads the public site, and
# fails when a version never comes, so that a build that broke on the server is seen on GitHub.
#
# Some of GitHub's machines can't reach the server at all, not even the website. One that never gets
# an answer says seen=no, and check-live.yml is called again on another machine. Only on the last one
# (LAST_MACHINE=true) is that a failure: then the site may really be down.
#
# Needs SITE_URL and GITHUB_SHA. The wait is TRIES x DELAY seconds: long enough for the server to
# notice (two minutes) and to try a build three times.
set -uo pipefail
: "${SITE_URL:?}" "${GITHUB_SHA:?}"
TRIES="${TRIES:-80}"
DELAY="${DELAY:-15}"

report() { [ -z "${GITHUB_OUTPUT:-}" ] || echo "seen=$1" >>"$GITHUB_OUTPUT"; }

lost=0 answered="" live=""
for ((n = 1; n <= TRIES; n++)); do
  if answer="$(curl -sS --max-time 10 "$SITE_URL/api/health")"; then
    answered=yes
    live="$(sed -nE 's/.*"version": *"([0-9a-f]{40})".*/\1/p' <<<"$answer")"
    # A newer version than this one is as good: the server always goes to the newest
    if [[ "$answer" =~ \"ok\":\ *true ]] && [ -n "$live" ] &&
      { [ "$live" = "$GITHUB_SHA" ] || [ "$live" = "$(git ls-remote origin refs/heads/main | cut -f1)" ]; } &&
      curl -fsS --max-time 10 "$SITE_URL/healthz" >/dev/null; then
      echo "::notice::${live:0:7} is live."
      report yes
      exit 0
    fi
  elif [ -z "$answered" ]; then
    lost=$((lost + 1))
    [ "$lost" -lt 3 ] || break
  fi
  [ "$n" -eq "$TRIES" ] || sleep "$DELAY"
done

if [ -z "$answered" ]; then
  if [ "${LAST_MACHINE:-true}" != "true" ]; then
    echo "::notice::The site can't be seen from this GitHub machine, so another one looks."
    report no
    exit 0
  fi
  echo "::error::The site can't be seen from any of GitHub's machines that tried. Open $SITE_URL: if it doesn't open there either, check the VPS in the Hostinger panel."
  exit 1
fi
report yes
echo "::error::${GITHUB_SHA:0:7} did not go live; the site is on ${live:-an unknown version}. On the server, 'journalctl -u ancient-origin-update -n 100' says why. To deploy it from GitHub instead: Actions > Deploy by hand > Run workflow."
exit 1
