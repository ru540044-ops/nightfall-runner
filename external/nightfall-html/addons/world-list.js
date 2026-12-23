// 国（マップ）の表（純ロジック）。どの国にいるかは、いつも「x の位置」だけで決まる（別の状態を持たないので、ずれない）。
// 日本は今の街のずっと東に、同じマス目（1 マス 24 × 26 m）で置く。今の街のマスは 1 つも使わない。
import { BOUNDS, CX, CZ } from './city-bounds.js';

export const SPLIT_X = 2316;   // これより東が日本。どちらの国からも、歩いては届かない
const area = (i0, i1, j0, j1) => ({ i0, i1, j0, j1, x0: i0 * CX - 12, x1: i1 * CX + 12, z0: j0 * CZ - 13, z1: j1 * CZ + 13 });
export const JP = { id: 'jp', name: '日本', en: 'JAPAN', ...area(110, 233, -57, 56) };
export const WORLDS = [{ id: 'home', name: '第4セクター', en: 'SECTOR 4', ...BOUNDS }, JP];
export const worldAt = (x) => (x > SPLIT_X ? 'jp' : 'home');
/** その場所がある国の、外へ出られない範囲 */
export const boxAt = (x) => (x > SPLIT_X ? JP : BOUNDS);
/** 区画（2 × 2 マス）(n, t) が、どれかの国の中か。home は今までの式と同じ */
export const chunkIn = (n, t, zl, kl) => (Math.abs(n * 2 + 0.5) <= zl + 0.5 && Math.abs(t * 2 + 0.5) <= kl + 0.5) || isJpChunk(n, t);
export const isJpChunk = (n, t) => n * 2 + 1 >= JP.i0 && n * 2 <= JP.i1 && t * 2 + 1 >= JP.j0 && t * 2 <= JP.j1;
export const FARE = 5000;   // 飛行機代（yen）。自分のジェットがあれば無料
/** 飛行機に乗れるか。{ ok, msg, cost } */
export function boardable({ to, at, deep, chased, driving, jet, yen, free = false }) {
  const w = WORLDS.find((q) => q.id === to); if (!w) return { ok: false, msg: 'その行き先はありません' };
  if (to === at) return { ok: false, msg: `もう${w.name}にいます` }; if (deep) return { ok: false, msg: '地下からは行けません' };
  if (free) return { ok: true, cost: 0 }; if (chased) return { ok: false, msg: '追われている間は、飛行機に乗れません' }; if (driving) return { ok: false, msg: '乗り物から降りてください' };
  const cost = jet ? 0 : FARE; return yen < cost ? { ok: false, msg: `yen が足りません（切符は ¥${FARE.toLocaleString('en-US')}）` } : { ok: true, cost };
}
/** 倒れた後に起きる拠点。pads = 全部の拠点・last = 最後に寄った拠点の番号（-1 = まだ無い）・from = 倒れた場所（null = 最初からやり直し）。null = 出発点 */
export function reviveAt(pads, last, from) {
  const p = last >= 0 ? pads[last] : null; if (!from) return p; const w = worldAt(from.x); if (p && worldAt(p.x) === w) return p; if (w === 'home') return null;
  let best = null, bd = Infinity; for (const q of pads) { const d = worldAt(q.x) === w ? Math.hypot(q.x - from.x, q.z - from.z) : Infinity; if (d < bd) { bd = d; best = q; } } return best;
}
