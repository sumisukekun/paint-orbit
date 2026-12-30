'use strict';
// 塗りの正本。クライアント（public/index.html の rawPaint / erase）と同じ計算をする。
const N = 384, AREA = N * N, TAU = Math.PI * 2, edge = new Float32Array(AREA);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const u = (i + .5) / N * TAU, v = (j + .5) / N * TAU, n = Math.sin(23 * u + 11 * v) * Math.sin(29 * v - 9 * u) * .5 + Math.sin(41 * v + 17 * u) * Math.sin(37 * u - 31 * v) * .5;
  edge[j * N + i] = Math.pow(1 + .22 * n, 2);
}
const PLANETS = [{ W: 300, pts: 3 }, { W: 270, pts: 2 }, { W: 240, pts: 1 }]; // W：平地の一辺（端は反対側へつながる）
class Sim {
  constructor() { this.owner = PLANETS.map(() => new Uint8Array(AREA)); this.counts = PLANETS.map(() => [AREA, 0, 0, 0, 0]); }
  paint(pi, x, z, r, team) {
    const own = this.owner[pi], cn = this.counts[pi], c = N / PLANETS[pi].W, R = r * c, R2 = R * R, X = x * c - .5, Z = z * c - .5, m = R * 1.25;
    for (let j = Math.ceil(Z - m); j <= Z + m; j++) for (let i = Math.ceil(X - m); i <= X + m; i++) {
      const k = ((j % N + N) % N) * N + (i % N + N) % N, o = own[k];
      if (o !== team && (i - X) * (i - X) + (j - Z) * (j - Z) < R2 * edge[k]) { cn[o]--; cn[team]++; own[k] = team; }
    }
  }
  erase(pi, rad) {
    const own = this.owner[pi], cn = this.counts[pi], R = rad / PLANETS[pi].W * N;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, o = own[k]; if (o && (i + .5 - N / 2) ** 2 + (j + .5 - N / 2) ** 2 < R * R) { cn[o]--; cn[0]++; own[k] = 0; } }
  }
}
module.exports = { Sim, PLANETS, AREA };
