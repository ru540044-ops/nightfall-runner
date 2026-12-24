// サンゴ・ハーバー: 船着き場・ヨット・遊歩道・灯台（配置だけ。純ロジック）
import { LITS, board, pickOf } from './kit.js';
import { BD, BEACH, BW } from './plan.js';
import { HARBOR } from './wide.js';

const id = (r) => 1 + Math.floor(r() * 9e5);
/** 岸の街区: 石の岸・板の道・店の小屋・やし */
export function marina(P, i, j, r) {
  const cx = (i + 0.5) * BW, cz = (j + 0.5) * BD, x1 = (i + 1) * BW, z0 = j * BD; P.box(0xb9b2a4, cx - 5, -1.45, cz, BW - 10, 3, BD, { m: 'mikage', s: 1 }).box(0xa88a64, cx - 32, 0.14, cz, 22, 0.16, BD, { m: 'ita', s: 1 }).box(0xc9c0ac, cx + 8, 0.12, cz, 50, 0.12, BD, { m: 'paver' }); for (let k = 0; k < 14; k++) P.box(0x3a4046, i * BW + 1.2, 0.7, z0 + 4 + k * 7.4, 0.12, 1.1, 0.12, {}); for (const y of [0.7, 1.2]) for (const s of [-1, 1]) P.box(0x3a4046, i * BW + 1.2, y, cz + s * 28, 0.08, 0.06, 46, {}); for (const s of [-1, 1]) P.solid(i * BW + 1.2, 0.7, cz + s * 28, 0.2, 1.2, 46);
  for (let k = 0; k < 3; k++) { const z = z0 + 18 + k * 34, x = cx + 12, c = pickOf([0xd8442e, 0x18a0a8, 0xf2b01c, 0xf4f0e6, 0x2f5a8a], r); P.box(c, x, 2.2, z, 12, 4.2, 15, { m: 'siding', s: 1 }).mesh('uhip', x, 4.3, z, { w: 15, d: 12, rise: 3, c: 0x5a6a72, layer: 'shingle' }, Math.PI / 2).box(LITS[0], x - 6.06, 1.9, z, 0.1, 2.4, 11, { m: 'lit' }).box(0xf4f0e6, x - 8, 3.3, z, 4.2, 0.12, 14, { r: [0, 0, 0.16] }); for (let q = 0; q < 3; q++) P.mesh('parasol', x - 11, 0.2, z - 5 + q * 5, { c, r: 1.5, h: 2.5 }).drum(0xe9e4d8, x - 11, 0.2, z - 5 + q * 5, 0.6, 0.75, { m: 'plain' }); P.art('h' + ((j * 5 + k * 7) % 32), x - 6.14, 3.7, z, 5, 1.25, -Math.PI / 2); }
  for (let k = 0; k < 7; k++) { P.tree('palm', x1 - 14, z0 + 6 + k * 15, 10 + r() * 4, id(r), 0.1); if (k % 2) P.lamp(cx - 20, z0 + 6 + k * 15, 4.6); else P.mesh('scan', cx - 24, 0.22, z0 + 8 + k * 15, { id: 'bench', s: [1.3, 1, 1] }, -Math.PI / 2); }
}
/** 海の街区: 浮き桟橋と、つながれた船 */
export function docks(P, i, j, r) {
  const x1 = (i + 1) * BW, cz = (j + 0.5) * BD, y = BEACH.sea; for (const s of [-1, 1]) { const z = cz + s * 26; P.box(0xa88a64, x1 - 41, 0, z, 82, 0.3, 3.2, { m: 'ita', s: 1 }); for (let k = 0; k < 6; k++) { const x = x1 - 8 - k * 13.4; P.pipe(0xe6e4da, 0.22, [x, -3.4, z + 1.8], [x, 2, z + 1.8], 'plain'); for (const q of [-1, 1]) { P.box(0xb39a74, x - 6.4, -0.05, z + q * 7, 1, 0.2, 11, { m: 'ita', s: 1 }); if (r() < 0.82) { const l = 9 + r() * 6, sail = r() < 0.55 ? 1 : 0; P.mesh('yacht', x, y, z + q * (3 + l / 2), { l, c2: pickOf([0x1f3f6a, 0xb3202a, 0x23272b, 0x2f7a6a, 0xd8a02c], r), mast: sail }, q > 0 ? 0 : Math.PI).solid(x, y + l * 0.1, z + q * (3 + l / 2), l * 0.24, l * 0.24, l * 0.86); } } } if (s > 0) P.lamp(x1 - 80, z, 4, 1, 0); }
}
/** 港の南の端の灯台と、名前の板 */
export function lighthouse(P) {
  const x = BEACH.x0 + 8, z = (HARBOR[3] + 1) * BD - 9, c = 0xf4f2ea; P.drum(0x9a968a, x, 0, z, 6, 1.6, { m: 'mikage', s: 1 }); for (let k = 0; k < 6; k++) P.drum(k % 2 ? 0xb3202a : c, x, 1.6 + k * 4, z, 3.4 - k * 0.26, 4, { m: 'shikkui', s: 1 }); P.drum(0x23272b, x, 25.6, z, 3, 0.4, { m: 'plain' }).drum(0xffe9a8, x, 26, z, 1.5, 2.6, { m: 'neon' }).drum(0xb3202a, x, 28.6, z, 2.1, 0.4, { m: 'plain' }).mesh('dome', x, 29, z, { r: 2, h: 1.6, c: 0xb3202a, ribs: 8, cap: 0 }); for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; P.pipe(0x23272b, 0.05, [x + Math.cos(a) * 2.8, 26, z + Math.sin(a) * 2.8], [x + Math.cos(a) * 2.8, 27, z + Math.sin(a) * 2.8], 'plain'); }
  const gx = BEACH.x0 + BW - 16, gz = (HARBOR[2] + 3.5) * BD; for (const s of [-1, 1]) P.box(0x2f5a8a, gx, 3.6, gz + s * 8, 0.8, 7.2, 0.8, { m: 'gloss', s: 1 }); board(P, 'b24', gx, 7, gz, 16, Math.PI / 2, 4, 0x1f3f5a);
}
