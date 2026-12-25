// 本物の街で「歩道の上の点」「車を止める所」を選ぶ（純ロジック）。近い所は足もとの升目（kind）で、遠い所は方角だけで決める
const WALK = 2, ROAD = 1;
const T = [0, 0, 0, 0, 0];
/** (x, z) に近い、道ばたの歩道の点（まだ読んでいない遠い所でも、道のつながりから分かる）。無ければ null */
export function streetSide(land, rnd, x, z) {
  const S = land.streets, N = S?.N, e = N && S.way.edgeAt(x, z, 0, 'foot', 90); if (!e || N.up[e.e]) return null; const h = e.e * 2, L = N.len[e.e], a = N.side[h], b = N.side[h + 1], g = a > 0 && (b <= 0 || rnd() < 0.5) ? 1 : b > 0 ? -1 : 0; if (!g || L < 16) return null; const c = Math.max(N.cut[h], N.cut[h + 1], 4) + 2, s = Math.max(Math.min(c, L / 2), Math.min(Math.max(L - c, L / 2), e.s));
  N.at(h, s, (g > 0 ? a : b) * g, T); const k = land.kind(T[0], T[1]); return k === WALK || k < 0 ? { x: T[0], z: T[1] } : null;
}
/** (x, z) のまわり r0〜r1 m の、歩道の点 */
export function walkAround(land, rnd, x, z, r0, r1) {
  let last = null; const b = land.bounds; for (let k = 0; k < 160; k++) { const a = rnd() * 6.28319, r = r0 + rnd() * (r1 - r0), u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (u < b.x0 + 60 || u > b.x1 - 60 || v < b.z0 + 60 || v > b.z1 - 60) continue; const q = land.kind(u, v); if (q === WALK) return { x: u, z: v }; if (q < 0) { const w = streetSide(land, rnd, u, v), d = w && Math.hypot(w.x - x, w.z - z); if (w && d > r0 * 0.8 && d < r1 * 1.1) return w; last ||= w || { x: u, z: v }; } } return last || { x, z };
}
/** (x, z) に近い歩道。無ければその点のまま */
export function walkNear(land, x, z, far = 60) { if (land.kind(x, z) === WALK) return { x, z }; for (let r = 1; r < far; r += 1) for (let a = 0, n = Math.ceil(r * 3); a < n; a++) { const u = x + Math.cos((a / n) * 6.28319) * r, v = z + Math.sin((a / n) * 6.28319) * r; if (land.kind(u, v) === WALK) return { x: u, z: v }; } return { x, z }; }
/** 道の向き [rad]。(x, z) から、いちばん長く車道が続く向き */
export function roadYaw(land, x, z) { let best = 0, m = -1; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI, s = Math.sin(a), c = Math.cos(a); let n = 0; for (const e of [-1, 1]) for (let t = 1.5; t < 24; t += 1.5) { if (land.kind(x + s * t * e, z + c * t * e) !== ROAD) break; n++; } if (n > m) { m = n; best = a; } } return best; }
/** 車を置ける、車道の点 [x, z, yaw]。歩道から 1.6 m くらいの所 */
export function kerbNear(land, x, z) {
  for (let r = 3; r < 60; r += 1.5) for (let a = 0, n = Math.ceil(r * 1.6); a < n; a++) { const u = x + Math.cos((a / n) * 6.28319) * r, v = z + Math.sin((a / n) * 6.28319) * r; if (land.kind(u, v) !== ROAD) continue; const w = roadYaw(land, u, v), c = Math.cos(w), s = Math.sin(w); let ok = true; for (const [f, g] of [[2.4, 0.95], [2.4, -0.95], [-2.4, 0.95], [-2.4, -0.95], [0, 1.2], [0, -1.2]]) if (land.kind(u + s * f + c * g, v + c * f - s * g) !== ROAD) { ok = false; break; } if (ok) return [u, v, w]; }
  return null;
}
/** (x, z) に近い、車で通れる道のまん中（タイムアタックの輪。遠い所でも使える） */
export function streetMid(land, x, z) { const S = land.streets, e = S?.way.edgeAt(x, z, 0, 'law', 120); if (!e || S.N.up[e.e]) return null; S.N.at(e.e * 2, Math.max(Math.min(12, S.N.len[e.e] / 2), Math.min(Math.max(S.N.len[e.e] - 12, S.N.len[e.e] / 2), e.s)), 0, T); return { x: T[0], z: T[1] }; }
/** (x, z) に近い車道（店の窓から見る外の景色に使う） */
export function roadNear(land, x, z) { for (let r = 2; r < 50; r += 1.5) for (let a = 0, n = Math.ceil(r * 1.6); a < n; a++) { const u = x + Math.cos((a / n) * 6.28319) * r, v = z + Math.sin((a / n) * 6.28319) * r; if (land.kind(u, v) === ROAD) return { x: u, z: v }; } return { x, z }; }
