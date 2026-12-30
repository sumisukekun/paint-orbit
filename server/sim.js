'use strict';
// 塗りの正本。クライアント（public/index.html の rawPaint / erase）と同じ計算をする。
const TW = 512, TH = 256;
const cosLon = new Float32Array(TW), sinLon = new Float32Array(TW), cosLat = new Float32Array(TH), sinLat = new Float32Array(TH), edge = new Float32Array(TW * TH);
let AREA = 0;
for (let i = 0; i < TW; i++) { const a = (i + 0.5) / TW * 2 * Math.PI - Math.PI; cosLon[i] = Math.cos(a); sinLon[i] = Math.sin(a); }
for (let j = 0; j < TH; j++) { const a = ((j + 0.5) / TH - 0.5) * Math.PI; cosLat[j] = Math.cos(a); sinLat[j] = Math.sin(a); AREA += cosLat[j] * TW; }
for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
  const x = cosLat[j] * cosLon[i], y = sinLat[j], z = cosLat[j] * sinLon[i];
  const n = Math.sin(x * 31 + y * 17) * Math.sin(y * 37 - z * 13) * 0.5 + Math.sin(z * 53 + x * 29) * Math.sin(x * 47 - y * 41) * 0.5;
  edge[j * TW + i] = Math.pow(1 + 0.22 * n, 2);
}
const PLANETS = [{ R: 85, pts: 3, c: [0, 0, 0] }, { R: 77, pts: 2, c: [214, 44, -60] }, { R: 69, pts: 1, c: [50, -28, -214] }];
const HOLE_DIR = PLANETS.map((p, i) => {
  const d = [0, 0, 0]; PLANETS.forEach((q, j) => { if (i !== j) for (let k = 0; k < 3; k++) d[k] += p.c[k] - q.c[k]; });
  const l = Math.hypot(...d); return d.map(v => v / l);
});
class Sim {
  constructor() { this.owner = PLANETS.map(() => new Uint8Array(TW * TH)); this.counts = PLANETS.map(() => [AREA, 0, 0, 0, 0]); }
  paint(pi, n, r, team) {
    const o = this.owner[pi], cn = this.counts[pi], a = r / PLANETS[pi].R, am = a * 1.25, a2 = a * a;
    const lat = Math.asin(Math.max(-1, Math.min(1, n[1]))), lon = Math.atan2(n[2], n[0]);
    const j0 = Math.max(0, Math.floor(((lat - am) / Math.PI + 0.5) * TH)), j1 = Math.min(TH - 1, Math.ceil(((lat + am) / Math.PI + 0.5) * TH));
    const pole = Math.abs(lat) + am >= 1.55;
    const hw = pole ? TW / 2 : Math.min(TW / 2, Math.ceil(Math.asin(Math.min(1, Math.sin(am) / Math.cos(lat))) / 6.2831853 * TW) + 1);
    const ic = Math.floor((lon / 6.2831853 + 0.5) * TW);
    for (let j = j0; j <= j1; j++) { const cy = cosLat[j], yy = n[1] * sinLat[j];
      for (let q = -hw; q < hw; q++) { const i = (ic + q + TW) % TW, k = j * TW + i;
        if (o[k] !== team && 2 - 2 * (yy + cy * (n[0] * cosLon[i] + n[2] * sinLon[i])) < a2 * edge[k]) { cn[o[k]] -= cy; cn[team] += cy; o[k] = team; } } }
  }
  erase(pi, lim) {
    const o = this.owner[pi], cn = this.counts[pi], d = HOLE_DIR[pi];
    for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const k = j * TW + i, t = o[k];
      if (t && d[1] * sinLat[j] + cosLat[j] * (d[0] * cosLon[i] + d[2] * sinLon[i]) > lim) { cn[t] -= cosLat[j]; cn[0] += cosLat[j]; o[k] = 0; } }
  }
}
module.exports = { Sim, PLANETS, AREA };
