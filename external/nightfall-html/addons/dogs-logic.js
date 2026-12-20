// 犬の行動（純ロジック）。コーカシアン・シェパード風の大型犬が 10 匹。家の台の上を見回り、連れて歩くと敵に噛みつく。DOM・ゲームに触らない。
// 犬 = { id, name, x, y, z, yaw, state, cd, phase, follow, u }。state: patrol（見回り）/ follow（ついてくる）/ chase（追う）
export const DOG_NAMES = ['ルーク', 'ベア', 'ハチ', 'ポチ', 'ジャック', 'レオ', 'タロ', 'コタ', 'ゴン', 'マル'];
export const DOG = { walk: 2.6, run: 9, sense: 24, bite: 1.9, gap: 0.9, hold: 3.2, snap: 55, reachY: 8, maxFollow: 2, dmgBase: 5, dmgPerLv: 0.35 };
export const biteDmg = (lv) => DOG.dmgBase + DOG.dmgPerLv * Math.max(1, lv | 0);

// 長方形の外周を一周する道（u = 0〜1）。rect は家の中心からの相対座標、inset は縁から内側へ
export function ringPoint(rect, inset, u) {
  const x0 = rect.x0 + inset, x1 = rect.x1 - inset, z0 = rect.z0 + inset, z1 = rect.z1 - inset, w = x1 - x0, d = z1 - z0, per = 2 * (w + d);
  let s = (((u % 1) + 1) % 1) * per;
  if (s < w) return { x: x0 + s, z: z0 }; s -= w;
  if (s < d) return { x: x1, z: z0 + s }; s -= d;
  if (s < w) return { x: x1 - s, z: z1 }; s -= w;
  return { x: x0, z: z1 - s };
}
export function makeDogs(rect, cx, cz, y, n = 10) {
  return Array.from({ length: n }, (_, i) => { const p = ringPoint(rect, 2.2, i / n); return { id: i, name: DOG_NAMES[i % DOG_NAMES.length], x: cx + p.x, y, z: cz + p.z, yaw: 0, state: 'patrol', cd: 0, phase: i * 1.7, follow: false, u: i / n }; });
}
// ついてくる犬を決める（最大 2 匹）。すでについてくる犬は、その順で残す
export const pickFollowers = (ids) => [...new Set((ids || []).filter((n) => Number.isInteger(n) && n >= 0 && n < 10))].slice(0, DOG.maxFollow);

const gap2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function stride(d, t, sp, dt) { const dx = t.x - d.x, dz = t.z - d.z, l = Math.hypot(dx, dz) || 1, st = Math.min(l, sp * dt); d.x += (dx / l) * st; d.z += (dz / l) * st; if (l > 0.05) d.yaw = Math.atan2(dx, dz); d.phase += sp * dt * 0.9; return l - st; }

// 1 匹を dt 秒進める。ctx = { rect, cx, cz, baseY, player:{x,y,z}, foes:[{ref,x,y,z}] }。戻り値 = 噛んだ相手（なければ null）
export function stepDog(d, dt, ctx) {
  d.cd = Math.max(0, d.cd - dt); const pl = ctx.player;
  if (d.follow && gap2(d, pl) > DOG.snap) { d.x = pl.x - Math.sin(d.yaw) * 3; d.z = pl.z - Math.cos(d.yaw) * 3; d.y = pl.y; }   // 遠く離れたら、すぐ隣へ
  // 追う相手: ついてくる犬は自分の近く、見回りの犬は家（台）の近くの敵
  const base = d.follow ? d : { x: ctx.cx, y: ctx.baseY, z: ctx.cz }, r = d.follow ? DOG.sense * 0.7 : DOG.sense;
  let tgt = null, best = r; for (const f of ctx.foes) { if (Math.abs(f.y - base.y) > DOG.reachY) continue; const l = gap2(base, f); if (l < best) { best = l; tgt = f; } }   // 高さが違う敵（台の下の街の敵など）には届かない
  if (tgt) {
    d.state = 'chase'; const left = stride(d, tgt, DOG.run, dt); d.y += (tgt.y - d.y) * Math.min(1, dt * 8);
    if (left <= DOG.bite && d.cd <= 0) { d.cd = DOG.gap; return tgt; } return null;
  }
  if (d.follow) {
    d.state = 'follow'; const back = { x: pl.x - Math.sin(d.yaw) * DOG.hold * 0.4, z: pl.z - Math.cos(d.yaw) * DOG.hold * 0.4 }, gap = gap2(d, pl);
    if (gap > DOG.hold) stride(d, back, gap > 9 ? DOG.run : DOG.walk * 1.8, dt); else d.state = 'idle'; d.y += (pl.y - d.y) * Math.min(1, dt * 6); return null;
  }
  d.state = 'patrol'; d.u += (DOG.walk * dt) / 150; const p = ringPoint(ctx.rect, 2.2, d.u), t = { x: ctx.cx + p.x, z: ctx.cz + p.z }; stride(d, t, DOG.walk, dt); d.y = ctx.baseY; return null;
}
