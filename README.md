# PAINT ORBIT
丸い星をペンキで塗って占領する、最大4人のオンライン陣取りレース（ブラウザ版）。

- `public/` 画面とゲーム本体（`art.js` はキャラ・マシン・風景の造形）
- `server/server.js` 部屋分け・合図・塗りの順番付けと勝敗（保存データなし）
- `server/sim.js` 塗りの集計。`public/index.html` の `rawPaint` と同じ計算なので、片方を変えたら両方直す
- `npm install && npm start` → http://127.0.0.1:3400 ／ `npm test`

設置・更新（ConoHa VPS、root。入口は既存の Caddy）：
初回 `cd /opt && git clone https://github.com/sumisukekun/paint-orbit && bash paint-orbit/deploy/setup.sh` ／ 更新 `bash /opt/paint-orbit/deploy/setup.sh`
