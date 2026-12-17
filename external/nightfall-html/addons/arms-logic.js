// 管理者限定アイテムの純ロジック（描画・DOM に触れない。Node で単体テストできる）
export const ARMS = Object.freeze({
  rod: { range: 70, bossFrac: 0.5, kill: 1e7 },
  nuke: { radius: 60, delay: 3, aim: 48, kill: 1e7 },
  jet: { cool: 45, secs: 3.2, span: 130, alt: 38, gun: 14, gunR: 10, gunGap: 0.12, bombAt: 0.55, bomb: 120, bombR: 14 },
  tank: { life: 60, shell: 40, splash: 20, splashR: 5, gap: 1.3, range: 45, speed: 8 },
  watch: { secs: 10, cool: 30 },
  wallet: { screws: 10000 },
  boots: { speed: 3, jump: 1.41 },
});

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const alive = (a) => !!a && !a.dead && !a.gone;
// ボス級: 元のゲームの boss 印・ライネル・HP が大きい敵
export const isBoss = (a) => !!a.boss || a.type === 'lynel' || (a.full || 0) >= 100;

// 神の杖: 範囲内の敵を即死。ボス級は最大 HP の割合だけ削る（倒しきらない）
export function rodPlan(agents, p, cfg = ARMS.rod) {
  const out = [];
  for (const a of agents) {
    if (!alive(a) || flat(a.p, p) > cfg.range) continue;
    const boss = isBoss(a);
    out.push({ a, boss, dmg: boss ? Math.min(Math.round(a.full * cfg.bossFrac), Math.max(0, a.hp - 1)) : cfg.kill });
  }
  return out;
}
// 核ミサイル: 着弾点の半径内の敵を全滅（安全地帯の中の敵は除く）
export function nukePlan(agents, c, safeAt, cfg = ARMS.nuke) {
  return agents.filter((a) => alive(a) && flat(a.p, c) <= cfg.radius && !(safeAt && safeAt(a.p)));
}
// 狙う地点: プレイヤーの向き（yaw）の前方 dist m
export const aimPoint = (p, yaw, dist) => ({ x: p.x - Math.sin(yaw) * dist, y: p.y, z: p.z - Math.cos(yaw) * dist });
// 戦闘機: 進行度 u(0〜1) での位置。プレイヤーの後方から前方へ直線で抜ける
export function jetAt(origin, yaw, u, cfg = ARMS.jet) {
  const dx = -Math.sin(yaw), dz = -Math.cos(yaw), d = (u * 2 - 1) * cfg.span;
  return { x: origin.x + dx * d, y: origin.y + cfg.alt, z: origin.z + dz * d };
}
export const hitsWithin = (agents, c, r) => agents.filter((a) => alive(a) && flat(a.p, c) <= r);
// 戦車: 最も近い生きた敵（射程内、安全地帯の外）
export function nearestTarget(agents, p, range, safeAt) {
  let best = null, bd = range;
  for (const a of agents) { if (!alive(a)) continue; const d = flat(a.p, p); if (d < bd && !(safeAt && safeAt(a.p))) { bd = d; best = a; } }
  return best;
}
// 戦車の定位置: プレイヤーの右後ろ
export const tankSlot = (p, yaw) => ({ x: p.x + Math.cos(yaw) * 3.2 + Math.sin(yaw) * 2.4, z: p.z - Math.sin(yaw) * 3.2 + Math.cos(yaw) * 2.4 });
export function stepToward(cur, goal, maxStep) {
  const dx = goal.x - cur.x, dz = goal.z - cur.z, d = Math.hypot(dx, dz);
  return d <= maxStep || d === 0 ? { x: goal.x, z: goal.z } : { x: cur.x + (dx / d) * maxStep, z: cur.z + (dz / d) * maxStep };
}
// 管理者限定の持ち物の効果。持ち物に入っている種類の集合から、パッシブ効果の強さを返す
export function passives(types) {
  const has = (t) => types.includes(t);
  return { god: has('amulet'), stamina: has('amulet'), speed: has('boots') ? ARMS.boots.speed : 1, jump: has('boots') ? ARMS.boots.jump : 1, noFall: has('boots') };
}
// 使用間隔の管理（ゲーム内時間）
export function createCooldowns() {
  const until = {}; let now = 0;
  return { tick(dt) { now += dt; }, ready: (k) => (until[k] || 0) <= now, left: (k) => Math.max(0, Math.ceil((until[k] || 0) - now)), set(k, s) { until[k] = now + s; }, now: () => now };
}
