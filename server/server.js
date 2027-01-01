'use strict';
/* PAINT ORBIT オンライン対戦サーバー
 * 役割：部屋分け・合図・メッセージの順番付け・塗りの集計と勝敗。
 * 自分のマシンの動きは各端末が計算し、CPUの動きは「ホスト」の端末が計算する。 */
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const { Sim, PLANETS } = require('./sim');

const PORT = +process.env.PORT || 3400, HOST = process.env.HOST || '127.0.0.1';
const GAME = +process.env.GAME_TIME || 120, WAIT = +process.env.QUICK_WAIT || 15, HOLE_AT = +process.env.HOLE_AT || 38;
const MAX_CONN = 400, PUB = path.join(__dirname, '..', 'public');
// 起動時に読み込み、文字のファイルは圧縮しておく（更新のたびに再起動するので古くならない）
const zlib = require('zlib'), CACHE = {}, js = 'text/javascript; charset=utf-8', DAY = 86400;
for (const [n, type, age] of [['index.html', 'text/html; charset=utf-8', 0], ['art.js', js, 0], ['music.js', js, 0], ['three.min.js', js, DAY * 30], ['music.mp3', 'audio/mpeg', DAY], ['music-ios.mp3', 'audio/mpeg', DAY], ['chakra-petch-latin-700-italic.woff2', 'font/woff2', DAY * 30], ['dela-gothic-one-latin-400-normal.woff2', 'font/woff2', DAY * 30], ['LICENSES.txt', 'text/plain; charset=utf-8', DAY]]) {
  const raw = fs.readFileSync(path.join(PUB, n)), o = { raw, type, age, tag: '"' + require('crypto').createHash('sha1').update(raw).digest('hex').slice(0, 16) + '"' };
  if (/^text/.test(type)) { o.br = zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }); o.gz = zlib.gzipSync(raw, { level: 9 }); }
  CACHE['/' + n] = o; if (n === 'index.html') CACHE['/'] = o;
}
let VER = ''; try { VER = require('child_process').execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: path.join(__dirname, '..') }).toString().trim(); } catch (e) { /* git がない環境 */ }

const rooms = new Map(); let nextId = 1;
const server = http.createServer((req, res) => {
  const u = req.url.split('?')[0];
  if (u === '/health') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return res.end(JSON.stringify({ ok: true, game: 'paint-orbit', v: VER, rooms: rooms.size, players: wss.clients.size })); }
  const f = CACHE[u]; if (!f) { res.writeHead(404); return res.end('not found'); }
  const ae = String(req.headers['accept-encoding'] || ''), enc = f.br && /\bbr\b/.test(ae) ? 'br' : f.gz && /\bgzip\b/.test(ae) ? 'gz' : '';
  const h = { 'content-type': f.type, 'cache-control': f.age ? 'public, max-age=' + f.age : 'no-cache', 'x-content-type-options': 'nosniff', etag: f.tag }; if (f.br) h.vary = 'accept-encoding';
  if (req.headers['if-none-match'] === f.tag) { res.writeHead(304, h); return res.end(); }
  if (enc) h['content-encoding'] = enc === 'br' ? 'br' : 'gzip'; const b = enc ? f[enc] : f.raw; h['content-length'] = b.length; res.writeHead(200, h); res.end(req.method === 'HEAD' ? undefined : b);
});
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8192 });

const send = (c, o) => { if (c.readyState === 1 && c.bufferedAmount < 262144) c.send(typeof o === 'string' ? o : JSON.stringify(o)); };
const cast = (r, o) => { const s = JSON.stringify(o); r.players.forEach(p => send(p, s)); };
const lobby = r => cast(r, { t: 'room', code: r.code, pub: r.pub, host: r.players[0] && r.players[0].id, in: r.pub && r.startAt ? Math.max(0, Math.ceil((r.startAt - Date.now()) / 1000)) : null, players: r.players.map(p => ({ id: p.id, team: p.team, nm: p.nm || '' })) });
const owners = r => { const h = r.players[0].id, o = [0, h, h, h, h]; r.players.forEach(p => { o[p.team] = p.id; }); r.owner = o; return o; };

function makeRoom(pub, rev) {
  let code; do { code = String(1000 + Math.floor(Math.random() * 9000)); } while (rooms.has(code));
  const r = { code, pub, rev, players: [], state: 'lobby', startAt: 0, timers: [] }; rooms.set(code, r); return r;
}
const skin = v => Array.isArray(v) && v.length === 2 && v.every(n => Number.isInteger(n) && n >= 0 && n < 100) ? v : [0, 0]; // 見た目の番号 [車体, 走った跡]
function enter(c, r, team) {
  leave(c); const used = r.players.map(p => p.team);
  c.team = used.includes(team) ? [1, 2, 3, 4].find(t => !used.includes(t)) : team; // 同じキャラは1人まで
  c.room = r; r.players.push(c); if (r.pub && !r.startAt) r.startAt = Date.now() + WAIT * 1000;
  lobby(r); if (r.pub && r.players.length === 4) r.startAt = Math.min(r.startAt, Date.now() + 2000);
}
function leave(c) {
  const r = c.room; if (!r) return; c.room = null; r.players = r.players.filter(p => p !== c);
  if (!r.players.length) { r.timers.forEach(clearTimeout); rooms.delete(r.code); return; }
  if (r.state === 'play') cast(r, { t: 'own', o: owners(r), left: c.team }); else lobby(r);
}
function start(r) {
  if (r.state !== 'lobby' || !r.players.length) return;
  r.state = 'play'; r.startAt = 0; r.sim = new Sim(); r.hole = Math.floor(Math.random() * 3);
  cast(r, { t: 'go', o: owners(r), humans: r.players.map(p => p.team), sk: Object.fromEntries(r.players.map(p => [p.team, p.sk])), nm: Object.fromEntries(r.players.map(p => [p.team, p.nm || ''])), time: GAME, holeAt: HOLE_AT });
  const at = (s, f) => r.timers.push(setTimeout(() => { if (rooms.get(r.code) === r && r.sim) f(); }, s * 1000)), T0 = 3;
  r.t0 = Date.now() + T0 * 1000;
  for (let s = 5; s < GAME; s += 5) at(T0 + s, () => cast(r, { t: 'c', left: (r.t0 + GAME * 1000 - Date.now()) / 1000 }));
  const H = T0 + GAME - HOLE_AT; at(H, () => cast(r, { t: 'hole', p: r.hole }));
  for (let g = 1; g <= 16; g++) at(H + 3 + g * 0.25, () => { const rad = PLANETS[r.hole].W * .75 * g / 16; r.sim.erase(r.hole, rad); cast(r, { t: 'e', p: r.hole, rad }); });
  at(T0 + GAME, () => {
    cast(r, { t: 'end', counts: r.sim.counts }); r.sim = null; r.state = 'lobby'; r.timers.forEach(clearTimeout); r.timers = [];
    if (r.pub) { r.players.slice().forEach(p => { p.room = null; }); r.players = []; rooms.delete(r.code); } else lobby(r);
  });
}
const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi;
function game(c, m) { // 端末からの動き。不正な値は捨て、届いた順に全員へ同じ順番で配る
  const r = c.room; if (!r || r.state !== 'play') return;
  const mine = t => Number.isInteger(t) && t >= 1 && t <= 4 && r.owner[t] === c.id, out = { t: 'm', f: c.id };
  if (Array.isArray(m.k)) out.k = m.k.slice(0, 4).filter(k => Array.isArray(k) && k.length === 12 && k.every(v => num(v, -600, 600)) && mine(k[0]));
  if (Array.isArray(m.s)) {
    out.s = [];
    for (const s of m.s.slice(0, 40)) {
      if (!Array.isArray(s) || s.length !== 5 || !mine(s[0]) || !Number.isInteger(s[1]) || !num(s[1], 0, 2) || !num(s[4], 1, 17) || ![2, 3].every(i => num(s[i], 0, PLANETS[s[1]].W))) continue;
      if (c.budget <= 0) break; c.budget--; r.sim.paint(s[1], s[2], s[3], s[4], s[0]); out.s.push(s);
    }
  }
  if (Array.isArray(m.b)) out.b = m.b.slice(0, 4).filter(b => Array.isArray(b) && b.length === 8 && b.every(v => num(v, -600, 600)) && mine(b[0]) && Number.isInteger(b[1]) && num(b[1], 0, 2));
  if (Array.isArray(m.x)) out.x = m.x.slice(0, 4).filter(x => Array.isArray(x) && x.length === 2 && x.every(v => Number.isInteger(v) && v >= 0 && v < 16));
  cast(r, out);
}
wss.on('connection', c => {
  if (wss.clients.size > MAX_CONN) return c.close(1013, 'full');
  c.id = nextId++; c.alive = true; c.budget = 300; c.msgs = 0; c.on('pong', () => { c.alive = true; }); c.on('error', () => {}); c.on('close', () => leave(c));
  c.on('message', d => {
    if (++c.msgs > 60) return; let m; try { m = JSON.parse(d); } catch (e) { return; } if (!m || typeof m !== 'object') return;
    const team = [1, 2, 3, 4].includes(m.team) ? m.team : 1, rev = Number.isInteger(m.rev) ? m.rev : 0; // rev：ゲームの版。違う版どうしは景色や箱の位置が合わない
    if (m.t === 'm') return game(c, m); if (m.t === 'quick' || m.t === 'create' || m.t === 'join') { c.sk = skin(m.sk); c.nm = typeof m.nm === 'string' && /^[\w.]{1,20}$/.test(m.nm) ? m.nm : ''; }
    if (m.t === 'quick') return enter(c, [...rooms.values()].find(r => r.pub && r.rev === rev && r.state === 'lobby' && r.players.length < 4 && r !== c.room) || makeRoom(true, rev), team);
    if (m.t === 'create') return enter(c, makeRoom(false, rev), team);
    if (m.t === 'join') { const r = rooms.get(String(m.code)); if (++c.tries > 20) return c.close();
      if (!r || r.pub) return send(c, { t: 'err', c: 'none', m: 'その番号の部屋が見つかりません' }); if (r.rev !== rev) return send(c, { t: 'err', c: 'ver', m: 'ゲームの版が違います' }); if (r.state !== 'lobby') return send(c, { t: 'err', c: 'busy', m: '試合中です。終わるまで待ってください' }); if (r.players.length >= 4) return send(c, { t: 'err', c: 'full', m: '満員です' }); return enter(c, r, team); }
    if (m.t === 'start') { const r = c.room; if (r && !r.pub && r.players[0] === c) start(r); return; }
    if (m.t === 'leave') return leave(c);
  });
  c.tries = 0; send(c, { t: 'hi', id: c.id });
});
setInterval(() => { wss.clients.forEach(c => { c.msgs = 0; c.budget = Math.min(500, c.budget + 260); });
  rooms.forEach(r => { if (r.pub && r.state === 'lobby' && r.startAt) { if (Date.now() >= r.startAt) start(r); else lobby(r); } }); }, 1000).unref();
setInterval(() => wss.clients.forEach(c => { if (!c.alive) return c.terminate(); c.alive = false; c.ping(); }), 15000).unref();
server.listen(PORT, HOST, () => console.log(`PAINT ORBIT 起動 http://${HOST}:${PORT}`));
