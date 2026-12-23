// 跡地の、ずっと同じ物（建物の名前の看板・木）を街の部品に足す（純ロジック）。段階で変わる物は ruin-parts*.js。
import { ruinOf } from './ruin-list.js';
import { GREEN } from './ruin-green.js';
const NAMES = { bankhq: [-30, 9.62, -11.55, 15], bankport: [-19, 6.98, -6.7, 9], bankhill: [-19, 6.98, -6.7, 9], cityhall: [-15, 8.3, -20.5, 9], ekimae: [-8.4, 3.4, -11, 6], oldblock: [8.4, 3.4, 42, 6], ichiba: [-26, 5.3, -9.5, 9], church: [-19, 4.6, -7.5, 5], dorm: [-20, 5.1, -18.5, 8], workers: [8.4, 3.4, 33, 5.6] };   // [x, y, z, 幅]
export function ruinStyle(P, id, rnd) {
  const s = ruinOf(id), [x, y, z, w] = NAMES[id], hw = ((s.i1 - s.i0 + 1) * 24) / 2, hd = ((s.j1 - s.j0 + 1) * 26) / 2; if (y < 4) for (const e of [-1, 1]) P.pipe(0x3a4048, 0.1, [x + e * w * 0.42, 0, z - 0.2], [x + e * w * 0.42, y + 1, z - 0.2]);
  P.sign(s.bank ? '第4銀行' : s.name, s.bank ? 'FOURTH BANK' : s.sub, x, y, z, w, 0, s.bank ? '#123a63' : '#3b3f44'); for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.tree('leaf', a * (hw - 4), c * (hd - 9), 5 + rnd() * 3, 1 + Math.floor(rnd() * 1e6));
  for (const [x, z] of GREEN[id]) P.tree('leaf', x, z, 4.6 + rnd() * 2.6, 1 + Math.floor(rnd() * 1e6));
}
