# Deploying

The app runs as three containers on the VPS: `backend` (FastAPI), `frontend` (the built
React bundle served by nginx), and `caddy` (TLS termination).

Hostinger's Docker Manager panel **cannot deploy this project**: it only pulls images and
never runs `docker compose build`, so it fails with `No such image`. Deploy over SSH.

## First time

```bash
git clone https://github.com/ase-ikigai/ancient-origin2.git /opt/ancient-origin
cd /opt/ancient-origin
cp .env.example .env     # then fill it in
chmod 600 .env
docker compose up -d --build
```

Ports 80 and 443 must be open in Hostinger's firewall, and the domain's A record must
already point at the VPS before the first start — Caddy cannot obtain a certificate for a
name that doesn't resolve to it.

## Redeploying

```bash
cd /opt/ancient-origin
git pull
docker compose up -d --build
docker image prune -f        # old images are kept otherwise and fill the disk
```

## Automatic redeploys

Every push to `main` deploys itself:

1. The server asks GitHub every 20 seconds for the newest commit on `main`, builds it, checks that its
   backend starts and puts it live (`scripts/server-update.sh`). The site stays on its previous version
   until that works.
2. At the same time GitHub runs the tests (`.github/workflows/deploy.yml`) and watches the public site
   until it shows that version (`scripts/check-live.sh`), failing if it hasn't after 20 minutes.

The tests don't hold a deploy up, so a version with a failing test can go live: a red run on GitHub
means that what is live needs mending. Run `scripts/test-report.sh` before pushing.

GitHub never connects to the server for this, because about one in five of its machines can't reach
it. Such a machine can't open the site either, so the watching moves to another one, up to three.

On the server:

```bash
journalctl -u ancient-origin-update -n 100         # what it did, and why something failed
systemctl list-timers ancient-origin-update.timer  # when it looks next
touch /opt/ancient-origin/.deployed/off            # pause it; delete the file to go on
```

A version that can't be built is tried three times, then left until something newer is pushed.
To try the same one again, delete `.deployed/failed`.

### Deploying by hand

If the server ever stops updating itself, use **Actions > Deploy by hand > Run workflow**
(`deploy-by-hand.yml`). GitHub then connects over SSH, puts the newest commit on `main` live if its
tests passed, and sets the server up to update itself again. (Or, on the server, as root:
`bash /opt/ancient-origin/scripts/server-update.sh install`.) It needs these repository secrets
(GitHub > Settings > Secrets and variables > Actions):

| Secret        | Value                                                        |
|---------------|--------------------------------------------------------------|
| `VPS_HOST`    | the VPS's IP address                                         |
| `VPS_USER`    | the SSH user that owns `/opt/ancient-origin` (often `root`)  |
| `VPS_SSH_KEY` | the private half of a key made just for deploys (below)      |
| `VPS_PORT`    | optional; only if SSH isn't on 22                            |

It tries up to four machines. If none can connect and the site is up, port 22 is being refused:
check Hostinger's firewall, and `fail2ban-client status sshd` on the server.

Make the deploy key on your own machine, not the VPS:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/ancient_origin_deploy -N "" -C "github-actions-deploy"
ssh-copy-id -i ~/.ssh/ancient_origin_deploy.pub root@<VPS_IP>   # authorises it on the VPS
cat ~/.ssh/ancient_origin_deploy                                # paste this into VPS_SSH_KEY
```

The VPS pulls from GitHub itself, so if the repository is private, the clone in
`/opt/ancient-origin` needs read access too (a read-only deploy key under the repo's
Settings > Deploy keys).
The pull is `--ff-only`, so a file edited on the server stops the deploy instead of being
merged; undo the edit there with `git checkout -- <file>` and deploy by hand.

## Checks

```bash
curl -s https://theancientorigins.com/api/health   # {"ok":true,"db":"up","version":"<the live commit>"}
curl -s https://theancientorigins.com/healthz      # ok
docker compose ps                                  # all three healthy
docker compose logs -f caddy                       # certificate issuance
```

## Things that bite

- **`REACT_APP_GOOGLE_CLIENT_ID` is compiled into the bundle.** Changing it needs
  `docker compose up -d --build frontend`; a restart alone does nothing.
- **Don't delete the `caddy_data` volume.** It holds the certificates. Let's Encrypt
  rate-limits identical certificates to 5 per week, so losing it repeatedly locks you out
  of HTTPS for days.
- **Mongo must reachable from the VPS.** On Atlas, add the VPS IP under Network Access.
  The backend no longer crashes when it isn't, but `/api/health` will report `db: down`.
- **`FRONTEND_URL` must be set** or password reset emails are silently skipped.
