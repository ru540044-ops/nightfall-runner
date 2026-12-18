// 縄で縛る・吐かせる。純ロジック: ゲーム本体・DOM を触らない。対象は感染者だけ。
import { INFECTED } from './dismember-logic.js';
export const ROPE_KEY = 'nr-rope', ROPE_CAP = 20, ROPE_PRICE = 30;
export const bindable = (a) => !!a && INFECTED.has(a.type) && !a.dead && !a.gone && !a.boss && !a.bound;
const SEC = { walker: 11, crawler: 11, ripper: 9, armored: 12, screamer: 9, spitter: 10, leaper: 8, shadow: 7, runner: 8 };
export const bindSeconds = (type) => Math.max(5, Math.min(14, SEC[type] || 8));
export const createBind = (agent, now = 0) => ({ agent, left: bindSeconds(agent.type), gauge: 0, full: Math.max(1, agent.full || 10), t0: now });
// 殴るほど進む。電撃と炎は効きが良い。小さな一撃でも少しは進む（8〜40 の範囲）
export function hitGauge(b, { dmg = 0, zap = false, fire = false } = {}) {
  const add = Math.max(8, Math.min(40, (dmg / b.full) * 100 * (zap ? 1.6 : fire ? 1.4 : 1)));
  b.gauge = Math.min(100, b.gauge + add);
  return { gauge: b.gauge, done: b.gauge >= 100 };
}
export function tickBind(b, dt) { b.left -= dt; return b.left <= 0 ? 'snap' : 'ok'; }
export const outcome = (rng = Math.random) => (rng() < 0.6 ? 'die' : 'rage');
const HINTS = ['この先の集落に、物資が余っているらしい。', '夜は屋上より、路地の暗がりのほうが危ない。', '地下の入口は、集落の東側にある。', '大きな敵は、赤い線が見えたら横へ避けること。', 'UV の光の中なら、感染が少し戻る。'];
export function reward(rng = Math.random, lv = 1) {
  return { screws: Math.max(1, Math.round((30 + lv * 6) * (0.8 + rng() * 0.4))), exp: Math.round(8 + lv * 1.5), hint: HINTS[Math.min(HINTS.length - 1, Math.floor(rng() * HINTS.length))] };
}
export function ropeCount(st) {
  try { const n = parseInt(st.getItem(ROPE_KEY), 10); return Number.isFinite(n) ? Math.max(0, Math.min(ROPE_CAP, n)) : 0; } catch { return 0; }
}
const put = (st, n) => { try { st.setItem(ROPE_KEY, String(n)); } catch { /* 保存失敗は無視 */ } return n; };
export const addRope = (st, n = 1) => put(st, Math.min(ROPE_CAP, ropeCount(st) + n));
export function useRope(st) { const n = ropeCount(st); if (n <= 0) return false; put(st, n - 1); return true; }
// 正面（元ゲームは (-sin yaw, -cos yaw)）にいる、一番近い縛れる敵
export function nearestBindable(list, p, yaw, reach = 2.6) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw); let best = null, bd = Infinity;
  for (const a of list) {
    if (!bindable(a)) continue;
    const dx = a.p.x - p.x, dz = a.p.z - p.z, d = Math.hypot(dx, dz);
    if (d > reach || Math.abs(a.p.y - p.y) > 2) continue;
    if (d > 0.01 && (dx * fx + dz * fz) / d < 0.3) continue;
    if (d < bd) { bd = d; best = a; }
  }
  return best;
}
