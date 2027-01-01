'use strict';
const { spawn } = require('child_process'), WebSocket = require('ws'), assert = require('assert'), http = require('http');
const PORT = 3911, wait = ms => new Promise(r => setTimeout(r, ms));
const sv = spawn(process.execPath, ['server/server.js'], { env: { ...process.env, PORT, GAME_TIME: 6, HOLE_AT: 5, QUICK_WAIT: 2 }, stdio: 'inherit' });
function cl() { const w = new WebSocket(`ws://127.0.0.1:${PORT}/ws`), c = { w, log: [], tx: o => w.send(JSON.stringify(o)), find: t => c.log.filter(m => m.t === t) }; w.on('message', d => c.log.push(JSON.parse(d))); return new Promise(r => w.on('open', () => setTimeout(() => r(c), 80))); }
(async () => {
  await wait(1500);
  const a = await cl(), b = await cl(), x = await cl();
  a.tx({ t: 'create', team: 1 }); await wait(80); const code = a.find('room')[0].code;
  b.tx({ t: 'join', code, team: 1, nm: 'Cool.Cat_7' }); await wait(80); assert.strictEqual(a.find('room').pop().players[1].nm, 'Cool.Cat_7', '名前が相手に届く');
  assert.deepStrictEqual(a.find('room').pop().players.map(p => p.team), [1, 2], '同じキャラは空きへずれる');
  x.tx({ t: 'join', code: '0000', team: 1, nm: '<b>x</b>' }); await wait(80); assert(x.find('err').length === 1);
  x.tx({ t: 'join', code, team: 1, rev: 9 }); await wait(80); assert.strictEqual(x.find('err').pop().c, 'ver', '版が違うと入れない');
  b.tx({ t: 'start' }); await wait(80); assert(!a.find('go').length, 'ホスト以外は開始できない');
  a.tx({ t: 'start' }); await wait(80); assert(a.find('go').length && b.find('go').length); assert.strictEqual(a.find('go')[0].nm[2], 'Cool.Cat_7');
  const s = (t, z) => [t, 0, 20, z * 20, 9];
  a.tx({ t: 'm', s: [s(1, 1)] }); await wait(40); b.tx({ t: 'm', s: [s(2, 1), s(1, 1), [2, 0, 500, 0, 9], [2, 9, 0, 0, 9]] }); b.w.send('{bad'); await wait(80);
  const sa = a.find('m').flatMap(m => m.s || []), sb = b.find('m').flatMap(m => m.s || []);
  assert.deepStrictEqual(sa, sb, '全員に同じ順番で届く'); assert.strictEqual(sa.length, 2, '他人の塗り・不正値は捨てる');
  // あいさつ直後の相手探し
  x.tx({ t: 'quick', team: 3 }); await wait(3500); assert(x.find('go').length, '15秒待ちの後CPU入りで開始'); x.w.close();
  await wait(6000); const e = a.find('end')[0]; assert(e && JSON.stringify(e) === JSON.stringify(b.find('end')[0])); assert(e.counts[0][2] >= 0);
  assert(a.find('hole').length === 1 && a.find('e').length > 3);
  a.tx({ t: 'start' }); await wait(100); assert(a.find('go').length === 2, '同じ部屋で再戦'); a.w.close(); await wait(120);
  const o = b.find('own').pop(); assert(o && o.left === 1 && new Set(o.o.slice(1)).size === 1, 'ホストが抜けたら引きつぐ'); b.w.close(); await wait(150);
  const h = await new Promise(r => http.get(`http://127.0.0.1:${PORT}/health`, q => { let d = ''; q.on('data', c => d += c); q.on('end', () => r(JSON.parse(d))); })); assert.strictEqual(h.rooms, 0, '空き部屋は消える');
  console.log('サーバーテスト OK'); sv.kill(); process.exit(0);
})().catch(e => { console.error(e); sv.kill(); process.exit(1); });
