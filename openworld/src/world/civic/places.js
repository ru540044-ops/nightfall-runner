// 道ばたで使える物の場所（純データ + 計算）: キッチンカー・屋台・公衆電話・トイレ・歩道橋
import { chargeAt } from '../charge.js';
import { CX, CZ } from '../jp/grid.js';
import { kindOf as jpKind, lotOf as jpLot, streetH, streetV } from '../jp/plan.js';
import { siteAt } from '../shop/brands.js';
import { BD, BW, HALF as UH, kindOf as usKind, lotOf as usLot } from '../us/plan.js';
import { CIVIC_SITES } from './sites.js';

const mix = (a, b, k) => { let h = (Math.imul(a + 311, 0x9e3779b1) ^ Math.imul(b + 173, 0x85ebca6b) ^ Math.imul(k + 7, 0xc2b2ae35)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
export { mix as spotRnd };
const S4 = [0, 1, 0, -1], C4 = [1, 0, -1, 0];
/** 土地の中の (x, z)（正面 = +z）→ 世界。dir = 0 南・1 東・2 北・3 西 */
export const inLot = ([x0, x1, z0, z1], dir, x, z) => ({ x: (x0 + x1) / 2 + x * C4[dir] + z * S4[dir], z: (z0 + z1) / 2 - x * S4[dir] + z * C4[dir], yaw: [0, Math.PI / 2, Math.PI, -Math.PI / 2][dir] });
/** 日本の駐車場のうち、キッチンカーが来ている所 */
export const kitchenLot = (a, b) => jpKind(a, b) === 'parking' && !siteAt('jp', a, b) && !chargeAt('jp', a, b) && mix(a, b, 1) < 0.5;
/** 向き: jp/build.js の jpFacing と同じ */
export const facing = (l, a, b) => { const s = [l.s, l.e, l.n, l.w], m = Math.max(...s), c = [0, 1, 2, 3].filter((k) => s[k] === m), q = (a * 3 + b) % c.length; return c[q < 0 ? 0 : q]; };
const CITY = new Set(['towers', 'square', 'highrise', 'garage', 'plaza', 'walkup', 'brownstone']);
/** アメリカの歩道の屋台・新聞の箱 [{ kind, x, z, along }]。街区 (i, j) の南の道ばた */
export function usCurb(i, j) { const l = usLot(i, j), k = usKind(i, j), out = []; if (!CITY.has(k)) return out; const z = (j + 1) * BD, H = UH[l.s]; if (l.s > 1 && mix(i, j, 2) < 0.5) out.push({ kind: 'dog', x: i * BW + 37, z: z - H - 2.3, yaw: 0 }); if (l.s && mix(i, j, 3) < 0.6) out.push({ kind: 'paper', x: (i + 1) * BW - 20.5, z: z - H - (l.s === 1 ? 1.4 : 2), yaw: 0 }); return out; }
/** (x, z) の近くの、使える物 [{ kind: 'kitchen' | 'dog' | 'booth' | 'wc', x, z, yaw }]（立つ場所） */
export function usable(land, x, z) {
  const out = []; if (land === 'jp') { const a = Math.floor(x / CX), b = Math.floor(z / CZ); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const p = a + i, q = b + j, s = CIVIC_SITES.jp[p + ',' + q]; if (kitchenLot(p, q)) { const l = jpLot(p, q), d = facing(l, p, q), odd = d % 2, D = odd ? l.r[1] - l.r[0] : l.r[3] - l.r[2]; out.push({ kind: 'kitchen', ...inLot(l.r, d, -0.3, D * 0.2 + 2) }); } if (s) props(out, s[0], jpLot(p, q).r, s[1]); } }
  else { const i = Math.floor(x / BW), j = Math.floor(z / BD); for (let p = i - 1; p <= i + 1; p++) for (let q = j - 1; q <= j + 1; q++) for (const c of usCurb(p, q)) if (c.kind === 'dog') out.push({ ...c, z: c.z + 1.2 }); }
  return out;
}
/** 交番・広場の中の、公衆電話とトイレとキッチンカー（house.js の置き方と同じ） */
function props(out, id, r, dir) { const odd = dir % 2, W = odd ? r[3] - r[2] : r[1] - r[0], D = odd ? r[1] - r[0] : r[3] - r[2]; if (id === 'koban') out.push({ kind: 'booth', ...inLot(r, dir, W / 2 - 1.1, D / 2 - 0.6) }); if (id === 'plaza') out.push({ kind: 'booth', ...inLot(r, dir, -W / 2 + 1.3, D / 2 - 0.5) }, { kind: 'wc', ...inLot(r, dir, W / 2 - 3.1, -D / 2 + 4.7) }, { kind: 'kitchen', ...inLot(r, dir, 0.8, D / 2 - 0.4) }); }
/** 歩道橋をかけるマス（大通り b = 0 と b = 20 と、a = 22 の外がわ） */
export const BRIDGES = new Set(['-12,0', '12,0', '-5,20', '9,20']);
export const bridgeAt = (a, b) => BRIDGES.has(a + ',' + b) && streetH(b, a) === 3 && !!streetV(a, b);
