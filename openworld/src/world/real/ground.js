// 本物の街の地面: 車道・歩道・公園・水の面と、ふちの段、路面の線（純ロジック）。高さは「決まりの座標」（坂は、あとで bendPack が付ける）
import { layerOf } from '../jp/layers.js';
import { area, fill, inside, middle } from './poly.js';

export const W = 48, D = 52, LOT = -0.06, SEA = -1.45, DEEP = -3.4, STEP = 0.5, NW = W / STEP, ND = D / STEP;
const L = (n) => layerOf(n);
/** 種類 → [高さ, 質感, 日本の色, アメリカの色, 升目の番号] */
const KIND = {
  road: [0, L('road'), 0x686762, 0x6b6861, 1], walk: [0.14, L('paver'), 0xb1ada3, 0xb9b5ab, 2], rail: [0.03, L('jari'), 0x857d72, 0x7d776e, 4], court: [0.1, L('sand'), 0xb59a72, 0x7f9a78, 3], plaza: [0.14, L('ishidatami'), 0xc4bdae, 0xb8b2a6, 2],
  grass: [0.11, L('lawn'), 0x7f9a58, 0x86a05c, 3], wood: [0.11, L('kusa'), 0x5f7a44, 0x64804a, 3], gravel: [0.08, L('jari'), 0xa8a296, 0xa39d90, 3], sand: [0.08, L('sand'), 0xd8c89c, 0xd8c89c, 3], lot: [LOT, L('concrete'), 0x8f8c84, 0x86837c, 0], water: [SEA, L('water'), 0x2f5a60, 0x2c5258, 5],
};
/** 升目の番号 → 足もとの高さ */
export const FLOOR = [LOT, 0, 0.14, 0.1, 0.03, DEEP];
const PAVE = { tokyo: ['paver', 'pave', 'ishidatami'], newyork: ['concrete', 'concrete', 'granite'] }, WHITE = 0xe8e8e4, YELLOW = 0xe2b23a;

/** 輪のふちの、たての面。out = 外を向く（段）か、中を向く（水ぎわ）。区画の境目には作らない */
function edges(S, r, y0, y1, c, l, x0, z0, sign) {
  const n = r.length / 2, on = (a, b, v) => Math.abs(a - v) < 0.07 && Math.abs(b - v) < 0.07; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], len = Math.hypot(bx - ax, bz - az); if (len < 0.12 || on(ax, bx, x0) || on(ax, bx, x0 + W) || on(az, bz, z0) || on(az, bz, z0 + D)) continue; const nx = ((bz - az) / len) * sign, nz = (-(bx - ax) / len) * sign, h = y1 - y0; if (sign > 0) S.quad([bx, y0, bz], [ax, y0, az], [ax, y1, az], [bx, y1, bz], nx, 0, nz, [[len, 0], [0, 0], [0, -h], [len, -h]], c, l); else S.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], nx, 0, nz, [[0, 0], [len, 0], [len, -h], [0, -h]], c, l); }
}
/** 広場や歩道にあいた、小さな穴（植えこみや台の跡）をふさぎ、細すぎるかけらを捨てる。穴の中に、ほかの地面がある時はそのまま */
export function mend(g) {
  for (let i = g.length - 1; i >= 0; i--) if (area(g[i][1]) < 0.2) g.splice(i, 1);   // 糸のように細い、かけら
  for (const q of g) if ((q[0] === 'walk' || q[0] === 'plaza') && q.length > 2) for (let i = q.length - 1; i > 1; i--) { const r = q[i]; if (Math.abs(area(r)) > 160) continue; const [x, z] = middle(r); if (!g.some((o) => o !== q && inside(o.slice(1), x, z))) q.splice(i, 1); } return g;
}
/** 地面。g = [[種類, 輪…]]、us、near = 段と細かい物も作る */
export function buildGround(S, g, us, x0, z0, near) {
  const wet = g.some((q) => q[0] === 'water'), low = near ? LOT : -0.5, K = us ? 3 : 2, curb = us ? 0x9a978f : 0xa7a59d;
  for (const [k, ...rings] of g) {
    const T = KIND[k]; if (!T || (k === 'lot' && !wet)) continue; const y = k === 'lot' ? low : T[0]; let l = T[1]; if (k === 'walk') l = L(PAVE[us ? 'newyork' : 'tokyo'][0]); if (us && k === 'court') l = L('roadold'); S.top(fill(rings), y, T[K], l);
    if (near) { if (k === 'water') for (let i = 0; i < rings.length; i++) edges(S, rings[i], SEA - 1.2, 0.12, us ? 0x6f6a62 : 0x8b877e, L(us ? 'granite' : 'ishi'), x0, z0, i ? 1 : -1); else if (y > 0.05) for (let i = 0; i < rings.length; i++) edges(S, rings[i], LOT, y, k === 'walk' ? curb : T[K], L('concrete'), x0, z0, i ? -1 : 1); } else if (k === 'water') for (let i = 0; i < rings.length; i++) edges(S, rings[i], SEA - 1.2, 0.12, 0x7d7970, L('concrete'), x0, z0, i ? 1 : -1);
  }
  const base = wet ? SEA - 1 : low, c = wet ? 0x3a4a48 : KIND.lot[K], l = wet ? L('flat') : KIND.lot[1]; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const a = x0 + i * 24, b = z0 + j * 26; S.quad([a, base, b], [a, base, b + 26], [a + 24, base, b + 26], [a + 24, base, b], 0, 1, 0, [[0, 0], [0, 26], [24, 26], [24, 0]], c, l); }
}
/** 路面の線。p = [[種類, 幅, 点]] */
export function buildPaint(S, p, us) {
  const f = L('flat'), y = 0.026, strip = (ax, az, bx, bz, w, c) => { const d = Math.hypot(bx - ax, bz - az) || 1, nx = (-(bz - az) / d) * w * 0.5, nz = ((bx - ax) / d) * w * 0.5; S.quad([ax - nx, y, az - nz], [ax + nx, y, az + nz], [bx + nx, y, bz + nz], [bx - nx, y, bz - nz], 0, 1, 0, [[0, 0], [w, 0], [w, d], [0, d]], c, f); };
  for (const [k, w, r] of p) {
    const c = k === 'double' ? YELLOW : k === 'bay' ? 0x2f9f68 : WHITE; let run = 0; for (let i = 0; i + 3 < r.length; i += 2) {
      const ax = r[i], az = r[i + 1], bx = r[i + 2], bz = r[i + 3], len = Math.hypot(bx - ax, bz - az); if (len < 0.1) continue; const ux = (bx - ax) / len, uz = (bz - az) / len;
      if (k === 'zebra') { const n = Math.floor(len / 0.9); for (let q = 0; q < n; q++) { const t = (q + 0.5) * (len / n), x = ax + ux * t, z = az + uz * t; strip(x - uz * w * 0.5, z + ux * w * 0.5, x + uz * w * 0.5, z - ux * w * 0.5, 0.45, WHITE); } }
      else if (k === 'dash') { const P = us ? 12 : 10, on = us ? 3 : 5; for (let q = Math.floor(run / P) * P; q < run + len; q += P) { const a = Math.max(0, q - run), b = Math.min(len, q + on - run); if (b - a > 0.3) strip(ax + ux * a, az + uz * a, ax + ux * b, az + uz * b, Math.max(0.12, w), c); } run += len; }
      else if (k === 'double') { for (const s of [-0.15, 0.15]) strip(ax - uz * s, az + ux * s, bx - uz * s, bz + ux * s, 0.12, YELLOW); } else strip(ax, az, bx, bz, Math.max(0.12, w), c);
    }
  }
}
/** 足もとの高さを調べる升目（50 cm ごと） */
export function rasterOf(g, x0, z0) {
  const R = new Uint8Array(NW * ND), xs = []; for (const [k, ...rings] of g) {
    const v = KIND[k][4]; if (!v) continue; let a = 1e9, b = -1e9; for (let i = 1; i < rings[0].length; i += 2) { a = Math.min(a, rings[0][i]); b = Math.max(b, rings[0][i]); }
    for (let j = Math.max(0, Math.floor((a - z0) / STEP - 0.5)); j < ND && z0 + (j + 0.5) * STEP < b; j++) { const z = z0 + (j + 0.5) * STEP; xs.length = 0; for (const r of rings) for (let i = 0, q = r.length - 2; i < r.length; q = i, i += 2) { const p = r[i + 1], s = r[q + 1]; if (p > z !== s > z) xs.push(((r[q] - r[i]) * (z - p)) / (s - p) + r[i]); } xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) for (let c = Math.max(0, Math.ceil((xs[i] - x0) / STEP - 0.5)), e = Math.min(NW - 1, Math.floor((xs[i + 1] - x0) / STEP - 0.5)); c <= e; c++) R[j * NW + c] = v; }
  } return R;
}
