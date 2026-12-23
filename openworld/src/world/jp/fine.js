// 形の名前 → 作る関数の表（純ロジック）。部品の一覧（build.js）の mesh・木・草が、ここの形になる
import { layerOf } from './layers.js';
import { dormer, gableRoof, thatchRoof, tileRoof } from './roof.js';
import { bell, corner, hashira, hei, jewel, koma, koshi, rice, shachi, shoji, slope, tokyo, toriiShape, toroShape } from './solid.js';
import { bikeShape, busShape, trainShape } from './machines.js';
import { vendShape } from './vend.js';
import { carShape, lampShape, poleShape, rockShape, scanShape, signalShape } from './props.js';
import { bushShape, takeShape, treeShape, weedShape } from './trees.js';

/** 丸い土の山。草の写真を貼り、でこぼこにする */
function hill(M, { w, h, d, c, seed }) { const l = layerOf('kusa'), f = (a, b) => 1 + 0.09 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 5 + b * 4 + seed * 2.3); return M.sheet(16, 6, (i, j) => { const a = (i / 16) * 6.28319, b = (j / 6) * 1.5708, q = f(i === 16 ? 0 : a, b), x = Math.sin(a) * Math.cos(b) * w * 0.5 * q, z = Math.cos(a) * Math.cos(b) * d * 0.5 * q; return [x, Math.sin(b) * h * (0.94 + 0.08 * q), z, x, z, 0.8 + 0.24 * (j / 6)]; }, c, l); }
const glow = (M, { w, h, c = 0xffe9c0 }) => M.lathe([[w * 0.7, 0], [w, h * 0.3], [w * 0.9, h * 0.8], [0.01, h]], 8, c, layerOf('lamp'), { flat: false });
export const SHAPES = { roof: tileRoof, dormer, gable: gableRoof, thatch: thatchRoof, torii: toriiShape, toro: toroShape, slope, corner, hei, koshi, shoji, hashira, tokyo, shachi, jewel, bell, koma, rope: (M, o) => rice(M, o.w, 0, 0, o.r), tree: treeShape, take: (M, o, F) => takeShape(M, F, o), bush: bushShape, weed: weedShape, hill, car: carShape, bus: busShape, train: trainShape, vend: vendShape, bike: bikeShape, pole: poleShape, lamp: lampShape, signal: signalShape, glow, scan: scanShape, rock: rockShape };
