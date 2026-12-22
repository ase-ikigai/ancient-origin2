#!/usr/bin/env bash
# Pulls and rebuilds the site on the VPS over SSH. Run by .github/workflows/deploy.yml.
#
# GitHub runs every deploy from a different machine, and now and then the server can't be
# reached from one of them: ssh waits, then times out ("dial tcp ...:22: i/o timeout"). One try
# made that fail the whole deploy, so a connection failure is tried again a few times. ssh exits
# 255 when it cannot connect, so only that is retried; any other exit is the deploy itself
# failing on the server (git pull, docker build), and stops at once with its output above.
#
# Needs VPS_HOST, VPS_USER and VPS_KEY_FILE (the private key on disk); VPS_PORT defaults to 22.
# DEPLOY_TRIES and DEPLOY_RETRY_DELAY (seconds) are there for the tests.
set -uo pipefail
: "${VPS_HOST:?}" "${VPS_USER:?}" "${VPS_KEY_FILE:?}"
PORT="${VPS_PORT:-22}"
TRIES="${DEPLOY_TRIES:-5}"
DELAY="${DEPLOY_RETRY_DELAY:-20}"

# What runs on the server. --ff-only refuses rather than merges if someone edited files there.
REMOTE='set -euo pipefail
cd /opt/ancient-origin
git pull --ff-only origin main
docker compose up -d --build
docker image prune -f'

for ((i = 1; i <= TRIES; i++)); do
  ssh -i "$VPS_KEY_FILE" -p "$PORT" \
    -o BatchMode=yes -o StrictHostKeyChecking=accept-new \
    -o ConnectTimeout=20 -o ServerAliveInterval=30 -o ServerAliveCountMax=4 \
    "$VPS_USER@$VPS_HOST" bash -s <<<"$REMOTE"
  status=$?
  [ "$status" -eq 0 ] && exit 0
  if [ "$status" -ne 255 ]; then
    echo "::error::The deploy failed on the server (exit $status); its output is above."
    exit "$status"
  fi
  if [ "$i" -lt "$TRIES" ]; then
    echo "::warning::Could not connect to the server over SSH (try $i of $TRIES); trying again in ${DELAY}s."
    sleep "$DELAY"
  fi
done
echo "::error::Could not connect to the server over SSH after $TRIES tries. Check that the Hostinger firewall accepts TCP port 22 from anywhere."
exit 1
