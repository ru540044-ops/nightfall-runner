// 日本の道ばたに足す物（配置だけ。純ロジック）: マンホール・カーブミラー・自転車置き場・キッチンカー・歩道橋・バス停
import { bikes, busStop, kitchenCar, manhole, mirror } from '../civic/street.js';
import { bridgeAt, kitchenLot, spotRnd } from '../civic/places.js';
import { stairs } from './city-kit.js';
import { CX, CZ } from './grid.js';
import { HALF, signalAt, streetH, streetV } from './plan.js';

const GR = 0x4f7f6a, ST = 0xb9c0c2, KIT = [0xf2a45c, 0x8ac4b4, 0xe87a7a, 0x7a9ad0, 0xf2d06a];
/** 歩道橋: 大通り（北の道 b）をまたぐ。階段は北側が西へ、南側が東へ下りる */
function bridge(P, a, b) {
  const u = a * CX + 12, v = b * CZ, H = 5.1, n = 17, rise = H / n, run = 0.36, L = n * run, z = 8.7; P.box(GR, u, H - 0.32, v, 2.4, 0.4, z * 2 + 1.7, { m: 'gloss' }).box(0x8a8d8a, u, H - 0.06, v, 2.2, 0.12, z * 2 + 1.7, { m: 'concrete', s: 1 });
  for (const s of [-1, 1]) {
    const w = v + s * z, k = s < 0 ? -1 : 1; stairs(P, u + k * (1.2 + L), w, k < 0 ? 'x+' : 'x-', n, rise, run, 1.6, 0x9a9d98); P.pipe(ST, 0.2, [u - k * 0.7, 0, w], [u - k * 0.7, H - 0.5, w], 'metal').solid(u - k * 0.7, 2, w, 0.4, 4, 0.4).box(0x9a9d98, u - k * 0.7, 0.12, w, 0.8, 0.24, 0.8, { m: 'concrete' });
    // 手すり: 橋の上と、階段の反対の端
    for (const y of [0.35, 0.72, 1.12]) { P.pipe(GR, 0.035, [u + s * 1.12, H + y, v - z - s * 0.85], [u + s * 1.12, H + y, v + z - s * 0.85], 'gloss').pipe(GR, 0.035, [u - 1.12, H + y, w + s * 0.85], [u + 1.12, H + y, w + s * 0.85], 'gloss'); } P.solid(u + s * 1.2, H + 0.6, v - s * 0.85, 0.3, 1.2, z * 2).solid(u, H + 0.6, w + s * 0.96, 2.3, 1.2, 0.3); for (let t = 0; t < 9; t++) P.pipe(GR, 0.03, [u + s * 1.12, H, v - z - s * 0.85 + t * 2.175], [u + s * 1.12, H + 1.12, v - z - s * 0.85 + t * 2.175], 'gloss');
    P.box(0x1f5ab8, u + s * 1.24, H - 0.1, v, 0.05, 0.62, 5.2, { m: 'gloss' }).box(0xf4f4f0, u + s * 1.27, H - 0.1, v, 0.02, 0.12, 4.2, {});
  }
}
export function streetMore(P, a, b, l, kind, stops) {
  const u = a * CX, v = b * CZ, R = (k) => spotRnd(a, b, k); if (l.w && R(4) < 0.45) manhole(P, u + (R(5) < 0.5 ? 0.9 : -0.9), v + 9 + R(6) * 9); if (l.n === 3 && R(7) < 0.5) manhole(P, u + 8 + R(8) * 9, v + (R(9) < 0.5 ? 3.4 : -3.4));
  if (l.w === 1 && l.n === 1 && !signalAt(a, b) && R(10) < 0.34) mirror(P, u + HALF[1] + 0.32, v + HALF[1] + 0.32, -2.356, 0);
  const here = (z) => stops.some((q) => q.px >= u && q.px < u + CX && Math.abs(q.pz - z) < 3); if (kind === 'zakkyo' || kind === 'tower' || kind === 'konbini') { if (l.n === 3 && R(11) < 0.3 && !bridgeAt(a, b) && !here(v + 8.5)) bikes(P, u + (streetV(a, b) > 1 ? 16.2 : 15.4), v + 8.5, 4, 0, 0.14); if (l.s === 3 && R(12) < 0.3 && !bridgeAt(a, b + 1) && !here(v + CZ - 8.4)) bikes(P, u + 8.4, v + CZ - 8.4, 4, 0, 0.14); }
  if (bridgeAt(a, b)) bridge(P, a, b); for (const q of stops) if (q.px >= u && q.px < u + CX && q.pz >= v && q.pz < v + CZ) busStop(P, q.px, q.pz, q.yaw);
}
/** 駐車場の手前のキッチンカー（T = 正面が +z の道具） */
export const lotCar = (T, a, b, D) => kitchenLot(a, b) && kitchenCar(T, 0, D * 0.2, KIT[Math.floor(spotRnd(a, b, 13) * KIT.length)]);
