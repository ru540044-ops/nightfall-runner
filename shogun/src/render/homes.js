// そのほかの建物: 兵舎・田んぼ・陣幕・敵の陣・荷車
import { Shape, L, rgb } from './kit.js';
import { irimoya } from './roof.js';
const W = [1, 1, 1], BLACK = [0.55, 0.52, 0.5], make = (f) => { const S = new Shape(); f(S); return S.geometry(); };
const CLOTH = rgb('#ece5d3'), ROPE = rgb('#b9a273');
/** 家紋つきの幕を、正面を開けて四角にめぐらす。r = まん中からの長さ */
export function curtain(S, r, color, open = 0.9, h = 0.42) {
  const C = rgb(color);
  const side = (x0, z0, x1, z1) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.55)), nx = (z1 - z0) / Math.hypot(x1 - x0, z1 - z0), nz = -(x1 - x0) / Math.hypot(x1 - x0, z1 - z0);
    for (let i = 0; i < n; i++) {
      const p = (t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], [ax, az] = p(i / n), [bx, bz] = p((i + 1) / n);
      S.tube(ax, 0, az, 0.016, 0.016, h + 0.08, 5, L.wood, BLACK);
      // 風でふくらんだ布の表と裏
      for (const s of [1, -1]) S.grid((u, v) => { const t = s > 0 ? u : 1 - u, b = Math.sin(t * Math.PI) * 0.05 * (1 - v * 0.6); return [ax + (bx - ax) * t + nx * b, 0.05 + (h - 0.05) * v, az + (bz - az) * t + nz * b]; }, 4, 2, L.plaster, 0.55, h, CLOTH);
      for (const s of [1, -1]) {
        const mx = (ax + bx) / 2 + nx * 0.053 * 1 + nx * 0.006 * s, mz = (az + bz) / 2 + nz * 0.053 + nz * 0.006 * s, tx = (bx - ax) / 0.55, tz = (bz - az) / 0.55, y = h * 0.55;
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, b = ((k + 1) / 8) * Math.PI * 2, P = (g) => [mx + tx * Math.cos(g) * 0.1, y + Math.sin(g) * 0.1, mz + tz * Math.cos(g) * 0.1]; if (s > 0) S.tri([mx, y, mz], P(b), P(a), L.plain, C); else S.tri([mx, y, mz], P(a), P(b), L.plain, C); }
      }
      S.bar([ax, h, az], [bx, h, bz], 0.008, L.plain, ROPE);
    }
    S.tube(x1, 0, z1, 0.016, 0.016, h + 0.08, 5, L.wood, BLACK);
  };
  side(-open * 0.5 - (r - open * 0.5), r, -open * 0.5, r); side(open * 0.5, r, r, r); side(r, r, r, -r); side(r, -r, -r, -r); side(-r, -r, -r, r);
}
/** 兵舎: 長屋と、立てかけた槍 */
export const barracks = () => make((S) => {
  S.box(0, 0, 0, 0.98, 0.012, 0.98, L.dirt, W); S.at(0, 0, -0.12);
  S.box(0, 0, 0, 0.86, 0.06, 0.52, L.stone, W); S.box(0, 0.06, 0, 0.8, 0.34, 0.46, L.wood, W);
  for (let i = 0; i < 5; i++) S.box(-0.39 + i * 0.195, 0.06, 0.232, 0.03, 0.34, 0.02, L.dark, W);
  for (const x of [-0.29, 0.1]) S.box(x, 0.07, 0.232, 0.15, 0.26, 0.012, L.plaster, [0.9, 0.86, 0.76]);
  S.box(0.29, 0.06, 0.232, 0.15, 0.28, 0.012, L.dark, [0.5, 0.5, 0.5]);
  irimoya(S, 0.4, 0.52, 0.36, 0.36, { lift: 0.04 }); S.at();
  S.bar([-0.42, 0.24, 0.36], [-0.05, 0.24, 0.36], 0.012, L.wood, BLACK); for (const x of [-0.42, -0.05]) S.box(x, 0, 0.36, 0.025, 0.26, 0.025, L.wood, BLACK);
  for (let i = 0; i < 6; i++) { S.bar([-0.39 + i * 0.062, 0, 0.42], [-0.38 + i * 0.062, 0.62, 0.33], 0.006, L.wood, W); S.bar([-0.38 + i * 0.062, 0.62, 0.33], [-0.38 + i * 0.062, 0.7, 0.318], 0.005, L.plain, rgb('#c9ced2')); }
  S.tube(0.3, 0, 0.36, 0.055, 0.06, 0.13, 8, L.wood, W); S.tube(0.4, 0, 0.3, 0.05, 0.055, 0.12, 8, L.wood, W);
});
/** 田んぼ: あぜ道と水と稲 */
export const farm = () => make((S) => {
  S.box(0, 0, 0, 0.99, 0.045, 0.99, L.dirt, [0.8, 0.8, 0.75]); S.box(0, 0.046, 0, 0.86, 0.004, 0.86, L.plain, rgb('#3d4c45'));
  for (let r = 0; r < 7; r++) for (let i = 0; i < 9; i++) {
    const x = -0.38 + i * 0.095 + Math.sin(r * 5 + i) * 0.01, z = -0.37 + r * 0.123, h = 0.13 + ((i * 7 + r * 3) % 5) * 0.012, c = rgb((i + r) % 3 ? '#b99b3f' : '#94913a'), g = rgb('#5d7030');
    for (const a of [0.3, 1.9]) { const dx = Math.cos(a) * 0.035, dz = Math.sin(a) * 0.035; for (const s of [1, -1]) S.quad([x - dx * s * 0.4, 0.05, z - dz * s * 0.4], [x + dx * s * 0.4, 0.05, z + dz * s * 0.4], [x + dx * s * 1.5, 0.05 + h, z + dz * s * 1.5], [x - dx * s * 1.5, 0.05 + h, z - dz * s * 1.5], L.plain, c, g); }
  }
});
/** 敵の陣: 赤い紋の幕・天幕・太鼓・逆茂木 */
export const camp = () => make((S) => {
  curtain(S, 1.25, '#8c1d18', 0.9, 0.46);
  const tent = (x, z, ry, k) => { S.at(x, 0, z, ry); const w = 0.42 * k, d = 0.5 * k, h = 0.55 * k; for (const s of [1, -1]) S.grid((u, v) => [s * w * (1 - v) * (1 - Math.sin(v * Math.PI) * 0.1), h * v, s * d * (1 - u * 2)], 3, 4, L.plaster, d * 2, h, [0.82, 0.74, 0.6]); for (const s of [1, -1]) S.tri([-w * s, 0, d * s * 0.98], [w * s, 0, d * s * 0.98], [0, h, d * s * 0.98], L.plaster, [0.62, 0.55, 0.44]); S.bar([0, h, d * 1.15], [0, h, -d * 1.15], 0.015, L.wood, BLACK); S.at(); };
  tent(-0.55, -0.5, 0.25, 1.1); tent(0.6, -0.45, -0.2, 1); tent(0.7, 0.45, 1.3, 0.8);
  S.at(-0.55, 0, 0.45, 0.5); for (const x of [-0.14, 0.14]) S.box(x, 0, 0, 0.03, 0.42, 0.03, L.wood, BLACK); S.m.multiply(S.m.clone().makeRotationX(Math.PI / 2).setPosition(0, 0.28, -0.09)); S.tube(0, 0, 0, 0.13, 0.13, 0.18, 12, L.wood, [0.8, 0.3, 0.2]); S.at();
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, r = 1.78; if (Math.abs(((a + Math.PI) % (Math.PI * 2)) - Math.PI) < 0.35) continue; const x = Math.sin(a) * r, z = Math.cos(a) * r; S.bar([x, 0, z], [x * 1.13, 0.34, z * 1.13], 0.018, L.wood, BLACK); S.bar([x * 1.1, 0, z * 1.1], [x * 0.98, 0.3, z * 0.98], 0.016, L.wood, BLACK); }
});
/** 荷車（米俵を積む） */
export const cart = () => make((S) => {
  S.box(0, 0.16, 0, 0.34, 0.03, 0.62, L.wood, W); for (const s of [1, -1]) { S.bar([s * 0.15, 0.17, 0.3], [s * 0.12, 0.2, 0.62], 0.012, L.wood, W); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, b = ((i + 1) / 12) * 6.283; S.bar([s * 0.2, 0.15 + Math.cos(a) * 0.14, Math.sin(a) * 0.14], [s * 0.2, 0.15 + Math.cos(b) * 0.14, Math.sin(b) * 0.14], 0.014, L.dark, W); if (i % 3 === 0) S.bar([s * 0.2, 0.15, 0], [s * 0.2, 0.15 + Math.cos(a) * 0.14, Math.sin(a) * 0.14], 0.008, L.wood, W); } }
  for (const [x, y, z] of [[-0.08, 0.19, 0.16], [0.08, 0.19, 0.16], [-0.08, 0.19, -0.16], [0.08, 0.19, -0.16], [0, 0.3, 0.12], [0, 0.3, -0.14]]) { S.at(x, y, z); S.m.multiply(S.m.clone().makeRotationX(Math.PI / 2).setPosition(0, 0.07, -0.13)); S.tube(0, 0, 0, 0.075, 0.075, 0.26, 8, L.thatch, [1.25, 1.15, 0.95]); S.tube(0, 0.04, 0, 0.079, 0.079, 0.02, 8, L.plain, ROPE); S.tube(0, 0.2, 0, 0.079, 0.079, 0.02, 8, L.plain, ROPE); }
  S.at();
});
