// 目印を組み立てる（純ロジック。Worker と、当たり判定で使う）: 形 → 街の中の場所へ置く、データの建物をどける
import { BEND } from '../../bend.js';
import { createKit } from './kit.js';
import { MARKS } from './list.js';

export { MARKS };
/** 目印の地面の高さ */
const baseOf = (m) => (m.abs ? 0 : BEND.high(...m.at));
/** 形 1 つを作って、向きと高さを合わせる。位置は目印のまん中からの m。形が無ければ null */
export function buildMark(id, i, near, shapes) {
  const m = MARKS[id][i]; if (!near && m.tiny) return null; const K = createKit(shapes); m.make(K, near, m); const g = K.done(); if (!g) return null; const t = ((m.yaw || 0) * Math.PI) / 180, C = Math.cos(t), S = Math.sin(t), y = baseOf(m), P = g.pos, N = g.nor;
  for (let k = 0; k < P.length; k += 3) { const x = P[k], z = P[k + 2]; P[k] = x * C + z * S; P[k + 1] += y; P[k + 2] = z * C - x * S; } for (let k = 0; k < N.length; k += 4) { const x = N[k], z = N[k + 2]; N[k] = Math.round(x * C + z * S); N[k + 2] = Math.round(z * C - x * S); }
  const [a, b, c, r] = g.ball; g.ball = [a * C + c * S, b + y, c * C - a * S, r]; return g;
}
/** 遠くから見る形を、街の分だけ全部 */
export const farMarks = (id, shapes) => MARKS[id].map((m, i) => ({ x: m.at[0], z: m.at[1], near: m.near, seen: m.seen || 1e9, pack: buildMark(id, i, false, shapes) }));
/** 当たり判定の形（real/solid.js の forms） */
export function markForms(id) {
  const out = []; for (const m of MARKS[id] || []) { const t = ((m.yaw || 0) * Math.PI) / 180, C = Math.cos(t), S = Math.sin(t), y = baseOf(m); for (const [r, a, b] of m.solids ? m.solids(m) : []) { const q = []; for (let i = 0; i < r.length; i += 2) q.push(m.at[0] + r[i] * C + r[i + 1] * S, m.at[1] + r[i + 1] * C - r[i] * S); out.push({ rings: [q], y0: y + a, y1: y + b }); } } return out;
}
/** 光る画面 [絵, x, y（地面から）, z, 幅, 高さ, 向き] */
export function markArts(id) { return (MARKS[id] || []).flatMap((m) => { const t = ((m.yaw || 0) * Math.PI) / 180, C = Math.cos(t), S = Math.sin(t), y = baseOf(m); return (m.arts ? m.arts() : []).map(([k, x, h, z, w, d, a]) => { const u = m.at[0] + x * C + z * S, v = m.at[1] + z * C - x * S; return [k, u, y + h - BEND.high(u, v), v, w, d, a + t]; }); }); }
/** 高さ h の建物（まん中 x, z、下が y0）を、どうするか → 残す高さ（0 = どける） */
export function keepHeight(id, x, z, h, y0 = 0) {
  let k = h; for (const m of MARKS[id] || []) for (const c of m.cut || []) { if (Math.abs(x - c.x) > c.r || Math.abs(z - c.z) > c.r || Math.hypot(x - c.x, z - c.z) > c.r) continue; if (c.trim) k = Math.min(k, c.trim); else if (c.over ? h > c.over && y0 >= (c.from || 0) : true) return 0; } return k;
}
/** データの建物の表から、目印と重なる物をどける */
export function cutHouses(id, list) {
  const zones = (MARKS[id] || []).flatMap((m) => m.cut || []); if (!zones.length) return list; const out = []; for (const b of list) {
    const r = b.rings[0]; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } x = (x * 2) / r.length; z = (z * 2) / r.length; const k = keepHeight(id, x, z, b.h, b.y0); if (k === b.h) { out.push(b); continue; } if (k <= 0) continue;
    out.push({ ...b, h: k, low: Math.min(b.low, k), parts: (b.parts || []).filter((p) => p.h <= k) });
  } return out;
}
