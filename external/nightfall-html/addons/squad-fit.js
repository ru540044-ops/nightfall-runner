// 装備を体に合わせるための採寸（three に依存しない純ロジック）。住人の形（people-shape.js の decodePerson）から、腕の関節・頭の大きさ・胴のまわりを測る。
export const TURN = Math.PI * 2;
/** d = decodePerson の結果, piv = 関節の表（people.json）→ { arms: { R, L }, hip, neck, head, knee } */
export function measure(d, piv) {
  const n = d.pos.length / 3, at = (i) => [d.pos[i * 3], d.pos[i * 3 + 1], d.pos[i * 3 + 2]], flip = ([x, y, z]) => [-x, y, z], E = flip(piv.el), far = [];
  for (let i = 0; i < n; i++) if (d.w[i * 4 + 3] > 0.9 && d.w[i * 4 + 2] < -0.5) { const p = at(i); far.push([Math.hypot(p[0] - E[0], p[1] - E[1], p[2] - E[2]), p]); }
  const top = Math.max(...far.map((f) => f[0])), palm = far.filter((f) => f[0] > top - 0.15 && f[0] < top - 0.05).map((f) => f[1]), H = [0, 1, 2].map((k) => palm.reduce((a, p) => a + p[k], 0) / palm.length), S = flip(piv.sh);
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < n; i++) if (d.k[i * 2] > 0.94) { const p = at(i); if (p[1] > piv.neck[1] + 0.13) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } }
  return { arms: { R: { S, E, H }, L: { S: piv.sh, E: piv.el, H: flip(H) } }, hip: piv.hip, knee: piv.knee, neck: piv.neck, head: { c: lo.map((v, k) => (v + hi[k]) / 2), r: lo.map((v, k) => (hi[k] - v) / 2), brow: piv.neck[1] + 0.13, top: hi[1] } };
}
/** 胴のまわりを測って、輪（下から上へ）にする。off = すき間、flare(u) = すその広がり（u: 0 = 下、1 = 上） */
export function torsoRings(d, { y0, y1, rows = 8, seg = 16, off = 0.012, flare = () => 1, maxX = 9, z0 = 0.015 }) {
  const n = d.pos.length / 3, H = (y1 - y0) / (rows - 1), R = Array.from({ length: rows }, () => new Float32Array(seg));
  for (let i = 0; i < n; i++) {
    if (Math.abs(d.w[i * 4 + 2]) > 0.45 || d.k[i * 2] > 0.3) continue; const x = d.pos[i * 3], y = d.pos[i * 3 + 1], z = d.pos[i * 3 + 2] - z0, r = Math.hypot(x, z), a = ((Math.atan2(x, z) / TURN + 1) % 1) * seg;
    for (let j = 0; j < rows; j++) if (Math.abs(y - (y0 + j * H)) < Math.max(0.05, H * 0.8)) for (const k of [Math.floor(a), Math.ceil(a)]) R[j][k % seg] = Math.max(R[j][k % seg], r);
  }
  return R.map((row, j) => { const mean = row.reduce((a, v) => a + v, 0) / (row.filter((v) => v > 0).length || 1) || 0.14, f = flare(j / (rows - 1)); return Array.from({ length: seg }, (_, k) => { const v = row[k] || mean, s = Math.max(v, ((row[(k + 1) % seg] || mean) + (row[(k + seg - 1) % seg] || mean)) / 2), a = (k / seg) * TURN, x = Math.sin(a) * (s + off) * f; return [Math.max(-maxX, Math.min(maxX, x)), y0 + j * H, z0 + Math.cos(a) * (s + off) * f]; }); });
}
