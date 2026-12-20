#!/usr/bin/env bash
#
# Sets up (or re-configures) Lolly Shop on an Ubuntu server such as an Oracle Cloud VM:
# Node.js, the Caddy web server (automatic HTTPS), the firewall, the API service and the
# frontend build. Safe to run again: every step checks what is already there.
#
#   sudo bash deploy/oracle/setup.sh <site-domain> [more-site-domains...] [--redirect <domain>]...
#
#   <site-domain>  Hostname that serves the site. An HTTPS certificate is requested for each
#                  one, so it must point at this server's public IP (Caddy keeps retrying
#                  until it does).
#   --redirect     Hostname that permanently redirects to the first site domain, e.g. the
#                  bare domain redirecting to www.
#
# Examples (replace 203-0-113-10 with this server's public IP, dashes instead of dots):
#   Staging, before DNS is switched:
#     sudo bash deploy/oracle/setup.sh 203-0-113-10.sslip.io
#   Go-live:
#     sudo bash deploy/oracle/setup.sh www.bestlollyshop.co.nz 203-0-113-10.sslip.io --redirect bestlollyshop.co.nz
#
# Before running: clone the repo outside /home (e.g. /opt/lolly-shop) as your normal login
# user, and create the .env file in the checkout root.

set -euo pipefail

SERVICE_NAME="lolly-shop"
SERVICE_USER="lollyshop"
API_PORT="5000"
NODE_MAJOR="24"

step() { printf '\n==> %s\n' "$*"; }
warn() { printf 'WARNING: %s\n' "$*" >&2; }
die()  { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
usage() { sed -n '3,22p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; }

# ── Arguments ──
SITE_DOMAINS=()
REDIRECT_DOMAINS=()
while [ "$#" -gt 0 ]; do
  case "$1" in
    --redirect)
      [ "$#" -ge 2 ] || die "--redirect needs a domain after it"
      REDIRECT_DOMAINS+=("$2")
      shift 2
      ;;
    -h|--help) usage; exit 0 ;;
    -*) die "Unknown option: $1" ;;
    *) SITE_DOMAINS+=("$1"); shift ;;
  esac
done
if [ "${#SITE_DOMAINS[@]}" -lt 1 ]; then
  usage
  exit 1
fi
for domain in "${SITE_DOMAINS[@]}" ${REDIRECT_DOMAINS[@]+"${REDIRECT_DOMAINS[@]}"}; do
  [[ "$domain" =~ ^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$ ]] || die "Not a valid hostname: $domain"
done

# ── Preconditions ──
[ "$(id -u)" -eq 0 ] || die "Run this with sudo."
command -v apt-get >/dev/null 2>&1 || die "This script supports Ubuntu/Debian only."

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DEPLOY_USER="$(stat -c %U "$APP_DIR")"
[ "$DEPLOY_USER" != "root" ] || die "$APP_DIR is owned by root. Clone the repo as your normal login user."
[ -f "$APP_DIR/.env" ] || die "$APP_DIR/.env is missing. Create it first (see ORACLE_MIGRATION.md)."

# Run a command as the deploy user from the checkout root.
as_deploy() {
  sudo -u "$DEPLOY_USER" -H -- bash -c 'cd "$1" && shift && "$@"' _ "$APP_DIR" "$@"
}

export DEBIAN_FRONTEND=noninteractive

step "Installing base packages"
apt-get update -y
apt-get install -y curl ca-certificates gnupg git debian-keyring debian-archive-keyring apt-transport-https

step "Checking memory"
mem_kb="$(awk '/^MemTotal:/ {print $2}' /proc/meminfo)"
if [ "$mem_kb" -lt 1800000 ] && [ -z "$(swapon --noheadings --show=NAME)" ]; then
  # A 1 GB instance runs out of memory during `npm ci` / `vite build` without swap.
  echo "Less than 2 GB RAM and no swap: creating a 2 GB swap file."
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
else
  echo "OK"
fi

step "Installing Node.js"
node_major=0
if command -v node >/dev/null 2>&1; then
  node_major="$(node -p 'process.versions.node.split(".")[0]')"
fi
if [ "$node_major" -lt 20 ]; then
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
  apt-get install -y nodejs
fi
[ -x /usr/bin/node ] || die "/usr/bin/node not found after install (the service file expects it there)."
echo "Node $(node -v), npm $(npm -v)"

step "Installing Caddy"
if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
    | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
    > /etc/apt/sources.list.d/caddy-stable.list
  chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi
caddy version

step "Opening ports 80 and 443 in the server firewall"
# Oracle's Ubuntu images ship iptables rules that reject everything except SSH. This is
# separate from the Security List in the Oracle console: both must allow 80 and 443.
if command -v iptables >/dev/null 2>&1; then
  if ! iptables -C INPUT -p tcp -m multiport --dports 80,443 -j ACCEPT 2>/dev/null; then
    iptables -I INPUT 1 -p tcp -m multiport --dports 80,443 -j ACCEPT
  fi
  if command -v netfilter-persistent >/dev/null 2>&1; then
    netfilter-persistent save
  else
    warn "netfilter-persistent is not installed, so this firewall rule will be lost on reboot."
  fi
else
  echo "iptables not present, nothing to do."
fi

step "Creating the service user and protecting .env"
if ! id -u "$SERVICE_USER" >/dev/null 2>&1; then
  useradd --system --no-create-home --shell /usr/sbin/nologin "$SERVICE_USER"
fi
chown "$DEPLOY_USER:$SERVICE_USER" "$APP_DIR/.env"
chmod 640 "$APP_DIR/.env"

step "Installing dependencies and building the frontend (as $DEPLOY_USER)"
as_deploy npm ci
as_deploy npm ci --prefix server --omit=optional
as_deploy npm run build

sudo -u "$SERVICE_USER" test -r "$APP_DIR/.env" \
  || die "The service user cannot read $APP_DIR/.env. Is the checkout under /home? Move it to /opt/lolly-shop."
sudo -u caddy test -r "$APP_DIR/dist/index.html" \
  || die "Caddy cannot read $APP_DIR/dist. Is the checkout under /home? Move it to /opt/lolly-shop."

# The API goes first: the web server below hands every page request to it, so the new API
# must already be answering before the web server starts sending pages its way.
step "Installing and starting the API service"
sed "s|__APP_DIR__|${APP_DIR}|g" "$APP_DIR/deploy/oracle/lolly-shop.service" \
  > "/etc/systemd/system/${SERVICE_NAME}.service"
systemctl daemon-reload
systemctl enable "$SERVICE_NAME"
systemctl restart "$SERVICE_NAME"

step "Waiting for the API to answer"
health=""
for _ in $(seq 1 30); do
  if health="$(curl -fsS "http://127.0.0.1:${API_PORT}/api/health" 2>/dev/null)"; then
    break
  fi
  health=""
  sleep 1
done
if [ -z "$health" ]; then
  journalctl -u "$SERVICE_NAME" -n 40 --no-pager || true
  die "The API did not answer on port ${API_PORT}. The last log lines are above."
fi
echo "$health"
case "$health" in
  *'"database":"connected"'*) ;;
  *) warn "The API is up but MongoDB is not connected. Check MONGODB_URI in .env and Atlas Network Access for this server's IP." ;;
esac

step "Writing the Caddy configuration"
site_list="$(printf '%s, ' "${SITE_DOMAINS[@]}")"
site_list="${site_list%, }"
primary_domain="${SITE_DOMAINS[0]}"
caddyfile="/etc/caddy/Caddyfile"
if [ -f "$caddyfile" ] && ! grep -q 'Managed by lolly-shop' "$caddyfile"; then
  cp "$caddyfile" "$caddyfile.before-lolly-shop"
fi
# Written next to the live file and checked first: a config with a mistake in it never
# replaces the one the running web server is using.
new_caddyfile="$(mktemp "${caddyfile}.new.XXXXXX")"
trap 'rm -f "$new_caddyfile"' EXIT
{
  echo "# Managed by lolly-shop (deploy/oracle/setup.sh). Re-run that script to change domains."
  echo "$site_list {"
  cat <<EOF
	encode zstd gzip

	handle /api/* {
		reverse_proxy 127.0.0.1:${API_PORT}
	}

	handle {
		root * ${APP_DIR}/dist

		@hashed path /assets/*
		header @hashed Cache-Control "public, max-age=31536000, immutable"

		# Photos, the logo and the intro video keep their names when they change, so browsers
		# keep them for a day and then check for a newer copy in the background.
		@media path *.jpg *.jpeg *.png *.webp *.gif *.svg *.ico *.mp4 *.webm *.woff2
		header @media Cache-Control "public, max-age=86400, stale-while-revalidate=604800"

		# Real files (scripts, styles, images, robots.txt) are served straight from disk.
		@file {
			file
			not path /
		}
		handle @file {
			file_server
		}

		# Every other address is a page of the app, or the sitemap. The API answers those, so
		# each page gets its own title, description and status code for search engines
		# (server/seo.js) instead of one identical index.html for every address.
		handle {
			reverse_proxy 127.0.0.1:${API_PORT} {
				transport http {
					dial_timeout 2s
					response_header_timeout 10s
				}
			}
		}
	}

	# If the API is down or restarting, pages still open: the plain app shell is served
	# instead. (API calls and the sitemap are left to fail, so nothing mistakes the shell
	# for their answer.)
	handle_errors {
		@page_while_api_down {
			not path /api/* /sitemap.xml
			expression {err.status_code} in [502, 503, 504]
		}
		handle @page_while_api_down {
			root * ${APP_DIR}/dist
			rewrite * /index.html
			file_server {
				status 200
			}
		}
	}
}
EOF
  if [ "${#REDIRECT_DOMAINS[@]}" -gt 0 ]; then
    redirect_list="$(printf '%s, ' "${REDIRECT_DOMAINS[@]}")"
    redirect_list="${redirect_list%, }"
    echo
    echo "$redirect_list {"
    echo "	redir https://${primary_domain}{uri} permanent"
    echo "}"
  fi
} > "$new_caddyfile"
caddy validate --config "$new_caddyfile" --adapter caddyfile
chmod 644 "$new_caddyfile"
mv "$new_caddyfile" "$caddyfile"
trap - EXIT
systemctl enable caddy
# Reload keeps open connections alive; it falls back to a start when Caddy is not running yet.
systemctl reload-or-restart caddy

cat <<EOF

Done.
  Site:     https://${primary_domain}
  API logs: sudo journalctl -u ${SERVICE_NAME} -f
  Web logs: sudo journalctl -u caddy -f
  Update:   bash ${APP_DIR}/deploy/oracle/update.sh

If the site does not open from your browser, check that the Oracle Security List allows
inbound TCP 80 and 443, and that the domain points at this server's public IP.
EOF
