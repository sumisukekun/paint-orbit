#!/usr/bin/env bash
# PAINT ORBIT 設置・更新スクリプト（サーバーで root として実行。何度実行しても大丈夫）
#   curl -fsSL https://raw.githubusercontent.com/sumisukekun/paint-orbit/main/deploy/setup.sh | bash
# 独自ドメインを使う場合： ... | DOMAIN=orbit.businessmaker.net bash
# 同じサーバーの他のサイト（将棋道場など）の設定には触らない。
set -euo pipefail
REPO="https://github.com/sumisukekun/paint-orbit.git"; APP=paint-orbit; DIR=/opt/$APP; U=paintorbit
say() { printf '\n==> %s\n' "$*"; }
[ "$(id -u)" = 0 ] || { echo "root で実行してください"; exit 1; }
export DEBIAN_FRONTEND=noninteractive
IP=$(curl -fsS4 --max-time 5 https://api.ipify.org || hostname -I | awk '{print $1}')
DOMAIN="${DOMAIN:-orbit.${IP//./-}.sslip.io}"

say "必要なソフトを確認"
apt-get update -y >/dev/null; apt-get install -y curl git nginx certbot python3-certbot-nginx >/dev/null
V=$(node -v 2>/dev/null | sed -E 's/^v([0-9]+).*/\1/' || true)
if [ "${V:-0}" -lt 20 ]; then curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null; apt-get install -y nodejs >/dev/null; fi

say "プログラムを取得"
id $U >/dev/null 2>&1 || useradd --system --create-home --shell /usr/sbin/nologin $U
git config --global --get-all safe.directory | grep -qx "$DIR" || git config --global --add safe.directory "$DIR"
if [ -d $DIR/.git ]; then git -C $DIR fetch -q --depth 1 origin main; git -C $DIR reset -q --hard origin/main; else git clone -q --depth 1 "$REPO" $DIR; fi
chown -R $U:$U $DIR
( cd $DIR && runuser -u $U -- npm install --omit=dev --no-audit --no-fund )

PORT=$(sed -nE 's/^Environment=PORT=([0-9]+)/\1/p' /etc/systemd/system/$APP.service 2>/dev/null || true)
if [ -z "$PORT" ]; then for p in 3400 3410 3420 3430; do ss -ltn "( sport = :$p )" | grep -q ":$p" || { PORT=$p; break; }; done; fi
[ -n "$PORT" ] || { echo "空いているポートがありません"; exit 1; }
cat > /etc/systemd/system/$APP.service <<UNIT
[Unit]
Description=PAINT ORBIT
After=network.target
[Service]
User=$U
WorkingDirectory=$DIR
Environment=PORT=$PORT
Environment=HOST=127.0.0.1
ExecStart=$(command -v node) server/server.js
Restart=always
RestartSec=3
MemoryMax=400M
NoNewPrivileges=true
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload; systemctl enable -q $APP; systemctl restart $APP

say "公開設定（$DOMAIN）"
CONF=/etc/nginx/sites-available/$APP
if ! grep -qs "server_name $DOMAIN;" $CONF; then
cat > $CONF <<NGX
map \$http_upgrade \$paint_orbit_conn { default upgrade; '' close; }
server {
  listen 80;
  listen [::]:80;
  server_name $DOMAIN;
  location / {
    proxy_pass http://127.0.0.1:$PORT;
    proxy_http_version 1.1;
    proxy_set_header Upgrade \$http_upgrade;
    proxy_set_header Connection \$paint_orbit_conn;
    proxy_set_header Host \$host;
    proxy_read_timeout 3600s;
  }
}
NGX
fi
ln -sf $CONF /etc/nginx/sites-enabled/$APP
nginx -t || { rm -f /etc/nginx/sites-enabled/$APP; echo "nginx の設定に問題があったため、公開設定を取り消しました"; exit 1; }
systemctl reload nginx || systemctl restart nginx
if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then ufw allow 80/tcp; ufw allow 443/tcp; fi
certbot --nginx -n --agree-tos --register-unsafely-without-email -d "$DOMAIN" --redirect || echo "HTTPS の設定に失敗しました（http では開けます）"

sleep 2; say "動作確認"
curl -fsS "http://127.0.0.1:$PORT/health" && printf '\n\n設置完了： https://%s/\n' "$DOMAIN" || { echo "起動に失敗： journalctl -u $APP -n 50 --no-pager"; exit 1; }
