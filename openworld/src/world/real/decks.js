// 本物の街の高架・橋・線路・歩道橋（純ロジック）。高さは海からの高さ（見える座標）。1 つ = まっすぐな 1 切れ（24 m まで）
import { layerOf } from '../jp/layers.js';

const L = Object.fromEntries(['road', 'concrete', 'jari', 'gloss', 'flat', 'metal', 'paint', 'pave'].map((k) => [k, layerOf(k)]));
/** 切れ d = [種類, 幅, 格, 点, 高さ] → 使いやすい形 */
export function deckOf([kind, w, rank, r, hs]) { const dx = r[2] - r[0], dz = r[3] - r[1], len = Math.hypot(dx, dz) || 0.01, flat = Math.abs(hs[1] - hs[0]) > len, h = (hs[0] + hs[1]) / 2; /* とても短い切れ端は、かたむきが針のようになるので平らにする */ return { kind, w, rank, x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2, ax: r[0], az: r[1], bx: r[2], bz: r[3], ux: dx / len, uz: dz / len, len, h0: flat ? h : hs[0], h1: flat ? h : hs[1], thick: kind === 'foot' ? 0.5 : kind === 'rail' ? 1.1 : 1.3 }; }
/** 点が切れの上（はしから m 内がわ）なら、そこの高さ */
export function deckAt(d, x, z, m = 0) { const px = x - d.x, pz = z - d.z, a = px * d.ux + pz * d.uz, s = px * d.uz - pz * d.ux; return Math.abs(a) > d.len / 2 + 0.05 || Math.abs(s) > d.w / 2 - m ? null : (d.h0 + d.h1) / 2 + ((d.h1 - d.h0) * a) / d.len; }
/** ふちのさくを付ける所か（ほかの道と合わさる所には、付けない） */
export function railed(d, side, all, high) { if (!d.rank) return false; if ((d.h0 + d.h1) / 2 - high(d.x, d.z) < 0.9) return false; const o = d.w / 2 + 0.25; for (const t of [-0.45, -0.15, 0.15, 0.45]) { const x = d.x + d.ux * d.len * t + d.uz * o * side, z = d.z + d.uz * d.len * t - d.ux * o * side; for (const q of all) if (q !== d && Math.abs(q.x - x) < 30 && Math.abs(q.z - z) < 30) { const h = deckAt(q, x, z, 0.1); if (h !== null && Math.abs(h - (d.h0 + d.h1) / 2) < 2.4) return false; } } return true; }

/** 柱で支えるか。海や大きな川（地面が海の高さ）の上の、高い橋は、つり橋なので柱を立てない */
const posted = (d, y, g) => d.rank > 0 && y - g > 3 && d.len > 9 && !(g < 0.6 && y - g > 14);
export function buildDecks(S, list, all, us, high, near, kind) {
  for (const d of list) {
    const e = d.rank ? 0.25 + d.w * 0.05 : 0.02, hw = d.w / 2, at = (a, s, y) => [d.x + d.ux * a + d.uz * s, (d.h0 + d.h1) / 2 + ((d.h1 - d.h0) * a) / d.len + y, d.z + d.uz * a - d.ux * s], A = -d.len / 2 - e, B = d.len / 2 + e, ln = B - A;
    /** 上（up）か横か下の、細長い面。s0..s1 = 横の位置、y0..y1 = 高さ */
    const flat = (s0, s1, y, c, l, a = A, b = B) => S.quad(at(a, s0, y), at(b, s0, y), at(b, s1, y), at(a, s1, y), 0, 1, 0, [[0, s0], [b - a, s0], [b - a, s1], [0, s1]], c, l), side = (s, y0, y1, c, l, q) => (q > 0 ? S.quad(at(B, s, y0), at(A, s, y0), at(A, s, y1), at(B, s, y1), d.uz, 0, -d.ux, [[ln, -y0], [0, -y0], [0, -y1], [ln, -y1]], c, l) : S.quad(at(A, s, y0), at(B, s, y0), at(B, s, y1), at(A, s, y1), -d.uz, 0, d.ux, [[0, -y0], [ln, -y0], [ln, -y1], [0, -y1]], c, l));
    if (d.kind === 'rail' && !d.rank) { if (!near) continue; for (const s of [-0.72, 0.72]) { flat(s - 0.05, s + 0.05, 0.2, 0xb0a89c, L.gloss); side(s + 0.05, 0.05, 0.2, 0x5a4a3e, L.metal, 1); side(s - 0.05, 0.05, 0.2, 0x5a4a3e, L.metal, -1); } for (let a = -d.len / 2 + 0.4; a < d.len / 2; a += near > 1 ? 0.8 : 1.6) flat(-1.15, 1.15, 0.085, 0x7f776c, L.concrete, a, a + 0.24); continue; }
    const steel = us ? 0x5f6a62 : 0xb9c0be, body = d.kind === 'foot' ? 0xa3a8a4 : us ? steel : [0xc3c2bb, 0xb7c4bb, 0xc9c6bd][d.rank % 3], top = d.kind === 'road' ? [0x5a5d60, L.road] : d.kind === 'rail' ? [0x857d72, L.jari] : [0xa7a196, L.pave];
    flat(-hw, hw, 0, ...top); for (const s of [-1, 1]) side(s * hw, -d.thick, 0, body, us ? L.metal : L.concrete, s); S.quad(at(A, hw, -d.thick), at(B, hw, -d.thick), at(B, -hw, -d.thick), at(A, -hw, -d.thick), 0, -1, 0, [[0, 0], [ln, 0], [ln, d.w], [0, d.w]], body, L.concrete, 0.7);
    if (d.kind === 'rail') for (const c of d.w > 7 ? [-2, 2] : [0]) for (const s of [-0.72, 0.72]) flat(c + s - 0.05, c + s + 0.05, 0.18, 0xb0a89c, L.gloss);
    if (d.kind === 'road' && d.rank) { const y = 0.03, white = 0xe8e8e4; for (const s of [-1, 1]) flat(s * (hw - 0.75) - 0.08, s * (hw - 0.75) + 0.08, y, white, L.flat); const n = Math.max(1, Math.round((d.w - 1.5) / 3.6)); for (let k = 1; k < n; k++) { const s = -hw + 0.75 + (k * (d.w - 1.5)) / n; for (let a = -d.len / 2; a < d.len / 2 - 2; a += 12) flat(s - 0.07, s + 0.07, y, white, L.flat, a, Math.min(d.len / 2, a + 5)); } }
    for (const s of [-1, 1]) { if (!railed(d, s, all, high)) continue; const h = d.kind === 'foot' ? 1.1 : us ? 0.85 : 1.05, i = s * (hw - 0.22); if (d.kind === 'foot') { for (const y of [0.5, 1.02]) { side(s * hw, y, y + 0.07, 0x8e9698, L.gloss, s); side(s * hw - s * 0.05, y, y + 0.07, 0x8e9698, L.gloss, -s); } if (near) for (let a = -d.len / 2; a <= d.len / 2; a += 2) { const p = at(a, s * (hw - 0.03), 0); S.box(p[0], p[1], p[2], 0.05, 1.08, 0.05, 0, 0x8e9698, L.gloss); } } else { side(s * hw, 0, h, body, us ? L.metal : L.concrete, s); side(i, 0, h, 0xc9c8c2, L.concrete, -s); flat(Math.min(i, s * hw), Math.max(i, s * hw), h, 0xc9c8c2, L.concrete); } }
    const y = (d.h0 + d.h1) / 2 - d.thick, F = feet(d, us, high, kind); if (F) { const yaw = Math.atan2(d.ux, d.uz), wide = Math.min(d.w * 0.86, 15), c = us ? steel : 0xaaa9a2, l = us ? L.metal : L.concrete, foot = d.kind === 'foot', b0 = Math.min(-wide / 2, ...F.map((q) => q[3])), b1 = Math.max(wide / 2, ...F.map((q) => q[3])), m = at(0, (b0 + b1) / 2, 0); for (const [x, z, t] of F) { const q = high(x, z); S.box(x, q - 3, z, t * (foot || us ? 1 : 1.15), y - q + (us && !foot ? 2.4 : 3), t, yaw, c, l); } if (!foot) S.box(m[0], y - (us ? 0.9 : 1.3), m[2], b1 - b0, us ? 0.9 : 1.3, us ? 0.7 : 1.5, yaw, c, l); }
  }
}
/** 柱の場所 [[x, z, 太さ, 横の位置]]。車道の上には立てず、道の両わきに立つ門の形にする。立てる所が無ければ null。kind(x, z) = 足もとの種類（1 = 車道） */
export function feet(d, us, high, kind = () => 0) {
  const y = (d.h0 + d.h1) / 2 - d.thick; if (!posted(d, y, high(d.x, d.z))) return null; const foot = d.kind === 'foot', wide = Math.min(d.w * 0.86, 15), at = (s) => [d.x + d.uz * s, d.z - d.ux * s], road = (s, r) => [-r, 0, r].some((e) => [-r, r].some((a) => { const p = at(s + e); return kind(p[0] + d.ux * a, p[1] + d.uz * a) === 1; })), find = (s0, g, r, far) => { for (let s = s0; s < far; s += 0.6) if (!road(s * g, r)) return s * g; return null; };
  if (foot || !us) { const t = foot ? 0.45 : 1.7; if (!road(0, t * 0.75)) return [[...at(0), t, 0]]; if (foot) { const s = find(0.6, 1, 0.4, 5) ?? find(0.6, -1, 0.4, 5); return s === null ? null : [[...at(s), t, s]]; } }
  const r = us ? 0.7 : 0.9, a = find(us ? wide * 0.44 : 1, 1, r, 18), b = find(us ? wide * 0.44 : 1, -1, r, 18); return a === null || b === null ? null : [a, b].map((s) => [...at(s), us ? 0.8 : 1.2, s]);
}
/** 柱の場所（当たり判定用）[x, z, 幅] */
export const piers = (d, us, high, kind) => (feet(d, us, high, kind) || []).map(([x, z, t]) => [x, z, d.kind === 'foot' ? 0.5 : t + 0.1]);
