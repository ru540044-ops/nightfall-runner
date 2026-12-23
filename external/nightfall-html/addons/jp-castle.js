// 月影城（日本の目印。配置だけ。純ロジック）。堀・石垣・橋・大手門・白い天守 5 段・桜
import { seeded } from './city-parts.js';
import { stairs, yard } from './city-kit.js';
import { toro } from './jp-bits.js';

const JC_WHITE = 0xf1eee4, JC_TILE = 0x3c444b, JC_STONE = 0x8b877a, JC_WOOD = 0x4a3526, ST = { m: 'stone' };
/** 反りのある入母屋の屋根 1 段。(u, v) = 中心、w × d = 下の壁の大きさ、y = 軒の高さ */
export function tiled(P, u, y, v, w, d, rise, out = 1.7, c = JC_TILE) {
  const W = w + out * 2, D = d + out * 2; for (const s of [-1, 1]) { const a = Math.atan2(rise, out + 1.2), L = Math.hypot(rise, out + 1.2); P.box(c, u, y + rise / 2, v + s * (d / 2 + out / 2 - 0.6), W, 0.3, L + 0.5, { r: [s * a, 0, 0] }).box(c, u + s * (w / 2 + out / 2 - 0.6), y + rise / 2, v, L + 0.5, 0.3, D, { r: [0, 0, -s * a] }); P.box(JC_WHITE, u, y - 0.12, v + s * (D / 2 - 0.35), W, 0.18, 0.3, {}).box(JC_WHITE, u + s * (W / 2 - 0.35), y - 0.12, v, 0.3, 0.18, D, {}); for (const q of [-1, 1]) P.box(c, u + s * (W / 2 - 0.2), y + 0.36, v + q * (D / 2 - 0.2), 0.9, 0.3, 0.9, { r: [q * -0.3, 0, s * 0.3] }); }
  P.solid(u, y + rise / 2, v, w + 0.6, rise, d + 0.6); return P;
}
/** 三角の飾り屋根（破風）。dz = 向き（+1 南・-1 北） */
function hafu(P, u, y, v, w, h, s) { for (const q of [-1, 1]) P.box(JC_TILE, u + q * w * 0.26, y + h / 2, v, w * 0.62, 0.24, 1.8, { r: [0, 0, -q * Math.atan2(h, w / 2)] }); for (let k = 0; k < 4; k++) P.box(JC_WHITE, u, y + (h * (k + 0.4)) / 4.4, v + s * 0.4, w * 0.86 * (1 - (k + 0.4) / 4.2), h / 4.4, 0.4, {}); P.box(0xc8a24a, u, y + h * 0.62, v + s * 0.72, 0.5, 0.6, 0.12, { m: 'metal' }); }
/** 石垣の台。上へ細くなる 4 段。上に立てる */
function rampart(P, u0, u1, v0, v1, h, y = 0) { const n = 4, u = (u0 + u1) / 2, v = (v0 + v1) / 2; for (let k = 0; k < n; k++) { const e = (n - 1 - k) * 0.55; P.box(k % 2 ? JC_STONE : 0x959184, u, y + (h * (k + 0.5)) / n, v, u1 - u0 + e * 2, h / n + 0.02, v1 - v0 + e * 2, { ...ST, s: 1 }); } P.box(0x7d7a63, u, y + h + 0.03, v, u1 - u0 - 0.6, 0.06, v1 - v0 - 0.6, { m: 'concrete' }); return P; }
/** 白壁の塀（瓦つき） */
function wall(P, a, b, along, c, y, h = 2.2) { const L = b - a, n = Math.ceil(L / 40); for (let k = 0; k < n; k++) { const q = a + (L * (k + 0.5)) / n, l = L / n; if (along === 'u') P.box(JC_WHITE, q, y + h / 2, c, l, h, 0.4, { s: 1 }).box(JC_WOOD, q, y + 0.3, c, l, 0.6, 0.46, {}).box(JC_TILE, q, y + h + 0.12, c, l, 0.26, 1, {}); else P.box(JC_WHITE, c, y + h / 2, q, 0.4, h, l, { s: 1 }).box(JC_WOOD, c, y + 0.3, q, 0.46, 0.6, l, {}).box(JC_TILE, c, y + h + 0.12, q, 1, 0.26, l, {}); } return P; }

export function jpCastle(P) {
  const U = -924, V = -300, r = seeded(6401);   // 敷地 u -1080..-768・v -520..-78
  P.floor(0x5d6f3d, U, V, 306, 434, 3, 'concrete');
  // 堀（青い水面の帯）と、石垣の上の本丸。南に橋と大手門
  const m0 = { u0: -1036, u1: -812, v0: -470, v1: -166 }, w = 15; for (const [a, b, c, d] of [[m0.u0 - w, m0.u1 + w, m0.v0 - w, m0.v0], [m0.u0 - w, m0.u1 + w, m0.v1, m0.v1 + w], [m0.u0 - w, m0.u0, m0.v0, m0.v1], [m0.u1, m0.u1 + w, m0.v0, m0.v1]]) P.floor(0x2f5663, (a + b) / 2, (c + d) / 2, b - a, d - c, 5, 'glass');
  yard(P, m0.u0 - w - 0.6, m0.u1 + w + 0.6, m0.v0 - w - 0.6, m0.v1 + w + 0.6, 0.7, 0.8, JC_STONE, [['s', U, 12]]);
  const H = 6; rampart(P, m0.u0 + 3, U - 7, m0.v0 + 3, m0.v1 - 3, H); rampart(P, U + 7, m0.u1 - 3, m0.v0 + 3, m0.v1 - 3, H); rampart(P, U - 7.6, U + 7.6, m0.v0 + 3, m0.v1 - 34, H);
  P.floor(0xa79f88, U, m0.v1 + 44, 10, 88, 4, 'stone'); P.box(0x7a4630, U, 0.5, m0.v1 + w / 2, 9, 0.5, w + 5, { s: 1 }); for (const s of [-1, 1]) { P.box(0xa03222, U + s * 4.4, 1.5, m0.v1 + w / 2, 0.22, 0.22, w + 5, {}).solid(U + s * 4.4, 1.2, m0.v1 + w / 2, 0.3, 1.2, w + 5); for (let k = 0; k < 5; k++) P.box(0xa03222, U + s * 4.4, 1.15, m0.v1 - 1.6 + k * 4.6, 0.32, 1.2, 0.32, {}).box(0xc8a24a, U + s * 4.4, 1.86, m0.v1 - 1.6 + k * 4.6, 0.36, 0.26, 0.36, { m: 'metal' }); }
  stairs(P, U, m0.v1 - 4, 'z-', 15, 0.4, 1.9, 13, 0x9a9686); for (const s of [-1, 1]) { P.box(JC_WOOD, U + s * 5.4, 3, m0.v1 - 2.4, 1.2, 6, 1.2, { s: 1 }); P.box(0x5a4030, U + s * 3.2, 2.6, m0.v1 - 3.4, 0.24, 5, 3.4, { r: [0, s * 0.3, 0] }); } P.box(JC_WHITE, U, 7.8, m0.v1 - 2.4, 15, 3.4, 4.4, { s: 1 }).box(JC_WOOD, U, 6.05, m0.v1 - 2.4, 15.4, 0.4, 4.8, {}); for (let k = 0; k < 6; k++) P.box(0x23201c, U - 5 + k * 2, 8, m0.v1 - 0.16, 1, 1.1, 0.12, {}); tiled(P, U, 9.5, m0.v1 - 2.4, 15, 4.4, 2, 1.5); P.box(JC_TILE, U, 11.8, m0.v1 - 2.4, 14, 0.6, 0.8, {}); P.sign('月影城', 'TSUKIKAGE CASTLE', U + 12, 2.2, m0.v1 + 26, 7, 0, '#2b2a33');
  // 城壁・四隅のやぐら
  const a0 = m0.u0 + 4.4, a1 = m0.u1 - 4.4, b0 = m0.v0 + 4.4, b1 = m0.v1 - 4.4; wall(P, a0, a1, 'u', b0, H); wall(P, a0, U - 8, 'u', b1, H); wall(P, U + 8, a1, 'u', b1, H); wall(P, b0, b1, 'v', a0, H); wall(P, b0, b1, 'v', a1, H);
  for (const u of [a0 + 7, a1 - 7]) for (const v of [b0 + 7, b1 - 7]) { P.box(JC_WHITE, u, H + 2.4, v, 10, 4.8, 10, { m: 'concrete', s: 1 }); for (const s of [-1, 1]) for (const q of [-2.6, 0, 2.6]) P.box(0x23201c, u + q, H + 2.8, v + s * 5.02, 1, 1.2, 0.1, {}).box(0x23201c, u + s * 5.02, H + 2.8, v + q, 0.1, 1.2, 1, {}); tiled(P, u, H + 4.8, v, 10, 10, 1.7, 1.5); P.box(JC_WHITE, u, H + 8, v, 6.6, 3, 6.6, { s: 1 }); tiled(P, u, H + 9.5, v, 6.6, 6.6, 1.8, 1.3); P.box(JC_TILE, u, H + 11.6, v, 6, 0.6, 0.8, {}); }
  // 天守: 石の台 + 5 段。まん中に外階段の廊下は作らず、エレベーターで上へ
  const cv = -268;   // 大手門の上から天守が見える近さ
   rampart(P, U - 21, U + 21, cv - 18, cv + 18, 9, H); let y = H + 9; const S = [[32, 26, 6.4], [26, 21, 5.6], [20, 16.4, 5], [15, 12.4, 4.4], [10.6, 9, 4]]; S.forEach(([fw, fd, fh], k) => {
    P.box(JC_WHITE, U, y + fh / 2, cv, fw, fh, fd, { m: 'concrete', s: 1 }).box(JC_WOOD, U, y + 0.7, cv, fw + 0.12, 1.4, fd + 0.12, {}); const n = Math.floor(fw / 3); for (let q = 0; q < n; q++) for (const s of [-1, 1]) { const x = U - fw / 2 + (fw * (q + 0.5)) / n; P.box(q % 3 === 1 ? 0xffd89a : 0x23201c, x, y + fh * 0.56, cv + s * (fd / 2 + 0.04), 1.3, 1.5, 0.12, { m: q % 3 === 1 ? 'lit' : 'plain' }).box(JC_WOOD, x, y + fh * 0.56, cv + s * (fd / 2 + 0.1), 0.12, 1.5, 0.1, {}); } const m = Math.floor(fd / 3.2); for (let q = 0; q < m; q++) for (const s of [-1, 1]) P.box(q % 3 === 0 ? 0xffd89a : 0x23201c, U + s * (fw / 2 + 0.04), y + fh * 0.56, cv - fd / 2 + (fd * (q + 0.5)) / m, 0.12, 1.5, 1.3, { m: q % 3 === 0 ? 'lit' : 'plain' });
    y += fh; tiled(P, U, y, cv, fw, fd, k === 4 ? 2.6 : 2, 2.1 - k * 0.16); if (k === 0 || k === 2) for (const s of [-1, 1]) hafu(P, U, y + 0.2, cv + s * (fd / 2 + 0.6), k ? 7 : 11, k ? 2.6 : 3.8, s); if (k === 1) for (const s of [-1, 1]) for (const q of [-1, 1]) hafu(P, U + q * 6.4, y + 0.2, cv + s * (fd / 2 + 0.6), 6, 2.4, s); y += k === 4 ? 2.6 : 1.5; });
  P.box(JC_TILE, U, y + 0.2, cv, 11.4, 0.8, 1, {}); for (const s of [-1, 1]) P.box(0xe0b23c, U + s * 5.2, y + 1.2, cv, 0.5, 1.6, 0.5, { m: 'metal', r: [0, 0, s * 0.35] }).box(0xe0b23c, U + s * 5.7, y + 2, cv, 1.1, 0.4, 0.3, { m: 'metal', r: [0, 0, s * 0.9] });   // 金のしゃちほこ
  P.box(0x5a4030, U, H + 9 + 32.6, cv, 15.6, 0.2, 13.4, { s: 1 }); stairs(P, U, cv + 18 + 21, 'z-', 22, 0.41, 0.95, 8, 0x9a9686, H); P.lift([U + 12, H + 9, cv + 15.4], [U + 6.4, H + 9 + 32.8, cv + 5.6], ['天守の入口', '天守の見晴らし台']);
  // 桜と灯籠・砂利の道・茶屋
  P.floor(0xb9b09a, U, m0.v1 + 40, 260, 9, 4, 'stone'); for (let k = 0; k < 26; k++) { const s = k % 2 ? 1 : -1; P.tree('sakura', U + s * (13 + Math.floor(k / 2) * 9.4), m0.v1 + 30 + (k % 3) * 8, 7 + r() * 3, 6410 + k); if (k < 12) toro(P, U + s * 6.4, m0.v1 + 24 + Math.floor(k / 2) * 9, 1.1); } for (let k = 0; k < 40; k++) { const a = r() * 6.283, x = U + Math.cos(a) * (128 + r() * 18), z = V - 18 + Math.sin(a) * (178 + r() * 26); if (z < m0.v1 + 18 && z > -512) P.tree(['pine', 'sakura', 'maple'][k % 3], x, z, 7 + r() * 4, 6450 + k); }
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const x = U + s * (34 + (k % 4) * 15), z = -420 + Math.floor(k / 4) * 190 + (k % 3) * 14; P.pipe(0x5a4030, 0.3, [x, H, z], [x + 0.4, H + 4.6, z], 'plain').solid(x, H + 2, z, 0.6, 4, 0.6); for (let q = 0; q < 6; q++) P.box([0xf2b8c8, 0xf7cdd8, 0xe9a3b8][q % 3], x + Math.cos(q * 1.05) * 1.7, H + 4.8 + (q % 3) * 0.7, z + Math.sin(q * 1.05) * 1.7, 2.5, 1.7, 2.5, { r: [q * 0.4, q, 0.3] }); }
  P.block(0x6b4a34, U + 60, 0, -112, 12, 3.2, 7, {}).box(0xffe2b4, U + 60, 1.7, -108.44, 8, 2, 0.1, { m: 'lit' }); tiled(P, U + 60, 3.2, -112, 12, 7, 2, 1.4, 0x54422f); for (let k = 0; k < 3; k++) P.block(0xb03a2a, U + 56 + k * 4, 0, -105, 2.4, 0.45, 0.8, {});
  P.crate(U + 3, H + 9 + 32.7, cv, 3).crate(a0 + 14, H, b0 + 14, 2).crate(U + 62, 0, -118, 1).weeds(-1074, -776, -510, -484, 60, r).bushes(-1072, -1056, -480, -100, 26, r);
}
