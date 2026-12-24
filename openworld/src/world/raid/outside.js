// 美術館の外側（配置だけ。純ロジック）。日本は白いモダンな箱、アメリカは石の柱の建物
import { JP_CARS } from '../jp/bits.js';
import { id, stalls } from '../jp/outer-kit.js';
import { MUSEUM, museumDoors } from './sites.js';

/** 入口・看板・大きな絵の旗・段・裏口は、両方の国で同じ作り */
function common(P, q, land, wall, m) {
  const f = q.z + q.d / 2, D = museumDoors(land); P.box(0xd8d4c8, q.x, 0.08, f + 5, 26, 0.16, 9, { m: 'granite' }); for (let k = 0; k < 3; k++) P.box(0xc8c4b8, q.x, 0.05 + k * 0.05, f + 3.4 - k * 0.5, 15 - k, 0.1 + k * 0.1, 3 - k * 0.8, { m: 'granite' });
  P.box(0x14181c, q.x, 2, f + 0.06, 8, 4, 0.12, { m: 'glass' }).box(0xffe8c0, q.x, 2, f + 0.02, 7.6, 3.7, 0.06, { m: 'lit' }); for (const s of [-4, -1, 1, 4]) P.box(0x2a2d31, q.x + s, 2, f + 0.16, 0.12, 4, 0.12, {}); P.box(0xf6f2e8, q.x, 5.5, f + 0.3, 17.4, 2.3, 0.3, { m: 'shikkui' }).art(land === 'us' ? 'yn1' : 'yn0', q.x, 5.5, f + 0.47, 16.4, 2, 0).box(0xfff0d0, q.x, 6.8, f + 0.5, 17, 0.08, 0.1, { m: 'neon' });
  [[-0.38, 0], [-0.24, 3], [0.24, 7], [0.38, 1]].forEach(([k, n]) => { const x = q.x + k * q.w; P.box(0x2a2d31, x, 6, f + 0.24, 6.3, 4.8, 0.14, { m: 'gloss' }).art('yp' + n, x, 6, f + 0.33, 6, 4.48, 0).box(0xfff2d0, x, 8.7, f + 0.7, 3, 0.08, 0.12, { m: 'neon' }); });
  const b = D.back; P.box(0x5a5e64, b.x + 0.62, 1.1, b.z, 0.12, 2.2, 1.3, { m: 'metal' }).box(wall, b.x - 0.1, 2.7, b.z, 1.5, 0.14, 2.4, { m }).box(0xffd890, b.x + 0.5, 2.5, b.z, 0.1, 0.16, 0.5, { m: 'lamp' }).art('yk0', b.x + 0.54, 1.75, b.z, 0.9, 0.22, -Math.PI / 2);
}
/** 前庭: 池・像・木・ベンチ */
function garden(P, x, z, w, r, tree) { P.box(0xcfcabc, x, 0.18, z, 16, 0.36, 7, { m: 'granite', s: 1 }).box(0x3f8aa8, x, 0.37, z, 15.2, 0.03, 6.2, { m: 'water' }).drum(0xd8d4c8, x, 0.3, z, 0.9, 0.7, { m: 'granite' }); for (let k = 0; k < 13; k++) { const a = -1.15 + k * 0.19; P.pipe(0xd8dcde, 0.05, [x + Math.sin(a) * 0.3, 0.6, z], [x + Math.sin(a) * 2.2, 0.7 + Math.cos(a) * 1.7, z + Math.sin(k * 0.9) * 0.5], 'metal'); } for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { P.tree(tree, x + s * (w * 0.24 + k * w * 0.1), z + (k % 2) * 3 - 1, 7 + r() * 2.5, id(r)); P.mesh('scan', x + s * (w * 0.2 + k * w * 0.1), 0.18, z - 4.6, { id: 'bench', s: [1.3, 1, 1] }, 0); } for (const s of [-1, 1]) P.lamp(x + s * 11, z - 4.4, 4.6, 0, 1); }
export function museumJp(P, [u0, u1, v0, v1], r) {
  const q = MUSEUM.jp, W = u1 - u0, m = (u0 + u1) / 2, f = q.z + q.d / 2; P.floor(0xc9c6ba, m, (v0 + v1) / 2, W, v1 - v0, 3, 'granite').block(0xf4f3ee, q.x, 0, q.z, q.w, q.h, q.d, { m: 'shikkui' }).box(0xffffff, q.x, q.h + 0.35, q.z + 2, q.w + 6, 0.7, q.d + 8, { m: 'shikkui', s: 1 }).block(0xe4e4de, q.x + 9, q.h + 0.7, q.z - 3, 26, 5, 18, { m: 'concrete' }).box(0x2a3a44, q.x + 9, q.h + 3.2, q.z + 6.05, 24, 3.4, 0.12, { m: 'glass' });
  for (const s of [-1, 1]) for (const k of [0.49, 0.32]) P.pipe(0xf0efe8, 0.22, [q.x + s * k * q.w, 0, f + 5], [q.x + s * k * q.w, q.h, f + 5], 'plain'); for (let k = 0; k < 9; k++) P.box(0xd8d6cc, q.x - q.w / 2 - 0.04, q.h / 2, q.z - q.d / 2 + 2 + k * 3.8, 0.1, q.h, 0.12, {}).box(0xd8d6cc, q.x + q.w / 2 + 0.04, q.h / 2, q.z - q.d / 2 + 2 + k * 3.8, 0.1, q.h, 0.12, {});
  common(P, q, 'jp', 0xf4f3ee, 'shikkui'); garden(P, q.x, f + 24, W, r, 'maple'); for (let k = 0; k < 9; k++) P.tree(k % 2 ? 'sakura' : 'leaf', u0 + 5 + (k * (W - 10)) / 8, v1 - 3.4, 6.5 + r() * 2, id(r)); stalls(P, m, v0 + 8, 34, r, JP_CARS, 0.4);
}
export function museumUs(P, [x0, x1, z0, z1], r) {
  const q = MUSEUM.us, f = q.z + q.d / 2, c = 0xeee6d4; P.box(0xb8b0a0, (x0 + x1) / 2, 0.06, (z0 + z1) / 2, x1 - x0, 0.12, z1 - z0, { m: 'paver', s: 1 }).box(0x86a852, (x0 + x1) / 2, 0.14, z1 - 13, x1 - x0 - 8, 0.06, 14, { m: 'lawn' }).block(c, q.x, 0, q.z, q.w, q.h, q.d, { m: 'granite' }).box(0xd8ceb8, q.x, q.h + 0.4, q.z, q.w + 1.6, 0.8, q.d + 1.6, { m: 'granite', s: 1 }).box(0xd8ceb8, q.x, 0.4, q.z, q.w + 1, 0.8, q.d + 1, { m: 'granite' });
  P.box(0xe6dcc6, q.x, q.h - 2.4, f + 3, 24, 1.8, 6, { m: 'granite', s: 1 }).mesh('dome', q.x, q.h + 0.8, q.z, { r: 8, h: 6.4, c: 0x6a9a8a, ribs: 16, cap: 0 }); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = q.x + s * (5.2 + k * 3); P.pipe(0xf4eede, 0.52, [x, 0.3, f + 5.2], [x, q.h - 3.3, f + 5.2], 'plain').box(0xe6dcc6, x, 0.25, f + 5.2, 1.4, 0.5, 1.4, { m: 'granite' }).box(0xe6dcc6, x, q.h - 3.5, f + 5.2, 1.4, 0.4, 1.4, { m: 'granite' }); }
  common(P, q, 'us', c, 'granite'); garden(P, q.x, f + 15, x1 - x0, r, 'leaf'); for (let k = 0; k < 7; k++) P.tree('palm', x0 + 4 + (k * (x1 - x0 - 8)) / 6, z1 - 2.6, 9 + r() * 3, id(r)); 
}
