// アメリカの水族館「ルナ・ベイ水族館」の外側（配置だけ。純ロジック）。中の作りは、日本の水族館と同じ
import { id } from '../jp/outer-kit.js';

/** 街区 (-10, 1) の中の、建物のまん中・大きさ。入口は南 */
export const AQUA_US = { i: -10, j: 1, x: -912, z: 145, w: 64, d: 36, h: 12 };
export function aquariumUs(P, [x0, x1, z0, z1], r) {
  const { x, z, w, d, h } = AQUA_US, f = z + d / 2, m = (x0 + x1) / 2; P.box(0xd8cdb4, m, 0.07, (z0 + z1) / 2, x1 - x0, 0.14, z1 - z0, { m: 'paver', s: 1 }).block(0xf2efe6, x, 0, z, w, h, d, { m: 'shikkui' });
  for (let k = 0; k < 16; k++) { const u = x - w / 2 + (k + 0.5) * (w / 16), y = h + 1 + Math.abs(Math.sin(k * 0.52)) * 3.2; P.box(k % 2 ? 0x1fa0a8 : 0x3ac0c0, u, y, z, w / 16 + 0.06, 0.5, d + 3, { m: 'gloss' }).box(0xf2efe6, u, (h + y) / 2, f - 0.3, w / 16, y - h + 0.1, 0.4, {}); }
  P.box(0x3f9ab8, x, 5.4, f + 0.08, w * 0.7, 9, 0.2, { m: 'glass' }); for (let k = 0; k <= 14; k++) P.box(0xf6f8f6, x - w * 0.35 + (k * w * 0.7) / 14, 5.4, f + 0.24, 0.16, 9, 0.24, {}); P.box(0x0f5a6a, x, 10.6, f + 0.6, 30, 3.7, 0.5, { m: 'gloss' }).art('xs1', x, 10.6, f + 1.1, 28.6, 3.48, 0).box(0x7affe8, x, 8.6, f + 0.7, 29, 0.12, 0.1, { m: 'neon' });
  P.box(0x2a2c30, x, 3.8, f + 2, 11, 0.3, 4.2, { m: 'gloss', s: 1 }).box(0x0f3a4a, x, 1.8, f + 0.34, 7.4, 3.3, 0.08, { m: 'gloss' }).box(0x9af0ff, x, 3.56, f + 0.42, 7.4, 0.1, 0.06, { m: 'neon' }).mesh('light', x, 0, f + 4, { c: 0xbfe8ff, k: 0.8, r: 11 }, 0); for (const s of [-1, 1]) P.pipe(0xd8dcde, 0.14, [x + s * 5.1, 0, f + 3.8], [x + s * 5.1, 3.7, f + 3.8], 'metal').box(0xd8dcde, x + s * 0.16, 1.2, f + 0.44, 0.05, 1, 0.08, { m: 'chrome' });
  const q = f + 13; for (const s of [-1, 1]) { P.drum(0xc8c2b0, x + s * 22, 0, q, 6, 0.7, { m: 'granite', s: 1 }).drum(0x3fb0c0, x + s * 22, 0.68, q, 5.4, 0.06, { m: 'water' }); } // 池と、イルカの像
  for (const s of [-1, 1]) { const c = x + s * 22; P.pipe(0xd0d6d8, 0.16, [c, 0.6, q], [c, 2.2, q], 'metal'); for (let k = 0; k < 9; k++) { const t = k / 8, a = -0.95 + t * 1.9; P.box(0x4a7a92, c + s * Math.sin(a) * 2.6, 1.2 + Math.cos(a) * 2.6, q, 0.72, 0.36 + Math.sin(t * 3.14) * 0.62, 0.3 + Math.sin(t * 3.14) * 0.5, { m: 'gloss', r: [0, 0, -s * a], s: 0 }); } P.box(0x4a7a92, c - s * 2.5, 2.4, q, 0.2, 0.7, 1.5, { m: 'gloss', r: [0, 0, s * 0.5] }).box(0x4a7a92, c, 4.3, q, 0.7, 0.8, 0.14, { m: 'gloss', r: [0, 0, s * 0.4] }); }
  for (let k = 0; k < 8; k++) { const u = x0 + 4 + (k * (x1 - x0 - 8)) / 7; P.tree('palm', u, z1 - 2.4, 8 + r() * 3, id(r)); if (k % 2) P.tree('palm', u, z0 + 2.6, 8 + r() * 4, id(r)); }
  for (const s of [-1, 1]) { P.mesh('scan', x + s * 12, 0.14, q + 4, { id: 'bench', s: [1.3, 1, 1] }, 0); P.lamp(x + s * 14, f + 8, 4.6, 0, 1); }
}
