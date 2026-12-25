// つり橋の塔と、建物をつらぬく高速道路（純ロジック）。塔は、路面の所をあけて、足とはりで組む
import { layerOf } from '../jp/layers.js';
import { deckAt } from './decks.js';
import { inside, middle } from './poly.js';

/** 使いみちの番号（tools/city/houses.py） */
export const TOWER = 12;
const STONE = layerOf('ishi'), METAL = layerOf('metal'), CONC = layerOf('concrete');
/** 塔の箱 [横のずれ, 下, 上, 幅, 奥行き, 当たるか]。路面の高さ y0・高さ h は、足もとの地面から */
function shape(b) {
  const r = b.rings[0], n = r.length / 2; let ux = 1, uz = 0, m = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, x = r[j * 2] - r[i * 2], z = r[j * 2 + 1] - r[i * 2 + 1], l = Math.hypot(x, z); if (l > m) { m = l; ux = x / l; uz = z / l; } }
  const [cx, cz] = middle(r); let a0 = 1e9, a1 = -1e9, s0 = 1e9, s1 = -1e9; for (let i = 0; i < n; i++) { const x = r[i * 2] - cx, z = r[i * 2 + 1] - cz, a = x * ux + z * uz, s = x * uz - z * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
  const w = a1 - a0, d = s1 - s0, stone = w * d > 420 && b.h < 90, o = (a1 + a0) / 2, leg = Math.max(2.4, w * (stone ? 0.15 : 0.11)), side = w / 2 - leg / 2, y = b.y0, H = b.h, L = [];
  for (const s of [-1, 1]) L.push([s * side, -12, H, leg, d, 1]); if (stone) { L.push([0, y + 1, H, leg * 0.62, d, 0], [0, -12, y - 2.4, w, d, 1], [0, H - 11, H, w, d, 1], [0, H, H + 1.6, w + 1.4, d + 1.4, 1]); }
  else { L.push([0, y - 5, y - 2.4, w, d * 0.7, 1], [0, H - 5, H, w, d * 0.8, 1]); const g = H - 5 - y - 7, k = Math.max(1, Math.round(g / 22)); for (let i = 0; i < k; i++) L.push([0, y + 7 + (g * i) / k, y + 9.4 + (g * i) / k, w, d * 0.6, 1]); L.push([-side, -12, 5, leg + 3, d + 3, 1], [side, -12, 5, leg + 3, d + 3, 1]); }
  return { L, x: cx + ux * o, z: cz + uz * o, ux, uz, yaw: Math.atan2(-uz, ux), stone };
}
export function buildPylon(S, b, us, high) {
  const q = shape(b), g = high(q.x, q.z), c = q.stone ? 0xb9a98e : us ? 0x5c7486 : 0xd8dadb; for (const [a, y0, y1, w, d] of q.L) S.box(q.x + q.ux * a, g + y0, q.z + q.uz * a, w, y1 - y0, d, q.yaw, y1 < 6 && !q.stone ? 0xa8a49a : c, y1 < 6 && !q.stone ? CONC : q.stone ? STONE : METAL);
}
export function pylonForms(b, high) {
  const q = shape(b), g = high(q.x, q.z), vx = q.uz, vz = -q.ux; return q.L.filter((v) => v[5]).map(([a, y0, y1, w, d]) => { const x = q.x + q.ux * a, z = q.z + q.uz * a, P = (s, t) => [x + (q.ux * w * s + vx * d * t) / 2, z + (q.uz * w * s + vz * d * t) / 2]; return { rings: [[...P(-1, 1), ...P(1, 1), ...P(1, -1), ...P(-1, -1)]], y0: g + y0, y1: g + y1 }; });
}
/** 車の高架が建物の中を通る所: あける高さ [下, 上]（見える座標）。無ければ null */
export function gapOf(b, decks) {
  let lo = 1e9, hi = -1e9; for (const d of decks) { if (d.kind !== 'road' || !d.rank) continue; for (const t of [-0.4, 0, 0.4]) { const x = d.x + d.ux * d.len * t, z = d.z + d.uz * d.len * t; if (!inside(b.rings, x, z)) continue; const y = deckAt(d, x, z) ?? (d.h0 + d.h1) / 2; lo = Math.min(lo, y - d.thick - 0.1); hi = Math.max(hi, y + 5.4); } } return hi > lo ? [lo, hi] : null;
}
