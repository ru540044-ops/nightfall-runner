// アメリカの街「サンタルナ」の設計（純ロジック）。1 街区 = 4 × 4 マス（96 × 104 m）。街区 (i, j) は x: 96i..96(i+1)・z: 104j..104(j+1)。
import { makeRidge } from './ridge.js';
// 西が海、北が丘、東が砂漠。原点 = ルナ・スクエア（大きな画面のある交差点）。右側通行。
import { CX, CZ } from '../jp/grid.js';
import { HARBOR, LAKE, WI0, WI1, WJ0, WJ1, buildNet, inCore, lakeY, netH, netV, outer, outerKind } from './wide.js';

export const N = 4, BW = CX * N, BD = CZ * N;                 // 街区のマスの数・大きさ
export const I0 = WI0, I1 = WI1, J0 = WJ0, J1 = WJ1;            // 街区の範囲（約 9.2 × 10 km。まん中の街の外は wide.js が決める）
export const SHORE = -12;                                     // 砂浜の列。これより西は海
export const FWY = { i: 5, x: (5 + 0.5) * BW, half: 13, top: 7.2, ramp: [13.2, 19.4], z0: J0 * BD, z1: (J1 + 1) * BD };   // 高架の高速道路
/** 高速の出入り口: side 1 = 東側（北行き）・-1 = 西側（南行き）、up = 上る向き（z）、j = 街区 */
export const RAMPS = [{ side: 1, up: -1, j: 1 }, { side: 1, up: 1, j: -2 }, { side: -1, up: 1, j: -2 }, { side: -1, up: -1, j: 1 }, { side: 1, up: -1, j: 7 }, { side: -1, up: -1, j: 7 }, { side: 1, up: 1, j: -8 }, { side: -1, up: 1, j: -8 }, ...[1, -1].flatMap((side) => [[-1, -19], [1, -26], [1, 23], [-1, 33]].map(([up, j]) => ({ side, up, j })))];
export const RUN = [10, 92];                                  // 坂の始まりと終わり（街区の中の z）
const z = (id, name, i0, i1, j0, j1, map, ground, o = {}) => ({ id, name, i0, i1, j0, j1, map, ground, x0: i0 * BW, x1: (i1 + 1) * BW, z0: j0 * BD, z1: (j1 + 1) * BD, ...o });
/** 見どころ。中に道は通らない */
export const ZONES = [
  z('park', 'ルナ・パーク', 1, 2, -3, -2, '#6fa75a', 'lawn'), z('hills', 'サンタルナの丘', -7, 4, -17, -11, '#a89a62', 'scrub'), z('airport', 'サンタルナ国際空港', 6, 13, 6, 12, '#8a9098', 'street'),
  z('port', 'コンテナ港', -11, -8, 8, 12, '#7d8a94', 'concrete'), z('stadium', 'ルナ・フィールド', -9, -8, -6, -6, '#7fae62', 'concrete'), z('school', 'サンタルナ高校', 1, 2, 7, 7, '#b98a5a', 'lawn'), z('lake', 'セリーナ湖', ...LAKE, '#b9cc98', 'lawn'),
];
export const zoneOf = (i, j) => ZONES.find((q) => i >= q.i0 && i <= q.i1 && j >= q.j0 && j <= q.j1) || null;
const mix = (a, b, k = 0) => { let h = (Math.imul(a + 1201, 0x9e3779b1) ^ Math.imul(b + 733, 0x85ebca6b) ^ Math.imul(k + 17, 0xc2b2ae35)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
export const chance = (i, j, k = 0) => (mix(i, j, k) % 10007) / 10007;
export const blockSeed = (i, j) => 1 + (mix(i, j, 77) % 2147480000);
const AVE_V = [SHORE + 1, -6, 0, 3, 10], AVE_H = [-10, -4, 0, 5];
/** 街区の雰囲気 */
export function quarter(i, j) {
  if (!inCore(i, j)) return zoneOf(i, j) ? 'zone' : outer(i, j); if (i < SHORE) return 'sea'; if (i === SHORE) return 'beach'; if (i === FWY.i) return 'freeway'; if (zoneOf(i, j)) return 'zone';
  if (i >= -4 && i <= 2 && j >= -3 && j <= 2) return 'downtown'; if (i >= 10) return 'desert'; if ((j === 4 || j === 5) && i >= -9 && i <= 9) return 'strip'; if (i <= -10) return 'coast';
  if ((i >= -7 && i <= -5 && j >= -3 && j <= 3) || (j === 3 && i >= -7 && i <= 4) || ((i === 3 || i === 4) && j >= -3 && j <= 2)) return 'brick'; return 'suburb';
}
/** 街区に建てる物 */
export function kindOf(i, j) {
  const q = quarter(i, j), k = chance(i, j, 1), d = Math.hypot(i + 0.5, j + 0.5); if (q === 'zone') return zoneOf(i, j).id; if (!inCore(i, j)) return outerKind(i, j); if (i === -3 && j === -4) return 'museum'; if (i === -10 && j === 1) return 'aquarium';
  if (q === 'downtown') return d < 1 ? 'square' : i === -3 && j === 0 ? 'cityhall' : d < 2.4 ? (k < 0.62 ? 'towers' : 'highrise') : k < 0.34 ? 'towers' : k < 0.8 ? 'highrise' : k < 0.9 ? 'garage' : 'plaza';
  if (q === 'brick') return i === 4 && j === 3 ? 'chinatown' : k < 0.7 ? 'walkup' : k < 0.86 ? 'brownstone' : 'court'; if (q === 'strip') return ['diner', 'gas', 'mall', 'motel', 'burger', 'cinema', 'cars', 'mall'][(((i * 3 + j * 5) % 8) + 8) % 8];
  if (q === 'coast') return j >= 6 ? 'warehouse' : k < 0.5 ? 'bungalow' : k < 0.8 ? 'surf' : 'hotel'; if (q === 'desert') return i === 10 && j === 0 ? 'route' : k < 0.12 ? 'trailers' : k < 0.2 ? 'wind' : 'sand'; if (q === 'suburb') return k < 0.05 ? 'church' : k < 0.12 ? 'playground' : k < 0.16 ? 'gas' : 'homes'; return q;
}
const quiet = new Set(['sea', 'beach', 'edge']), sameZone = (a, b, c, d) => { const p = zoneOf(a, b); return !!p && p === zoneOf(c, d); }, CITY = new Set(['downtown', 'brick', 'strip']);
const width = (p, q, ave) => (ave ? 3 : CITY.has(p) || CITY.has(q) || p === 'freeway' || q === 'freeway' ? 2 : 1), mod = (v) => ((v % N) + N) % N;
/** まん中の街の、南北の道（街区 i の西側の線、行 j の所） */
function coreV(i, j) {
  const p = quarter(i - 1, j), q = quarter(i, j); if (p === 'beach') return 3; if (quiet.has(p) || quiet.has(q) || sameZone(i - 1, j, i, j)) return 0; if (p === 'desert' && q === 'desert') return 0; return width(p, q, AVE_V.includes(i));
}
/** 東西の道（街区 j の北側の線、列 i の所） */
function coreH(j, i) {
  const p = quarter(i, j - 1), q = quarter(i, j); if (quiet.has(p) || quiet.has(q) || sameZone(i, j - 1, i, j)) return 0; if (p === 'desert' && q === 'desert' && j !== 0) return 0; return width(p, q, AVE_H.includes(j));
}
buildNet({ q: quarter, zone: zoneOf, v: coreV, h: coreH });
/** 南北の道（線 k の、マスの列 b の所）: 0 なし・1 住宅街・2 街なか・3 大通り */
export const streetV = (k, b) => (mod(k) ? 0 : netV(k / N, Math.floor(b / N)));
/** 東西の道（線 k の、マスの行 a の所） */
export const streetH = (k, a) => (mod(k) ? 0 : netH(k / N, Math.floor(a / N)));
export const armsAt = (a, b) => ({ n: streetV(a, b - 1), s: streetV(a, b), w: streetH(b, a - 1), e: streetH(b, a) });
/** 信号のある交差点: 街なかの道どうし・大通りと交わる所。住宅街どうしは「止まれ」 */
export function signalAt(a, b) { if (mod(a) || mod(b)) return false; const q = armsAt(a, b); if (!q.n || !q.s || !q.w || !q.e) return false; const v = Math.max(q.n, q.s), h = Math.max(q.w, q.e); if (Math.max(v, h) < 2 || v + h <= 3) return false; const i = a / 4, j = b / 4; return Math.min(v, h) > 1 || inCore(i, j) || inCore(i - 1, j - 1) || (i + j) % 3 === 0; }   // 外側の大通りと細い道は、3 つに 1 つだけ信号
export const HALF = [0, 4.3, 6.2, 8.8], BACK = [0, 7.4, 10, 13.4], WALK = [0, 6.3, 8.4, 11.4], LANES = [[], [1.7], [1.8], [2.1, 5.6]], SPEED = [0, 8.4, 9.6, 14];
/** 街区の、まわりの道の幅と、道を除いた土地 [x0, x1, z0, z1] */
export function lotOf(i, j) { const a = i * N, b = j * N, w = streetV(a, b), e = streetV(a + N, b), n = streetH(b, a), s = streetH(b + N, a); return { w, e, n, s, r: [i * BW + BACK[w], (i + 1) * BW - BACK[e], j * BD + BACK[n], (j + 1) * BD - BACK[s]] }; }
/** 砂浜の傾き: x が西へ行くほど低い */
export const BEACH = { x0: SHORE * BW, x1: (SHORE + 1) * BW - 24, low: -2.6, sea: -1.15 };
export const shoreY = (x) => (x > BEACH.x1 ? 0 : Math.max(-3.4, ((BEACH.x1 - x) / (BEACH.x1 - BEACH.x0)) * BEACH.low));
/** 高速の坂の高さ（坂でなければ null） */
export function rampY(x, zz) {
  const s = x > FWY.x ? 1 : -1, o = (x - FWY.x) * s; if (o < FWY.ramp[0] || o > FWY.ramp[1]) return null; const j = Math.floor(zz / BD), q = RAMPS.find((r) => r.side === s && r.j === j); if (!q) return null;
  const t = (zz - j * BD - RUN[0]) / (RUN[1] - RUN[0]); if (t < 0 || t > 1) return (q.up > 0 ? t > 1 : t < 0) ? null : 0;   // 上の端から先は「固い箱」の橋。下を通る道の高さは変えない
  return FWY.top * (q.up > 0 ? t : 1 - t);
}
/** ハーバー（船着き場）の前の岸か */
export const marinaAt = (zz) => zz > HARBOR[2] * BD && zz < (HARBOR[3] + 1) * BD;
/** 固い箱が無い所の、地面の高さ */
/** 山の高さ */
const H = ZONES.find((q) => q.id === 'hills'); export const hillY = makeRidge({ zone: H, west: BEACH.x1 + 30 });
export const floorY = (x, zz) => x < BEACH.x1 ? (x > BEACH.x0 && ((zz > 8 * BD && zz < 13 * BD) || marinaAt(zz)) ? 0 : shoreY(x)) : x > 1740 && zz < -2400 ? lakeY(x, zz) : rampY(x, zz) ?? hillY(x, zz);
/** 街灯や歩道の無い、田舎の街区 */
export const RURAL = new Set(['desert', 'mesa', 'farm', 'pines', 'ghost', 'view']);
export const inUs = (i, j) => i >= I0 && i <= I1 && j >= J0 && j <= J1;
