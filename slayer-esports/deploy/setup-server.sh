#!/usr/bin/env bash
# Run ONCE on the Google Cloud VM (Ubuntu/Debian):   sudo bash deploy/setup-server.sh
set -euo pipefail
[ "$EUID" -eq 0 ] || { echo "Please run with sudo:  sudo bash deploy/setup-server.sh"; exit 1; }
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
APP_USER="${SUDO_USER:-}"; [ -n "$APP_USER" ] && [ "$APP_USER" != root ] || { echo "Run it as your normal user with sudo (not as root)."; exit 1; }

read -rp "Your domain, without https:// (example: slayeresports.in): " DOMAIN
DOMAIN="${DOMAIN#https://}"; DOMAIN="${DOMAIN#http://}"; DOMAIN="${DOMAIN%/}"
[ -n "$DOMAIN" ] || { echo "Domain is required."; exit 1; }
read -rp "Gmail address that sends your emails (press Enter to skip): " MUSER
MPASS=""
if [ -n "$MUSER" ]; then read -rsp "Gmail App Password (typing is hidden): " MPASS; echo; fi

echo ">> Installing tools..."
apt-get update -y
apt-get install -y build-essential python3 curl ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https unzip

if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 22 ]; then
  echo ">> Installing Node.js..."
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
  apt-get install -y nodejs
fi

echo ">> Installing the website's packages..."
cd "$APP_DIR"
sudo -u "$APP_USER" npm install --omit=dev

echo ">> Saving settings (private file, only root can read it)..."
umask 077
cat > /etc/slayer.env <<ENV
SITE_URL="https://$DOMAIN"
MAIL_USER="$MUSER"
MAIL_PASS="$MPASS"
ENV
umask 022

echo ">> Creating the service that keeps the site running..."
cat > /etc/systemd/system/slayer.service <<UNIT
[Unit]
Description=Slayer Esports website
After=network.target

[Service]
User=$APP_USER
WorkingDirectory=$APP_DIR
EnvironmentFile=/etc/slayer.env
ExecStart=$(command -v node) server/server.js
Restart=always

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable slayer
systemctl restart slayer

if ! command -v caddy >/dev/null 2>&1; then
  echo ">> Installing Caddy (gives you free HTTPS)..."
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
  apt-get update -y
  apt-get install -y caddy
fi
cat > /etc/caddy/Caddyfile <<CADDY
$DOMAIN, www.$DOMAIN {
    reverse_proxy 127.0.0.1:3000
}
CADDY
systemctl enable caddy
systemctl restart caddy

echo
echo "DONE. Next:  cd $APP_DIR && npm run create-admin     (creates your admin login)"
echo "Then open:   https://$DOMAIN   and   https://$DOMAIN/admin.html"
echo "If the site does not open: sudo systemctl status slayer   and   sudo journalctl -u slayer -n 40"
