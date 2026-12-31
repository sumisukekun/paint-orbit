#!/usr/bin/env bash
# PAINT ORBIT 設置・更新スクリプト（ConoHa VPS game_gakufu 用。root で実行。何度実行しても大丈夫）
#   初回：cd /opt && git clone https://github.com/sumisukekun/paint-orbit && bash paint-orbit/deploy/setup.sh
#   更新：bash /opt/paint-orbit/deploy/setup.sh
# 入口は既存の Caddy（Docker）。Caddyfile に自分のサイトを1つ足すだけで、他のサイトの設定は変えない。
# 検証に失敗したら Caddyfile を元に戻す。ソフトの追加・更新やサーバーの再起動はしない。
set -euo pipefail
APP=paint-orbit; DIR=/opt/$APP; U=paintorbit; PORT="${PORT:-3400}"
CF="${CF:-/root/doremi_gakufu/Caddyfile}"; IN=/etc/caddy/Caddyfile
DOMAIN="${DOMAIN:-orbit.businessmaker.net}"      # 正式なアドレス
OLD="orbit.133-117-76-74.sslip.io"; IP=133.117.76.74 # 最初のアドレス（残しておく）
say() { printf '\n==> %s\n' "$*"; }; die() { echo "中止: $*"; exit 1; }
main() {
[ "$(id -u)" = 0 ] || die "root で実行してください"
command -v node >/dev/null && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] || die "Node.js 20 以上がありません"
C=$(docker ps -q --filter ancestor=caddy:2 | head -1); [ -n "$C" ] || die "Caddy が見つかりません"
[ -f "$CF" ] && docker exec "$C" cat $IN | cmp -s - "$CF" || die "$CF が Caddy の使っている設定と一致しません"
if ! systemctl is-active -q $APP; then ! ss -ltnH "( sport = :$PORT )" | grep -q . || die "ポート $PORT は使用中です"; fi

say "プログラム"
git config --global --get-all safe.directory | grep -qx "$DIR" || git config --global --add safe.directory "$DIR"
git -C $DIR fetch -q origin main; git -C $DIR reset -q --hard origin/main
id $U >/dev/null 2>&1 || useradd --system --create-home --shell /usr/sbin/nologin $U
chown -R $U:$U $DIR
( cd $DIR && runuser -u $U -- npm install --omit=dev --no-audit --no-fund --silent )
cat > /etc/systemd/system/$APP.service <<UNIT
[Unit]
Description=PAINT ORBIT
After=network.target
[Service]
User=$U
WorkingDirectory=$DIR
Environment=PORT=$PORT
Environment=HOST=0.0.0.0
ExecStart=$(command -v node) --max-old-space-size=128 server/server.js
Restart=always
RestartSec=3
MemoryMax=250M
NoNewPrivileges=true
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload; systemctl enable -q $APP; systemctl restart $APP; sleep 2
curl -fsS "http://127.0.0.1:$PORT/health" || { journalctl -u $APP -n 20 --no-pager; die "起動に失敗しました"; }
# 外からは直接入れず、Docker（Caddy）からだけ通す
ufw allow from 172.16.0.0/12 to any port $PORT proto tcp >/dev/null

# 自動更新（AUTO=1 を付けて実行したときだけ入れる。やめる：systemctl disable --now paint-orbit-update.timer）
# 5分おきに GitHub の main を見て、新しければ取り込む。取り込みは専用ユーザーで行い、リポジトリの中身を root では実行しない。
# だれかが遊んでいる間は待つ
if [ "${AUTO:-0}" = 1 ]; then
cat > /usr/local/sbin/$APP-update <<UP
#!/bin/bash
set -euo pipefail
as() { runuser -u $U -- "\$@"; }
cd $DIR; as git fetch -q origin main
[ "\$(as git rev-parse HEAD)" = "\$(as git rev-parse origin/main)" ] && exit 0
NEW=\$(as git rev-parse origin/main); BAD=/run/$APP-bad; [ "\$(cat \$BAD 2>/dev/null)" = "\$NEW" ] && exit 0 # 失敗した版は二度試さない
curl -fsS -m 5 http://127.0.0.1:$PORT/health | grep -q '"players":0' || exit 0
OLD=\$(as git rev-parse HEAD); as git reset -q --hard origin/main
if as npm install --omit=dev --no-audit --no-fund --silent && as env GAME_TIME=3 npm test >/dev/null 2>&1; then
  systemctl restart $APP; sleep 3; curl -fsS -m 5 http://127.0.0.1:$PORT/health >/dev/null && { echo "更新しました"; exit 0; }
fi
echo "失敗したので前の版に戻します"; echo "\$NEW" > \$BAD; as git reset -q --hard "\$OLD"; systemctl restart $APP; exit 1
UP
chmod 755 /usr/local/sbin/$APP-update
printf '[Unit]\nDescription=PAINT ORBIT auto update\n[Service]\nType=oneshot\nExecStart=/usr/local/sbin/%s-update\n' $APP > /etc/systemd/system/$APP-update.service
printf '[Unit]\nDescription=PAINT ORBIT auto update\n[Timer]\nOnBootSec=3min\nOnUnitActiveSec=5min\n[Install]\nWantedBy=timers.target\n' > /etc/systemd/system/$APP-update.timer
systemctl daemon-reload; systemctl enable -q $APP-update.timer; systemctl restart $APP-update.timer; echo "自動更新: 入れました"
fi

say "入口（Caddy）"
for D in "$OLD" "$DOMAIN"; do
  if grep -q "^$D {" "$CF"; then echo "$D: 設定済み"; continue; fi
  # DNS がこのサーバーを向く前に足すと証明書の取得が失敗し続けるので、向いてから足す
  if ! getent ahostsv4 "$D" | grep -q "^$IP "; then echo "$D: DNS がまだ $IP を向いていないため見送り"; continue; fi
  B="$CF.bak-$(date +%Y%m%d%H%M%S)"; cp -p "$CF" "$B"
  printf '\n%s {\n\treverse_proxy host.docker.internal:%s\n}\n' "$D" "$PORT" >> "$CF"
  if docker exec "$C" caddy validate --config $IN --adapter caddyfile >/tmp/$APP-caddy.log 2>&1 && docker exec "$C" caddy reload --config $IN --adapter caddyfile >>/tmp/$APP-caddy.log 2>&1
  then echo "$D: 追加しました（元の設定: $B）"
  else cat "$B" > "$CF"; tail -5 /tmp/$APP-caddy.log; die "Caddy の設定を元に戻しました"; fi
  sleep 1
done
grep -q "^$DOMAIN {" "$CF" || DOMAIN=$OLD

say "確認"
for i in $(seq 1 20); do R=$(curl -s -m 5 "https://$DOMAIN/health" || true); [ -n "$R" ] && break; sleep 3; done
echo "PAINT ORBIT: ${R:-まだ応答なし（証明書の取得待ちの可能性）}"
for d in $(grep -oE '^[a-z0-9.-]+ \{' "$CF" | cut -d' ' -f1); do echo "$d: $(curl -s -m 8 -o /dev/null -w '%{http_code}' "https://$d/" || true)"; done
echo "アドレス: https://$DOMAIN/"
}
main "$@"; exit
