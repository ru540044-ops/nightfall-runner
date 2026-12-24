// アメリカの自然: 松の森・キャンプ場・湖・赤い岩山・谷の見はらし台（配置だけ。純ロジック）
import { LITS, US_CARS, board, pickOf, plot, stalls } from './kit.js';
import { BD, BW } from './plan.js';
import { house } from './suburb.js';
import { reliefAt } from '../relief.js';
import { LAKE_TOP, VIEW, lakeR, lakeY } from './wide.js';

const id = (r) => 1 + Math.floor(r() * 9e5), RED = [0xf0a070, 0xe49464, 0xf4b080, 0xd88858], LOG = 0x6e4a30;
const rock = (P, x, z, s, r, c, y = 0) => { P.mesh('rock', x, y - s * 0.12, z, { w: s * 1.6, h: s, d: s * 1.3, seed: r() * 6, c, red: RED.includes(c) ? 1 : 0 }, r() * 6); if (s > 1.2) P.solid(x, y + s * 0.4, z, s, s * 0.8, s); };
/** 森の地面と、松・岩・茂み。keep(x, z) = 置かない所 */
export function pines(P, [x0, x1, z0, z1], r, n = 24, keep = null) {
  P.box([0x5e6640, 0x667046, 0x58603c][Math.floor(r() * 3)], (x0 + x1) / 2, 0.02, (z0 + z1) / 2, x1 - x0, 0.1, z1 - z0, { m: 'scrub' }); const at = (o) => [x0 + o + r() * (x1 - x0 - o * 2), z0 + o + r() * (z1 - z0 - o * 2)];
  for (let k = 0; k < n; k++) { const [x, z] = at(3); if (!keep?.(x, z)) P.tree(r() < 0.86 ? 'pine' : 'leaf', x, z, 9 + r() * 12, id(r)); } for (let k = 0; k < 6; k++) { const [x, z] = at(4), s = 0.6 + r() * r() * 3; if (!keep?.(x, z)) rock(P, x, z, s, r, 0x8d8a80); } for (let k = 0; k < 5; k++) { const [x, z] = at(4); if (!keep?.(x, z)) P.bushes(x - 3, x + 3, z - 3, z + 3, 2, r); }
}
/** 丸太小屋。正面 = +z */
export function cabin(T, x, z, r, w = 8, d = 7) {
  const c = pickOf([LOG, 0x7a5236, 0x5f4028], r), h = 3; T.block(0x8a8678, x, 0, z, w + 0.3, 0.5, d + 0.3, { m: 'mikage' }); T.box(c, x, 0.5 + h / 2, z, w, h, d, { m: 'ita', s: 1 }); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) T.pipe(c, 0.17, [x - w / 2 - 0.35, 0.75 + k * 0.5, z + s * (d / 2 + 0.02)], [x + w / 2 + 0.35, 0.75 + k * 0.5, z + s * (d / 2 + 0.02)], 'ita');
  T.mesh('ugable', x, 0.5 + h, z, { w, d, rise: 2.6, c: pickOf([0x3f4a3a, 0x4a4038, 0x6a3a2a], r), wall: c, side: 'ita', out: 0.9, trim: 0x5a4030 }); const f = z + d / 2; T.box(0x8a6a48, x, 0.4, f + 1.2, w, 0.2, 2.4, { m: 'ita', s: 1 }).box(0x3a2a20, x - 1.4, 1.55, f + 0.2, 1, 2.1, 0.1, {}); for (const s of [-1, 1]) T.pipe(c, 0.12, [x + s * (w / 2 - 0.2), 0.5, f + 2.2], [x + s * (w / 2 - 0.2), 3, f + 2.2], 'ita'); T.box(0x4a4038, x, 3.15, f + 1.3, w + 0.8, 0.12, 2.8, { r: [0.12, 0, 0] });
  T.box(LITS[0], x + 1.6, 2, f + 0.2, 1.6, 1.1, 0.1, { m: 'lit' }).box(0xffd898, x - 0.6, 2.4, f + 0.3, 0.18, 0.3, 0.18, { m: 'beacon' }).block(0x8a8678, x + w / 2 + 0.5, 0, z - 1, 1.1, 6.6, 1.4, { m: 'mikage' });
}
/** キャンプ場: 小屋・テント・たき火・キャンピングカー */
export function camp(P, rect, r) {
  const { T, W, D } = plot(P, rect, 2); pines(P, rect, r, 16, (x, z) => { const [a, b, c, d] = rect; return Math.abs(x - (a + b) / 2) < W * 0.36 && Math.abs(z - (c + d) / 2) < D * 0.36; }); T.box(0xa8987a, 0, 0.09, 6, 8, 0.06, D - 14, { m: 'jari' }); for (let k = 0; k < 3; k++) cabin(T, (k - 1) * 22, -D * 0.22, r);
  for (let k = 0; k < 5; k++) { const x = -26 + k * 13, z = 12 + (k % 2) * 9, c = pickOf([0xd8642c, 0x2f7a8a, 0xd8b02c, 0x6a8a3a], r); if (Math.abs(x) < 5) continue; T.mesh('ugable', x, 0.12, z, { w: 3.4, d: 2.8, rise: 1.8, c, wall: c, side: 'cloth', layer: 'cloth', out: 0.05, trim: c }).solid(x, 0.7, z, 2.6, 1.4, 1.6); }
  for (const x of [-13, 15]) { for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283; T.mesh('rock', x + Math.sin(a) * 1.1, 0, Math.cos(a) * 1.1 + 2, { w: 0.6, h: 0.45, d: 0.5, seed: k, c: 0x7d7a70 }, a); } T.box(0xff7a2a, x, 0.3, 2, 0.7, 0.4, 0.7, { m: 'neon', r: [0.3, 0.7, 0.2] }); for (const s of [-1, 1]) T.pipe(LOG, 0.24, [x - 1.4, 0.3, 2 + s * 2.6], [x + 1.4, 0.3, 2 + s * 2.6], 'ita'); } T.car(pickOf(US_CARS, r), 6, D / 2 - 12, 'z', { len: 5 }).car(0xf0ece0, -7, D / 2 - 14, 'z', { len: 5 });
}
/** 湖の街区 1 つ: 岸と底・水面・岸の木 */
export function lakeBlock(P, i, j, r) {
  const x = (i + 0.5) * BW, z = (j + 0.5) * BD, wet = [0, 1, 2, 3, 4, 5, 6, 7, 8].some((k) => lakeR(x + ((k % 3) - 1) * BW * 0.5, z + (Math.floor(k / 3) - 1) * BD * 0.5) < 1.08); P.mesh('bank', x, 0, z, { x, z, w: BW, d: BD }); if (wet) P.box(0x2f6f86, x, LAKE_TOP - 0.05, z, BW, 0.1, BD, { m: 'water' });
  for (let k = 0; k < 26; k++) { const a = x + (r() - 0.5) * (BW - 20), b = z + (r() - 0.5) * (BD - 20), t = lakeR(a, b); if (t < 1.1 || (Math.abs(a - 2208) < 62 && b > -2630)) continue; P.tree(r() < 0.8 ? 'pine' : 'leaf', a, b, 9 + r() * 11, id(r)); } for (let k = 0; k < 8; k++) { const a = x + (r() - 0.5) * BW * 0.9, b = z + (r() - 0.5) * BD * 0.9, t = lakeR(a, b); if (t > 0.97 && t < 1.12) rock(P, a, b, 0.7 + r() * 1.6, r, 0x8d8a80, lakeY(a, b)); }
}
/** 湖の南の岸: 大きなロッジ・桟橋・貸しボート */
export function lakeSide(P) {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, x = 2208, T = plot(P, [x - 60, x + 60, -2596, -2404], 0).T, D = 192; P.box(0xa8987a, x, 0.09, -2414, 100, 0.08, 34, { m: 'jari' }); board(P, 'b10', x + 30, 4, -2400, 9, 0, 4); for (const q of [-1, 1]) P.block(LOG, x + 30 + q * 4, 0, -2400.4, 0.4, 5.6, 0.4, { m: 'ita' }); stalls(T, -44, 13, D / 2 - 12, r, { full: 0.5 }); stalls(T, 4, 13, D / 2 - 12, r, { full: 0.5 });
  // ロッジ
  T.block(0x8a8678, 0, 0, 40, 40, 0.9, 16, { m: 'mikage' }).box(LOG, 0, 4.4, 40, 38, 7, 14, { m: 'ita', s: 1 }).mesh('ugable', 0, 7.9, 40, { w: 38, d: 14, rise: 5.6, c: 0x3f4a3a, wall: LOG, side: 'ita', out: 1.4, trim: 0x5a4030 }); for (const q of [-1, 1]) T.mesh('ugable', q * 11, 7.9, 40, { w: 17, d: 9, rise: 4.2, c: 0x3f4a3a, wall: 0x8a6a48, side: 'ita', out: 1, trim: 0x5a4030 }, Math.PI / 2).block(0x8a8678, q * 20, 0, 40, 2.2, 15, 2.6, { m: 'mikage' });
  for (const q of [-1, 1]) { const f = 40 + q * 7.05; for (let k = 0; k < 9; k++) for (const y of [2.6, 6]) T.box(k % 3 === 1 ? LITS[0] : 0x33454f, -16 + k * 4, y, f, 2, 1.7, 0.1, { m: k % 3 === 1 ? 'lit' : 'glass' }); T.box(0x8a6a48, 0, 0.8, 40 + q * 10, 38, 0.3, 6, { m: 'ita', s: 1 }); for (let k = 0; k < 8; k++) T.pipe(LOG, 0.2, [-18 + k * 5.14, 0.9, 40 + q * 12.6], [-18 + k * 5.14, 4.4, 40 + q * 12.6], 'ita'); T.box(0x3f4a3a, 0, 4.6, 40 + q * 10, 39, 0.2, 6.6, { m: 'shingle', r: [q * 0.1, 0, 0] }).block(0x8a8678, 0, 0, 40 + q * 14, 6, 0.45, 2, { m: 'mikage' }); }
  // 桟橋とボート
  const z0 = -2590, y = 0.35, len = 74; for (let k = 0; k < len / 8; k++) { const z = z0 - 4 - k * 8; P.box(0xa88a64, x, y - 0.1, z, 4, 0.24, 8, { m: 'ita', s: 1 }); for (const q of [-1, 1]) P.pipe(0x5a4a3a, 0.16, [x + q * 1.9, -3, z], [x + q * 1.9, 1.1, z], 'ita'); if (k % 3 === 1) P.lamp(x + 1.8, z, 3.4, -1, 0); } for (const z of [-2630, -2658]) { P.box(0xa88a64, x, y - 0.1, z, 34, 0.24, 3, { m: 'ita', s: 1 }); for (let k = 0; k < 4; k++) P.pipe(0x5a4a3a, 0.16, [x - 16 + k * 10.6, -3, z + 1.4], [x - 16 + k * 10.6, 1, z + 1.4], 'ita'); }
  for (let k = 0; k < 6; k++) { const a = x + [-14, -8, 7, 13, -11, 11][k], z = k < 4 ? -2636 - (k % 2) * 0.4 : -2664, big = k > 3; P.mesh('yacht', a, LAKE_TOP, z - (big ? 3 : 0), { l: big ? 11 : 6.4, c2: pickOf([0xb3202a, 0x1f6a8a, 0xd8a02c], r), mast: big ? 1 : 0 }, Math.PI).solid(a, LAKE_TOP + 0.6, z - (big ? 3 : 0), big ? 2.6 : 1.5, 1.6, big ? 10 : 6); }
  for (let k = 0; k < 7; k++) { const a = x - 46 + k * 4.4; P.mesh('yacht', a, 0.3, -2588, { l: 4.6, open: 1, c: pickOf([0xd8442e, 0x2f8fb0, 0xf2b01c, 0x5a8a3a], r), c2: 0xf4f0e6 }, 0.2); } for (let k = 0; k < 5; k++) P.mesh('scan', x + 18 + k * 7, 0.05, -2584, { id: 'bench', s: [1.3, 1, 1] }, Math.PI); for (const q of [-1, 1]) for (let k = 0; k < 2; k++) cabin(T, q * (38 + k * 12), 4 + k * 22, r); void house;
}
/** 赤い岩山の街区: しま模様の地面・大岩・まばらな草 */
export function redrock(P, [x0, x1, z0, z1], r, road, bare = false) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; P.mesh('rocky', x, 0, z, { x, z, w, d }); if (bare) return; const at = (o = 4) => [x0 + o + r() * (w - o * 2), z0 + o + r() * (d - o * 2)]; for (let k = 0; k < 9; k++) { const [a, b] = at(6); rock(P, a, b, 0.8 + r() * r() * 5, r, pickOf(RED, r)); } for (let k = 0; k < 4; k++) { const [a, b] = at(); P.bushes(a - 2, a + 2, b - 2, b + 2, 1, r); } P.weeds(x0 + 2, x1 - 2, z0 + 2, z1 - 2, road ? 22 : 8, r);
  if (road) for (let k = 0; k < 5; k++) { const [a, b] = at(5); P.mesh('cactus', a, 0, b, { h: 2.4 + r() * 3, seed: Math.floor(r() * 50) }, r() * 6).solid(a, 1.5, b, 0.5, 3, 0.5); } const q = r(); if (q < 0.16) spire(P, ...at(24), r); else if (q < 0.22) arch(P, ...at(30), r);
}
const liftAt = (x, z) => reliefAt('us', x, z, [0, 0, 0])[2];
/** 細く立った岩（けずり残り）と、すその岩 */
export function spire(P, x, z, r) { const w = 11 + r() * 8, h = 20 + r() * 22; P.mesh('column', x, 0, z, { w, h, seed: 1 + r() * 9, lift: liftAt(x, z) }, r() * 6).solid(x, h * 0.45, z, w * 0.6, h * 0.95, w * 0.6).solid(x, 1.6, z, w * 1.2, 3.4, w * 1.2); for (let k = 0; k < 6; k++) { const a = r() * 6.28, d = w * 1.1 + r() * 7; rock(P, x + Math.cos(a) * d, z + Math.sin(a) * d, 1.2 + r() * 2.6, r, pickOf(RED, r)); } }
/** 岩の橋（アーチ）。下を歩いてくぐれる */
export function arch(P, x, z, r) { const R = 13 + r() * 6, h = R * 1.15, t = 4.2 + r() * 1.4, turn = r() < 0.5, at = (u, y, w, a, d) => P.solid(x + (turn ? 0 : u), y, z + (turn ? u : 0), turn ? d : w, a, turn ? w : d); P.mesh('bridge', x, 0, z, { R, h, t, seed: 1 + r() * 9, lift: liftAt(x, z) }, turn ? -Math.PI / 2 : 0); for (const q of [-1, 1]) { at(q * R, 2.5, t * 2.4, 7, t * 2.2); at(q * R * 0.9, h * 0.52, t * 1.7, h * 0.36, t * 1.4); } at(0, h - 1.2, R * 1.3, t * 1.3, t * 1.2); for (let k = 0; k < 5; k++) rock(P, x + (r() - 0.5) * R * 3, z + (r() - 0.5) * R * 3, 0.9 + r() * 2, r, pickOf(RED, r)); }
/** 谷の見はらし台: 駐車場・売店・ガラスの張り出し */
export function canyonView(P) {
  let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, x0 = VIEW[0] * BW, x1 = (VIEW[1] + 1) * BW, z0 = -BD, z = z0 + BD / 2, e = x1 - 4; P.box(0xa8876a, (x0 + x1) / 2 + 2, 0.07, z, x1 - x0 - 12, 0.14, BD - 22, { m: 'jari', s: 1 }).box(0x5a5652, x0 + 62, 0.15, z, 112, 0.06, 60, { m: 'roadold' }); const T = plot(P, [x0, x1, z0, 0], 0).T; for (const q of [-12, 12]) stalls(T, -86, 18, q, r, { full: 0.35 });
  // 売店
  const c = 0xb5714a, hx = x0 + 146, hz = z0 + 32; P.box(c, hx, 2.4, hz, 26, 4.8, 13, { m: 'shikkui', s: 1 }).box(0xa8643f, hx, 5, hz, 27, 0.6, 14, { m: 'shikkui', s: 1 }).box(LITS[0], hx, 1.8, hz + 6.55, 18, 2.6, 0.1, { m: 'lit' }); for (let k = 0; k < 8; k++) P.pipe(LOG, 0.16, [hx - 12 + k * 3.4, 4.3, hz + 6], [hx - 12 + k * 3.4, 4.3, hz + 7.8], 'ita'); board(P, 'b11', hx, 6.8, hz + 6.4, 11, 0, 4); P.block(0xa8643f, hx - 15, 0, hz - 2, 7, 9, 8, { m: 'shikkui' });
  // 谷のふちの柵と、張り出した台（東側）
  for (let k = 0; k < 12; k++) { const q = z0 + 12 + k * 7.2; if (Math.abs(q - z) > 3) P.pipe(0x6a5a4c, 0.09, [e, 0, q], [e, 1.15, q], 'plain'); } for (const y of [0.6, 1.1]) P.pipe(0x6a5a4c, 0.06, [e, y, z0 + 12], [e, y, z - 3], 'plain').pipe(0x6a5a4c, 0.06, [e, y, z + 3], [e, y, z0 + 91], 'plain'); P.solid(e, 0.6, z0 + 29, 0.2, 1.2, 36).solid(e, 0.6, z0 + 74, 0.2, 1.2, 36);
  const E = 7222, m = (e + E) / 2, L = E - e; P.box(0x4a5258, m, -0.4, z, L, 0.6, 6.4, { m: 'metal' }).box(0xb9d4da, m, 0.05, z, L + 1, 0.12, 6, { m: 'gloss', s: 1 }); for (let k = 0; k <= 7; k++) { const x = e + (k * L) / 7; P.box(0xe6eaec, x, 0.11, z, 0.16, 0.02, 6, { m: 'metal' }); for (const q of [-1, 1]) P.pipe(0xe6eaec, 0.05, [x, 0.2, z + q * 3], [x, 1.35, z + q * 3], 'metal'); } for (const y of [0.5, 0.78, 1.06, 1.35]) { for (const q of [-1, 1]) P.pipe(0xe6eaec, y > 1.2 ? 0.06 : 0.03, [e, y, z + q * 3], [E, y, z + q * 3], 'metal'); P.pipe(0xe6eaec, y > 1.2 ? 0.06 : 0.03, [E, y, z - 3], [E, y, z + 3], 'metal'); } for (const q of [-1, 1]) P.solid(m, 0.8, z + q * 3, L, 1.4, 0.24); P.solid(E, 0.8, z, 0.24, 1.4, 6).solid(m, 0.05, z, L, 0.12, 6);
  for (let k = 0; k < 4; k++) { const q = z0 + 20 + k * 20; P.pipe(0x4a5a62, 0.12, [e - 2, 0, q], [e - 2, 1.3, q], 'metal').box(0x2f4a5a, e - 1.8, 1.45, q, 0.6, 0.34, 0.34, { m: 'gloss' }); P.mesh('scan', e - 6, 0.14, q + 6, { id: 'bench', s: [1.3, 1, 1] }, Math.PI / 2); } for (let k = 0; k < 3; k++) P.pipe(0xc9cdce, 0.09, [x0 + 128 + k * 3, 0, z0 + 66], [x0 + 128 + k * 3, 9, z0 + 66], 'metal').box([0xb3202a, 0x1f3f7a, 0xd8a02c][k], x0 + 129.3 + k * 3, 7.9, z0 + 66, 2.4, 1.5, 0.05, {});
}
