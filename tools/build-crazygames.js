// CrazyGames 提出用の一式を dist/crazygames に作る：node tools/build-crazygames.js
// 部品はすべて中に入れる。外に出る通信は、CrazyGames の SDK とオンライン対戦のサーバーだけ
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), O = path.join(R, 'dist/crazygames');
fs.rmSync(O, { recursive: true, force: true }); fs.mkdirSync(O, { recursive: true });
let h = fs.readFileSync(path.join(R, 'public/index.html'), 'utf8');
const sub = (re, to) => { if (!re.test(h)) throw new Error('見つからない: ' + re); h = h.replace(re, to); };
sub(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis[^>]*>/, `<style>@font-face{font-family:"Chakra Petch";font-style:italic;font-weight:700;src:url(chakra-petch-latin-700-italic.woff2) format("woff2")}@font-face{font-family:"Dela Gothic One";src:url(dela-gothic-one-latin-400-normal.woff2) format("woff2")}</style>
<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>
<script>window.PO_WS='wss://orbit.businessmaker.net/ws'</script>`);
h = h.replace(/<link rel="preconnect"[^>]*>\s*/g, '');
sub(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js/, 'three.min.js');
sub(/<html lang="ja"/, '<html lang="en"');
fs.writeFileSync(path.join(O, 'index.html'), h);
for (const f of ['art.js', 'music.js', 'music.mp3']) fs.copyFileSync(path.join(R, 'public', f), path.join(O, f));
for (const f of fs.readdirSync(path.join(R, 'vendor'))) fs.copyFileSync(path.join(R, 'vendor', f), path.join(O, f));
const ext = [...h.matchAll(/(?:https?|wss?):\/\/[^"'\s)<]+/g)].map(m => m[0]); console.log('外部アドレス', [...new Set(ext)]);
let t = 0; fs.readdirSync(O).forEach(f => { t += fs.statSync(path.join(O, f)).size; }); console.log('合計', (t / 1048576).toFixed(2), 'MB');
