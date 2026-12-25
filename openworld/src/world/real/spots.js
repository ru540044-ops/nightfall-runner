// 本物の街で「歩道の上の点」「車を止める所」を選ぶ（純ロジック）。近い所は足もとの升目（kind）で、遠い所は方角だけで決める
const WALK = 2, ROAD = 1;
/** (x, z) のまわり r0〜r1 m の、歩道の点 */
export function walkAround(land, rnd, x, z, r0, r1) {
  let last = null; const b = land.bounds; for (let k = 0; k < 160; k++) { const a = rnd() * 6.28319, r = r0 + rnd() * (r1 - r0), u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (u < b.x0 + 60 || u > b.x1 - 60 || v < b.z0 + 60 || v > b.z1 - 60) continue; const q = land.kind(u, v); if (q === WALK) return { x: u, z: v }; if (q < 0 && !last) last = { x: u, z: v }; } return last || { x, z };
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
/** (x, z) に近い車道（店の窓から見る外の景色に使う） */
export function roadNear(land, x, z) { for (let r = 2; r < 50; r += 1.5) for (let a = 0, n = Math.ceil(r * 1.6); a < n; a++) { const u = x + Math.cos((a / n) * 6.28319) * r, v = z + Math.sin((a / n) * 6.28319) * r; if (land.kind(u, v) === ROAD) return { x: u, z: v }; } return { x, z }; }
