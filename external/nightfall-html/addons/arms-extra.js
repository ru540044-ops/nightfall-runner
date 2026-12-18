// 管理者限定アイテム（追加 6 種）の純ロジック。DOM・three には触れない
// 全体回復の杖 / 分身の護符 / 重力球 / 天候操作の笛 / 縄の無限束 / 全知の眼鏡
import { alive, isBoss, stepToward } from './arms-logic.js';

export const KEYS2 = ['healrod', 'decoy', 'gravorb', 'whistle', 'ropes', 'lens'];
export const ARMS2 = Object.freeze({
  healrod: { cool: 20, regenSecs: 8 },
  decoy: { secs: 20, cool: 45, range: 50, speed: 3.6, hold: 2.2 },
  gravity: { secs: 4, cool: 25, radius: 16, pull: 7, aim: 22, dmg: 60, bossFrac: 0.12 },
  whistle: { cool: 60, secs: 120 },
  lens: { secs: 30, cool: 20, range: 90 },
});
const flat2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// 分身: 範囲内の雑魚を、分身の位置へ歩かせる（ボス級は釣られない）。保持距離の内側は動かさない
export function decoyMoves(agents, c, dt, cfg = ARMS2.decoy) {
  const out = [];
  for (const a of agents) {
    if (!alive(a) || isBoss(a)) continue;
    const d = flat2(a.p, c); if (d > cfg.range || d <= cfg.hold) continue;
    const s = stepToward(a.p, c, cfg.speed * dt); out.push({ a, x: s.x, z: s.z });
  }
  return out;
}
// 重力球: 範囲内の敵（ボス級も）を中心へ引く
export function gravityPull(agents, c, dt, cfg = ARMS2.gravity) {
  const out = [];
  for (const a of agents) {
    if (!alive(a) || flat2(a.p, c) > cfg.radius) continue;
    const s = stepToward(a.p, c, cfg.pull * dt); out.push({ a, x: s.x, z: s.z });
  }
  return out;
}
// 重力球の最後の爆発: 雑魚は一定ダメージ、ボス級は最大体力の一部
export function gravityBlast(agents, c, cfg = ARMS2.gravity) {
  return agents.filter((a) => alive(a) && flat2(a.p, c) <= cfg.radius)
    .map((a) => ({ a, dmg: isBoss(a) ? Math.round((a.full || a.hp) * cfg.bossFrac) : cfg.dmg }));
}
// 方角（北は -z、東は +x）
const DIRS = ['東', '南東', '南', '南西', '西', '北西', '北', '北東'];
export function dirName(dx, dz) { const a = Math.atan2(dz, dx); return DIRS[(Math.round(a / (Math.PI / 4)) + 8) % 8]; }
// 全知の眼鏡: 周りの敵の種類別の数と、いちばん近いボス級
export function scanSummary(agents, p, range = ARMS2.lens.range) {
  const byType = {}; let total = 0, boss = null, bd = Infinity;
  for (const a of agents) {
    if (!alive(a)) continue; const d = flat2(a.p, p); if (d > range) continue;
    byType[a.type] = (byType[a.type] || 0) + 1; total += 1;
    if (isBoss(a) && d < bd) { bd = d; boss = { type: a.type, dir: dirName(a.p.x - p.x, a.p.z - p.z), dist: Math.round(d) }; }
  }
  return { total, byType, boss };
}
// 天候の笛: いま夜なら昼（12 時）、昼なら夜（0 時）にする
export const whistleHour = (isNight) => (isNight ? 12 : 0);
// 持っているだけで効くもの
export const passives2 = (types) => ({ infRope: types.includes('ropes') });
