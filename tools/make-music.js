// 曲（public/music.js）を音声ファイルにする：node tools/make-music.js && ffmpeg が必要
// 前後に少し余分を付け、再生側で「ちょうど1周分」をくり返すので、つなぎ目が出ない
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const { l, r, sr } = require('../public/music.js').render(), n = l.length, P = Math.round(sr * .15), M = n + P + Math.round(sr * .5), b = Buffer.alloc(M * 8);
for (let i = 0; i < M; i++) { const k = ((i - P) % n + n) % n; b.writeFloatLE(l[k], i * 8); b.writeFloatLE(r[k], i * 8 + 4); }
const raw = path.join(require('os').tmpdir(), 'po-music.raw'); fs.writeFileSync(raw, b);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(sr), '-ac', '2', '-i', raw, '-ar', '44100', '-b:a', '128k', path.join(__dirname, '../public/music.mp3')]); fs.unlinkSync(raw);
console.log('1周', n / sr, '秒');
