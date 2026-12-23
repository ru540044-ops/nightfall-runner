// 形の名前 → 作る関数の表と、部品の一覧から区画 1 つ分の頂点を作る関数（純ロジック）
import { GY } from './city-bounds.js';
import { isPhoto, layerOf } from './jp-layers.js';
import { createMesher } from './jp-mesh.js';
import { dormer, gableRoof, thatchRoof, tileRoof } from './jp-roof.js';
import { bell, corner, hashira, hei, jewel, koma, koshi, rice, shachi, shoji, slope, tokyo, toriiShape, toroShape } from './jp-solid.js';

import { bikeShape, busShape, trainShape } from './jp-machines.js';
import { vendShape } from './jp-vend.js';
import { carShape, lampShape, poleShape, rockShape, scanShape, signalShape } from './jp-props.js';
import { LIT_UP, zoneAt } from './jp-plan.js';
import { bushShape, takeShape, treeShape, weedShape } from './jp-trees.js';

export const SHAPES = { roof: tileRoof, dormer, gable: gableRoof, thatch: thatchRoof, torii: toriiShape, toro: toroShape, slope, corner, hei, koshi, shoji, hashira, tokyo, shachi, jewel, bell, koma, rope: (M, o) => rice(M, o.w, 0, 0, o.r), tree: treeShape, take: (M, o, F) => takeShape(M, F, o), bush: bushShape, weed: weedShape, hill, car: carShape, bus: busShape, train: trainShape, vend: vendShape, bike: bikeShape, pole: poleShape, lamp: lampShape, signal: signalShape, glow: (M, { w, h, c = 0xffe9c0 }) => M.lathe([[w * 0.7, 0], [w, h * 0.3], [w * 0.9, h * 0.8], [0.01, h]], 8, c, layerOf('glow'), { flat: false }), scan: scanShape, rock: rockShape };
/** 丸い土の山。草の写真を貼り、でこぼこにする */
function hill(M, { w, h, d, c, seed }) { const l = layerOf('kusa'), f = (a, b) => 1 + 0.09 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 5 + b * 4 + seed * 2.3); return M.sheet(16, 6, (i, j) => { const a = (i / 16) * 6.28319, b = (j / 6) * 1.5708, q = f(i === 16 ? 0 : a, b), x = Math.sin(a) * Math.cos(b) * w * 0.5 * q, z = Math.cos(a) * Math.cos(b) * d * 0.5 * q; return [x, Math.sin(b) * h * (0.94 + 0.08 * q), z, x, z, 0.8 + 0.24 * (j / 6)]; }, c, l); }
/** この部品を、写真の質感の側（1 つにまとめた形）で描くか */
const PLANT = new Set(['tree', 'bush', 'weed', 'hill']);
export const isFine = (p) => p.t === 'mesh' || PLANT.has(p.t) || (p.t === 'box' && (isPhoto(p.m) || p.m === 'stone')) || (p.t === 'pipe' && isPhoto(p.m));
/** 近くでだけ描く小さい物（最後にまとめて作り、遠い区画と影では描かない） */
const SMALL = new Set(['koma', 'glow', 'rope', 'bike', 'vend']), isSmall = (p) => p.t === 'weed' || (p.t === 'mesh' && (SMALL.has(p.kind) || (p.kind === 'scan' && p.o.id !== 'lampA')));
/** list → { solid: 建物の頂点, leaf: 葉の頂点 }（無ければ null）。main = 小さい物を除いた番号の数。(cx, cz) = 区画の中心 */
export function buildFine(list, cx, cz) {
  const zone = zoneAt(cx, cz), lit = !!zone && LIT_UP.has(zone.id), GROUND = new Set(['jari', 'kusa', 'ishidatami']);   // 夜のライトアップ: 見どころの建物（地面と木は除く）と、桜
  const M = createMesher(cx, cz), F = createMesher(cx, cz), put = (kind, x, y, z, o, yaw = 0) => { F.at(x, GY + y, z, yaw); SHAPES[kind](M.at(x, GY + y, z, yaw), o, F); }, MI = layerOf('mikage'), FL = layerOf('ishidatami');
  let main = [0, 0]; for (const small of [false, true]) { if (small) main = [M.tris * 3, F.tris * 3]; for (const p of list) {
    if (p.low || !isFine(p) || isSmall(p) !== small) continue; const fl = p.t === 'tree' ? p.kind === 'sakura' : lit && !PLANT.has(p.t) && !(p.t === 'box' && (GROUND.has(p.m) || p.h < 0.3)); M.flood(fl && p.t !== 'tree'); F.flood(fl);
    if (p.t === 'mesh') put(p.kind, p.x, p.y, p.z, p.o, p.yaw || 0);
    else if (p.t === 'tree') { put('tree', p.x, p.y0 || 0, p.z, p); for (let k = 0; k < 4; k++) { const a = (p.seed * 0.7 + k * 2.4) % 6.28, q = 0.6 + ((p.seed * (k + 3)) % 10) * 0.16; put('weed', p.x + Math.cos(a) * q, p.y0 || 0, p.z + Math.sin(a) * q, { h: 0.55 + (k % 3) * 0.15, a: (a / 6.28) % 1 }); } }
    else if (p.t === 'bush') put('bush', p.x, 0, p.z, p); else if (p.t === 'weed') put('weed', p.x, 0, p.z, p);
    else if (p.t === 'hill') put('hill', p.x, p.y, p.z, { ...p, seed: (p.x * 0.37 + p.z * 0.19) % 6.28 }, p.r ? p.r[1] : 0);
    else if (p.t === 'box' && p.m === 'stone' && p.r && p.w < 3) { const s = Math.abs(p.x * 1.7 + p.z * 0.9); put('rock', p.x, p.y - p.h * 0.55, p.z, { w: p.w * 1.1, h: p.h, d: p.d * 1.1, seed: s, c: p.c }, s % 6.28); }
    else if (p.t === 'box') { const l = isPhoto(p.m) ? layerOf(p.m) : p.h < 0.3 ? FL : MI; M.at(p.x, GY + p.y - p.h / 2, p.z).box(0, p.h / 2, 0, p.w, p.h, p.d, p.c, l, p.r, p.k || null); }
    else M.at(p.x, GY, p.z).tube([p.a, p.b].map((q) => [q[0] - p.x, q[1], q[2] - p.z]), p.r, p.r > 0.5 ? 14 : 8, p.c, layerOf(p.m));
  } }
  return { solid: M.verts ? { ...M.done(), main: main[0] } : null, leaf: F.verts ? { ...F.done(), main: main[1] } : null };
}
