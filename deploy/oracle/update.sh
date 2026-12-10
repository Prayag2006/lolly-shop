#!/usr/bin/env bash
#
# Deploys the latest code on the server. Run it as your normal login user, not with sudo:
#
#   bash deploy/oracle/update.sh
#
# It pulls the current branch, reinstalls dependencies, rebuilds the frontend and restarts
# the API. The site is briefly unavailable while this runs (about a minute), so pick a quiet
# moment. If files under deploy/oracle/ changed, re-run setup.sh instead.

set -euo pipefail

SERVICE_NAME="lolly-shop"
API_PORT="5000"

die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

[ "$(id -u)" -ne 0 ] || die "Run this without sudo (it asks for sudo only to restart the service)."

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$APP_DIR"

echo "==> Pulling latest code"
git pull --ff-only

echo "==> Installing dependencies"
npm ci
npm ci --prefix server --omit=optional

echo "==> Building the frontend"
npm run build

echo "==> Restarting the API"
sudo systemctl restart "$SERVICE_NAME"

health=""
for _ in $(seq 1 30); do
  if health="$(curl -fsS "http://127.0.0.1:${API_PORT}/api/health" 2>/dev/null)"; then
    break
  fi
  health=""
  sleep 1
done
if [ -z "$health" ]; then
  sudo journalctl -u "$SERVICE_NAME" -n 40 --no-pager || true
  die "The API did not come back. The last log lines are above."
fi
echo "$health"
echo "Done: now on $(git log -1 --format='%h %s')"
