// 星見ヶ丘（高級住宅街）の建物: 庭とプールのある邸宅 12 軒・高級店・会員カフェ・バラ園。位置は集落の中心から
import { VILLAS } from './site-list2.js';
import { stairs } from './city-kit.js';
import { HC, chandelier, counter, facing, hedge, lounger, palm, parasol, pendant, plant, pool, rug, screen, sofa, table, walls } from './city-room.js';

const VILLA_LOOK = [[0xf1eee6, 0x7a5236, 0x8a3a35], [0xe3dccf, 0x3b3f44, 0x3d5a70], [0xd8d3ca, 0x8a6140, 0x55684a], [0xefe6d6, 0x5a4030, 0x6d5470]];
export const bollard = (P, x, z, h = 0.7) => P.box(HC.dark, x, h / 2, z, 0.12, h, 0.12, {}).box(0xffe3b0, x, h + 0.08, z, 0.2, 0.16, 0.2, { m: 'beacon' });

/** 邸宅 1 軒（敷地 39 × 36）。f = 門の向き（+1 = 南）、m = 左右の反転 */
export function villa(P, x, z, f, m, k, rnd) {
  const [wall, wood, cloth] = VILLA_LOOK[k % 4], b = (c, dx, y, dz, w, h, d, o) => P.box(c, x + dx * m, y, z + dz * f, w, h, d, o), S = { s: 1, m: 'stone' }, G = { s: 1, m: 'glass' }, X = (u) => x + u * m, Z = (v) => z + v * f, F = f > 0 ? 'z+' : 'z-', B = f > 0 ? 'z-' : 'z+';
  P.floor(HC.lawn, x, z, 39, 36.4, 1.5, 'stone').floor(HC.stone, X(0.2), Z(11), 2.4, 14.6, 2.6, 'stone').floor(0xa9a69c, X(8), Z(11), 6.4, 14.6, 2.2, 'stone');
  b(0xbdb8ac, 0, 0.12, -4, 24.4, 0.24, 15.4, S);
  // 1 階: 居間（ガラス張り・中に入れる）と車庫
  b(wall, 0, 1.84, -11.3, 23.2, 3.2, 0.3, S); for (const u of [-11.5, 11.5]) b(wall, u, 1.84, -4.2, 0.3, 3.2, 14.1, S); b(wall, 4.6, 1.84, -4.2, 0.24, 3.2, 14, S);
  b(wood, -9.7, 1.84, 2.8, 3.4, 3.2, 0.26, S); b(0x9fc0c9, -4.6, 1.84, 2.8, 6.8, 3.2, 0.08, G); b(0x9fc0c9, 3.1, 1.84, 2.8, 3, 3.2, 0.08, G); for (const u of [-8, -4.6, -1.2, 1.6]) b(HC.dark, u, 1.84, 2.84, 0.1, 3.2, 0.14, {});
  b(wood, 8, 3.05, 2.8, 6.8, 0.78, 0.26, S); b(0xb3b0a8, 8, 0.26, -4, 6.6, 0.03, 13.6, { m: 'stone' }); P.car([0x23272b, 0x8c1f24, 0xe7e6e0, 0x2f4a63][k % 4], X(8), Z(-2.4), 'z', { len: 4.5 });
  b(0xe9e5db, 0, 3.6, -4, 25.4, 0.32, 16.4, S); b(wood, 0, 3.6, 4.26, 25.4, 0.36, 0.1, {}); for (const u of [-9, -5, -1, 3]) b(0xffedcf, u, 3.42, 1.6, 0.34, 0.05, 0.34, { m: 'beacon' });
  // 2 階と屋上のテラス（外の階段で上がれる）
  const up = k % 2 ? 3.6 : -3.8; b(wall, up, 5.36, -6.6, 14, 3.2, 9, S); b(0x9fc0c9, up, 5.3, -2.06, 11.4, 2.3, 0.1, { m: 'glass' }); for (const u of [-4, 1.4]) b(0xffe7bd, up + u, 5.3, -2.02, 2.4, 2.1, 0.1, { m: 'lit' }); b(0xe9e5db, up, 7.12, -6.4, 15.6, 0.32, 10.6, S); b(wood, up, 7.12, -1.06, 15.6, 0.36, 0.1, {});
  for (let q = 0; q < 6; q++) b(wood, up + (up > 0 ? -6.9 : 6.9) + (up > 0 ? 1 : -1) * q * 0.26, 5.36, -2, 0.1, 3.2, 0.2, {});
  b(0xa9ccd4, 0, 4.26, 4.05, 25, 0.95, 0.06, G); for (const u of [-12.5, 12.5]) b(0xa9ccd4, u, 4.26, u > 0 ? 1.6 : -4, 0.06, 0.95, u > 0 ? 4.8 : 16, u > 0 ? { m: 'glass' } : G);
  stairs(P, X(13.5), Z(3), f > 0 ? 'z-' : 'z+', 12, 0.313, 0.42, 1.7, 0xcfcac0); for (const u of [-1, 1]) lounger(P, X(-up + u * 1.1), 3.76, Z(-6), F, 0xf0ece4); parasol(P, X(-up + 2.6), 3.76, Z(-6), 0xe9dcc0); plant(P, X(-11.4), 3.76, Z(3), 1.6);
  // 居間
  const y = 0.24; b(0xa98458, -3.4, 0.25, -4.2, 15.6, 0.03, 13.8, { m: 'stone' }); rug(P, X(-6.4), y + 0.03, Z(-4.6), 5.4, 3.6, cloth); sofa(P, X(-6.4), y, Z(-2.4), B, 3.4, 0xd8d2c4); sofa(P, X(-10.2), y, Z(-5), m > 0 ? 'x+' : 'x-', 2.2, 0xd8d2c4); table(P, X(-6.4), y, Z(-5), 1.7, 0.8, 0x4a3a2e, 0.42); screen(P, X(-6.4), y, Z(-10.9), F, 3);
  counter(P, X(2), y, Z(-8), F, 3.6, 0xefece4, 0x3a3d40); b(0xefece4, 1.6, 1.3, -10.9, 5.2, 2.1, 0.6, { s: 1, m: 'stone' }); b(0x2a2d30, 0.4, 1.5, -10.56, 0.8, 0.9, 0.06, { m: 'glass' }); table(P, X(1.2), y, Z(-3.4), 2.2, 1, wood, 0.76, 4); for (const u of [-0.7, 0.7]) pendant(P, X(1.2 + u), 3.4, Z(-3.4), 1.1, 0.3); chandelier(P, X(-6.4), 3.42, Z(-4.6), 0.7);
  plant(P, X(-10.6), y, Z(1.6), 1.9); plant(P, X(3.8), y, Z(1.8), 1.5); for (const u of [-9.6, -2.6]) b(HC.gold, u, 2, -11.1, 1.5, 1.1, 0.06, {}), b([0x4d7a86, 0xb5643f, 0x6b7f4a][(k + (u < -5 ? 1 : 0)) % 3], u, 2, -11.06, 1.3, 0.9, 0.06, {});
  // 庭: プール・植木・灯り
  pool(P, X(-11), 0, Z(11.6), 10.5, 5.2); for (const u of [-13, -10.6]) lounger(P, X(u), 0.04, Z(6.6), F); parasol(P, X(-8.4), 0, Z(6.6), 0xe4d6b8); if (k % 3) palm(P, X(-17.4), Z(6), 6.4); else P.tree('leaf', X(-17), Z(4), 6.5, 300 + k * 13); palm(P, X(15), Z(14.4), 5.6); P.tree(k % 2 ? 'leaf' : 'pine', X(17), Z(-14), 7.5, 520 + k * 17);
  for (const [u, v] of [[-1.6, 6], [-1.6, 10], [-1.6, 14], [2, 6], [2, 10], [2, 14]]) bollard(P, X(u), Z(v), 0.5); for (let q = 0; q < 7; q++) b([0xd46a7a, 0xf0d9e0, 0xe0a83c][q % 3], 3.4, 0.3, 4.8 + q * 1.6, 0.8, 0.46, 0.8, { r: [0, q, 0] });
  hedge(P, x, Z(-17.9), 38.6, 0.9, 1.5); for (const u of [-19, 19]) hedge(P, X(u), z, 0.9, 35, 1.5); hedge(P, X(-11.4), Z(17.8), 14.4, 0.9, 1.1); hedge(P, X(15.4), Z(17.8), 6.6, 0.9, 1.1);
  for (const u of [-3.7, 11.8]) b(0xcfc8ba, u, 0.95, 17.8, 0.7, 1.9, 0.7, S), b(0xffe3b0, u, 2.05, 17.8, 0.4, 0.34, 0.4, { m: 'beacon' });
  return rnd;
}
/** 高級店（ガラスの店。商人は奥の台の後ろに立つ）。入口は南（+z） */
export function salon(P, x, z, w, d, name, sub, c = HC.dark) {
  const x0 = x - w / 2 + 0.4, x1 = x + w / 2 - 0.4, z0 = z - d / 2 + 0.4, z1 = z + d / 2 - 0.4, H = 4.4;
  P.box(0xe7e2d8, x, 0.1, z, w, 0.2, d, { m: 'stone', s: 1 }).box(c, x, H + 0.35, z, w + 0.8, 0.5, d + 0.8, { m: 'stone', s: 1 }).box(HC.gold, x, H + 0.35, z1 + 0.82, w + 0.8, 0.1, 0.06, {});
  P.box(c, x, H / 2 + 0.1, z0, w - 0.8, H, 0.3, { m: 'stone', s: 1 }); for (const s of [-1, 1]) { P.box(0xa9ccd4, s > 0 ? x1 : x0, H / 2 + 0.1, z, 0.1, H, d - 1.2, { m: 'glass', s: 1 }).box(0xa9ccd4, x + s * (w / 4 + 0.6), H / 2 + 0.1, z1, w / 2 - 2, H, 0.1, { m: 'glass', s: 1 }); for (const u of [w / 2 - 0.4, 1.9]) P.box(HC.gold, x + s * u, H / 2 + 0.1, z1, 0.2, H, 0.24, {}); }
  P.sign(name, sub, x, H + 1.5, z1 + 0.5, 7.4, 0, '#1d1a17'); P.box(0x5c1f26, x, 0.215, z + 1, 2.4, 0.03, d - 2, {}); counter(P, x, 0.2, z0 + 3.6, 'z+', 5, 0x2f2a26, HC.gold); chandelier(P, x, H + 0.1, z, 1.2);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = x + s * (w * 0.2 + (k % 2) * 3), b = z1 - 2.6 - k * 3.2; P.box(0xf0ece4, a, 0.65, b, 1, 0.9, 1, { m: 'stone', s: 1 }).box(0xbfdfe6, a, 1.45, b, 0.9, 0.7, 0.9, { m: 'glass' }).box([HC.gold, 0xd8dde0, 0x8c1f24][k], a, 1.32, b, 0.5, 0.16, 0.2, { m: 'metal', r: [0, k + s, 0.3] }).box(0xfff0d0, a, 1.12, b, 0.7, 0.04, 0.7, { m: 'beacon' }); }
  for (const s of [-1, 1]) plant(P, x + s * 2.6, 0.2, z1 + 0.9, 1.6), plant(P, x + s * (w / 2 - 1.4), 0.2, z0 + 1.2, 2); return P;
}
/** 会員カフェ（台の後ろに立つ 2 人の分の台つき）。入口は北（-z） */
export function lounge(P, x, z, w, d, name, sub) {
  const H = 3.8, x0 = x - w / 2 + 0.4, x1 = x + w / 2 - 0.4, z0 = z - d / 2 + 0.4, z1 = z + d / 2 - 0.4;
  P.box(0xb99a6e, x, 0.1, z, w, 0.2, d, { m: 'stone', s: 1 }).box(0xe9e5db, x, H + 0.35, z, w + 1.6, 0.4, d + 1.6, { m: 'stone', s: 1 }).box(HC.wood, x, H + 0.35, z0 - 1.2, w + 1.6, 0.44, 0.1, {}); walls(P, x0, x1, z0, z1, 0.2, H, 0xe3dccf, [['n', x, 5, 2.8], ['n', x - 6.6, 4.6, 0], ['n', x + 6.6, 4.6, 0]]); for (const s of [-1, 1]) P.box(0x9fc0c9, x + s * 6.6, H / 2 + 0.2, z0, 4.6, H, 0.08, { m: 'glass', s: 1 });
  P.sign(name, sub, x, H + 1.35, z0 - 0.9, 6.6, Math.PI, '#3a2c20'); for (const s of [-1, 1]) { counter(P, x + s * 4.5, 0.2, z - 0.2, 'z-', 4, HC.wood, 0xefece4); P.box(0x4a3a2e, x + s * 4.5, 1.3, z1 - 0.5, 5, 2.2, 0.4, { m: 'stone', s: 1 }); for (let k = 0; k < 10; k++) P.box([0x7a2f2a, 0x35563a, HC.gold, 0xd8dde0][k % 4], x + s * 4.5 - 2 + k * 0.44, 1.5 + (k % 3) * 0.4, z1 - 0.74, 0.14, 0.34, 0.14, { m: k % 4 === 3 ? 'glass' : 'plain' }); table(P, x + s * 6, 0.2, z0 + 2.6, 1.2, 1.2, 0xefece4, 0.74, 2); pendant(P, x + s * 6, H + 0.2, z0 + 2.6, 1.2); pendant(P, x + s * 4.5, H + 0.2, z - 0.2, 1.1); }
  return P;
}
/** 段になった噴水 */
export function fountain(P, x, z, r = 3) { for (const [q, y, h, m] of [[r, 0, 0.7, 'stone'], [r * 0.16, 0, 2, 'stone'], [r * 0.48, 1.3, 0.2, 'stone'], [r * 0.26, 2, 0.18, 'stone']]) P.pipe(HC.stone, q, [x, y, z], [x, y + h, z], m); P.pipe(0x3f8fa8, r - 0.3, [x, 0.7, z], [x, 0.74, z], 'water').pipe(0x3f8fa8, r * 0.42, [x, 1.5, z], [x, 1.54, z], 'water'); return P.solid(x, 0.36, z, r * 1.5, 0.72, r * 1.5); }

export function starhill(P, rnd) {
  P.floor(0x8f8d86, 0, 47, 184, 3.8, 2.4).floor(0x8f8d86, 0, -47, 184, 3.8, 2.4); for (const s of [-1, 1]) P.floor(0x8f8d86, s * 48.8, 0, 2.8, 172, 2.3);
  VILLAS.forEach(([x, z], k) => villa(P, x, z, z > 0 ? -1 : 1, x > 0 ? 1 : -1, k, rnd));
  salon(P, 27, -25, 24, 15, '星見サロン', 'STAR SALON'); P.floor(HC.stone, 27, -13, 5, 9, 2.6, 'stone'); lounge(P, -27, 25, 22, 14, '会員カフェ', 'MEMBERS CAFE'); P.floor(HC.stone, -27, 11.4, 5, 13, 2.6, 'stone');
  // バラ園
  P.floor(HC.lawn, 27, 25, 34, 33, 1.5, 'stone'); fountain(P, 27, 25, 3.4); for (const a of [-1, 1]) for (const b of [-1, 1]) { hedge(P, 27 + a * 7, 25 + b * 7.6, 2.6, 2.6, 0.7); for (let k = 0; k < 9; k++) P.box([0xc93a4a, 0xf2c4cc, 0xf4ead8][k % 3], 27 + a * (6 + (k % 3)), 0.86, 25 + b * (6.6 + Math.floor(k / 3)), 0.36, 0.3, 0.36, { r: [0.3, k, 0.2] }); P.block(0xe7e2d8, 27 + a * 6.6, 0, 25 + b * 2.4, 0.5, 0.45, 2, { m: 'stone' }); }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) palm(P, s * 7.4, (k - 1.5) * 38 + 0.5 * s, 7.2); for (let k = 0; k < 8; k++) for (const s of [-1, 1]) bollard(P, s * 3.6, -84 + k * 24, 0.8);
  const st = facing(P, 0, 0, 0, 'z+'); P.pipe(HC.stone, 1.5, [0, 0, 0], [0, 0.5, 0], 'stone').pipe(HC.stone, 0.9, [0, 0.5, 0], [0, 0.9, 0], 'stone').pipe(HC.gold, 0.09, [0, 0.9, 0], [0, 3.4, 0]); for (let k = 0; k < 5; k++) st(HC.gold, 0, 3.7, 0, 0.26, 1.5, 0.12, { m: 'metal', r: [0, 0, k * 1.2566] });
}
