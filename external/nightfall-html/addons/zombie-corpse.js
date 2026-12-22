// 敵の死に方。倒れる（topple）・腕や頭が取れる（dismember）・ばらばら（explode）の動きだけを計算する。描くのは zombie-view.js。
// 強さ・消えるまでの時間（10 秒）は、元のゲームと同じ。
export const LIFE = 10, FADE = 8.5, MAX = 14, G = 16;
const JOINTS = [0, 1, 2, 3, 4, 5];   // 0 胴 1 頭 2 右腕 3 右脚 4 左腕 5 左脚
/** 分かれる部位の組。lost = もう取れている部位 */
export function split(kind, phase, lost, has) {
  const free = (g) => has(g) && !(lost && lost[g]); if (kind === 'explode') return JOINTS.filter(free).map((g) => [g]);
  if (kind !== 'dismember') return [JOINTS.filter(free)];
  const off = [1, phase % 2 < 1 ? 2 : 4].filter(free); return [JOINTS.filter((g) => free(g) && !off.includes(g)), ...off.map((g) => [g])];
}
const mask = (keep) => JOINTS.reduce((m, g) => m + (keep.includes(g) ? 0 : 2 ** g), 0);
/** 組 → 動く物。mid(g) = 部位の中心（世界の座標） */
export function makePieces({ groups, kind, feet, dir, force, mid, rnd = Math.random }) {
  return groups.filter((q) => q.length).map((keep) => {
    const body = keep.length > 1, r = () => rnd() - 0.5, k = kind === 'explode' ? 1 : 0.45, f = Math.min(5, force * 0.4), o = body ? { ...feet } : mid(keep[0]);
    const v = body ? { x: dir.x * f, y: 0, z: dir.z * f } : { x: dir.x * (2 + force * 0.3) + r() * 7 * k, y: 3 + rnd() * 3.5, z: dir.z * (2 + force * 0.3) + r() * 7 * k };
    return { body, from: { ...o }, p: { ...o }, v, mask: mask(keep), only: body ? 0 : keep[0] + 1, angle: 0, spin: body ? 0.6 + force * 0.12 : 0, axis: { x: dir.z, z: -dir.x }, w: { x: r(), y: r(), z: r(), s: 15 }, turn: [0, 0, 0, 1], rest: false };
  });
}
/** 小さな回転（軸 × 角度）を今の向き（四元数）に掛ける */
export function spin(q, x, y, z, a) {
  const s = Math.sin(a / 2), c = Math.cos(a / 2), [X, Y, Z, W] = q, l = Math.hypot(x, y, z) || 1, ax = (x / l) * s, ay = (y / l) * s, az = (z / l) * s;
  q[0] = c * X + ax * W + ay * Z - az * Y; q[1] = c * Y + ay * W + az * X - ax * Z; q[2] = c * Z + az * W + ax * Y - ay * X; q[3] = c * W - ax * X - ay * Y - az * Z; return q;
}
/** 1 フレーム進める。splash(p, 大きさ) = 地面に落ちた血 */
export function stepCorpse(c, dt, splash = () => {}, rnd = Math.random) {
  c.age += dt; if (c.age > LIFE) return false;
  for (const q of c.pieces) {
    if (q.body) {
      if (q.angle < 1.52) { q.spin += dt * 9 * Math.max(0.12, Math.sin(q.angle + 0.1)); q.angle += q.spin * dt; if (q.angle >= 1.52) { const hard = q.spin > 2.2; q.angle = hard ? 1.5 : 1.52; q.spin *= hard ? -0.22 : 0; } }
      const e = Math.exp(-4 * dt); q.p.x += q.v.x * dt; q.p.z += q.v.z * dt; q.v.x *= e; q.v.z *= e; q.p.y = c.floor + Math.sin(q.angle) * 0.13;
    } else if (!q.rest) {
      q.v.y -= G * dt; q.p.x += q.v.x * dt; q.p.y += q.v.y * dt; q.p.z += q.v.z * dt; if (q.w.s > 0.01) spin(q.turn, q.w.x, q.w.y, q.w.z, q.w.s * dt);
      if (q.p.y < c.floor + 0.1) {
        q.p.y = c.floor + 0.1; if (q.v.y < -4.5 && c.age < 2 && rnd() < 0.5) splash({ x: q.p.x, y: c.floor, z: q.p.z }, 0.4 + rnd() * 0.5);
        q.v.y *= -0.32; q.v.x *= 0.62; q.v.z *= 0.62; q.w.s *= 0.5; if (Math.abs(q.v.y) < 0.6 && Math.hypot(q.v.x, q.v.z) < 1) q.rest = true;
      }
    }
  }
  return true;
}
export const fadeOf = (age) => Math.max(0, age - FADE) / (LIFE - FADE);
