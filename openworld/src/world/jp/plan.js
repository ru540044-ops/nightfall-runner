// 日本の地図の設計（純ロジック）。マス (a, b) ごとに「何を建てるか」と「どの線が道か」を決める。
// 日本の中の座標 (u, v): u = 東、v = 南。原点は星渡の大交差点。マス (a, b) は u: 24a..24(a+1)・v: 26b..26(b+1)。道は、マスの境の線の上を通る。
import { CX, CZ, GY } from './grid.js';
import { CORE, WA0, WA1, WB0, WB1, buildNet, inCore, inWide, netH, netV, rail2, typeAt, wideKind, wideRiver } from './wide.js';

export const JX = 0, JZ = 0;                       // 星渡の大交差点が、世界の原点
export const A0 = WA0, A1 = WA1, B0 = WB0, B1 = WB1; // マスの範囲（9.8 × 8.4 km）。まん中の街 = CORE、外側 = wide.js
export const AVE_V = [-46, -22, 0, 22, 46], AVE_H = [-42, -22, 0, 20, 38]; // 大通りの線
export const RING = { a0: -31, a1: 30, b0: -8, b1: 26, c: 4 };             // 高架の環状線が通るマス。c = 角の広さ
export const RIVER = [31, 32];                     // さくら川が通る列
const z = (id, name, en, a0, a1, b0, b1, map, pad, o = {}) => ({ id, name, en, a0, a1, b0, b1, map, pad, u0: a0 * CX, u1: (a1 + 1) * CX, v0: b0 * CZ, v1: (b1 + 1) * CZ, ...o });
/** 見どころ。pad = UV 拠点の場所 (u, v)。ground = 地面の色。並び順 = 拠点の番号なので、足す時は最後に足す */
export const ZONES = [
  z('airport', 'あさひ空港', 'ASAHI AIRPORT', 24, 59, -56, -44, '#6f7681', [880, -1196], { ground: 0x6d7174 }),
  z('station', '星渡駅', 'HOSHIWATARI STATION', -5, 4, -8, -6, '#8a8f96', [-60, -138], { ground: 0x8d8f8c }),
  z('tower', '日の出電波塔', 'SUNRISE TOWER', 8, 16, -20, -12, '#c9503a', [306, -352], { ground: 0x5f7a45 }),
  z('castle', '月影城', 'TSUKIKAGE CASTLE', -45, -33, -20, -4, '#5d7f54', [-900, -140], { ground: 0x6b7d4c }),
  z('shrine', 'ほむら神社の山', 'HOMURA SHRINE', -10, 9, -56, -44, '#4a7a4a', [30, -1120], { ground: 0x4f6b3a }),
  z('temple', '夕凪寺・五重塔', 'YUNAGI PAGODA', 32, 44, -19, -6, '#8a6a4a', [930, -196], { ground: 0x8f8a72 }),
  z('bamboo', '青竹の森', 'BAMBOO GROVE', -45, -24, -56, -44, '#5f9a4a', [-820, -1186], { ground: 0x4d6636 }),
  z('danchi', 'こだま台団地', 'KODAMADAI HOUSING', 32, 44, 2, 17, '#a89f8c', [924, 262], { ground: 0x7d8464 }),
  z('village', 'かやぶきの里', 'KAYABUKI VILLAGE', -60, -24, 39, 55, '#8aa04a', [-1010, 1040], { ground: 0x66793f }),
  z('port', 'みさき港・朝市', 'MISAKI PORT', 2, 59, 40, 55, '#3f7f9a', [560, 1110], { ground: 0x7c7f80 }),
];
/** 見どころではない所の拠点 [u, v, 名前]。道の線の交わる所（道の上）に置く */
export const TOWN_PADS = [[96, 104, '星渡繁華街'], [432, 208, 'かみなり電気街'], [-480, 390, '西の住宅街'], [-1128, 312, '山手の住宅街'], [1200, 650, '東の住宅街'], [-624, -780, '北の住宅街']];
/** 夜にライトアップする見どころ */
export const LIT_UP = new Set(['castle', 'shrine', 'temple', 'tower']);
export const zoneOf = (a, b) => ZONES.find((q) => a >= q.a0 && a <= q.a1 && b >= q.b0 && b <= q.b1) || null;
export const zoneAt = (x, zz, pad = 0) => { const u = x - JX, v = zz - JZ; return ZONES.find((q) => u > q.u0 - pad && u < q.u1 + pad && v > q.v0 - pad && v < q.v1 + pad) || null; };
/** 拠点の場所（世界の座標） */
export const jpPads = () => [...ZONES.map((q) => q.pad), ...TOWN_PADS].map(([u, v]) => ({ x: u + JX, y: GY, z: v + JZ }));

const jpMix = (a, b, k = 0) => { let h = (Math.imul(a + 977, 0x9e3779b1) ^ Math.imul(b + 613, 0x85ebca6b) ^ Math.imul(k + 31, 0xc2b2ae35)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
export const chance = (a, b, k = 0) => (jpMix(a, b, k) % 10007) / 10007;
export const cellSeed = (a, b) => 1 + (jpMix(a, b, 99) % 2147480000);
export const inJp = inWide;
export const isRiver = (b) => b === RIVER[0] || b === RIVER[1];
/** 川のマスか（外側の西の山には、川は無い） */
export const riverAt = (a, b) => isRiver(b) && (inCore(a, b) || (wideRiver(a, b) && typeAt(a, b) !== 'sea'));
/** 環状線のマス: 'h' 東西にまっすぐ・'v' 南北にまっすぐ・'c' 角（4 × 4 マス）・null */
export function railCell(a, b) {
  const { a0, a1, b0, b1, c } = RING; if (a < a0 || a > a1 || b < b0 || b > b1) return rail2(a, b);
  if ((a < a0 + c || a > a1 - c) && (b < b0 + c || b > b1 - c)) return 'c';
  return b === b0 || b === b1 ? 'h' : a === a0 || a === a1 ? 'v' : null;
}
const downtown = (a, b) => a >= -14 && a <= 13 && b >= -7 && b <= 13;
const denki = (a, b) => a >= 14 && a <= 21 && b >= 2 && b <= 13;
const yoko = (a, b) => a >= -21 && a <= -15 && b >= 3 && b <= 9;
const LAND = { downtown, denki, yoko }, WIDE_Q = { bay: 'bay', new: 'newtown', mall: 'newtown', danchi: 'newtown', station: 'bay', expo: 'bay', fair: 'bay', aqua: 'bay', museum: 'bay', stadium: 'bay', villa: 'newtown', bayside: 'bay', factory: 'industry', tanks: 'industry', depot: 'industry', power: 'industry', quay: 'industry', onsen: 'onsen', field: 'country', farm: 'country', tea: 'country', solar: 'country', golf: 'country', wood: 'forest', beach: 'shore', sea: 'shore' };
export const quarter = (a, b) => (!inCore(a, b) ? WIDE_Q[typeAt(a, b)] || 'outer' : coreQuarter(a, b));
const coreQuarter = (a, b) => Object.keys(LAND).find((k) => LAND[k](a, b)) || (Math.max(Math.abs(a), Math.abs(b - 6)) < 24 ? 'inner' : 'outer');
/** マスに建てる物の種類 */
export function kindOf(a, b) {
  if (!inCore(a, b)) return net() && wideKind(a, b);
  const q = zoneOf(a, b); if (q) return 'zone'; if (isRiver(b)) return 'river'; const r = railCell(a, b); if (r) return r === 'c' ? 'railcorner' : 'rail';
  const k = chance(a, b, 1), t = quarter(a, b);
  if (t === 'downtown') { const near = Math.hypot(a + 0.5, (b + 0.5) * 1.05); return near < 1.2 ? 'screen' : k < 0.05 && near > 4 ? 'parking' : near < 9 && k > 0.7 ? 'tower' : 'zakkyo'; }
  if (t === 'denki') return k < 0.12 ? 'tower' : 'zakkyo'; if (t === 'yoko') return 'yoko';
  if (t === 'inner') return k < 0.34 ? 'mansion' : k < 0.5 ? 'zakkyo' : k < 0.56 ? 'konbini' : k < 0.61 ? 'parking' : k < 0.66 ? 'park' : 'house';
  const far = b > 33 || b < -44 || Math.abs(a) > 52; return k < 0.035 ? 'konbini' : k < 0.075 ? 'park' : k < 0.1 ? 'parking' : k < 0.15 ? 'mansion' : k < 0.19 ? 'shrine' : far && k < 0.42 ? 'field' : 'house';
}
const same = (a, b, c, d) => { const p = zoneOf(a, b); return !!p && p === zoneOf(c, d); };
const busy = (a, b) => { const t = quarter(a, b); return t === 'downtown' || t === 'denki'; };
let made = false; const net = () => { if (!made) { made = true; buildNet({ v: coreV, h: coreH }); } return true; };
export const streetV = (k, b) => net() && netV(k, b), streetH = (k, a) => net() && netH(k, a);
/** まん中の街の、南北の道（線 k の、列 b の所）: 0 なし・1 せまい道・2 町なかの道・3 大通り。川の上では橋になる */
function coreV(k, b) {
  if (same(k - 1, b, k, b)) return 0; if (AVE_V.includes(k)) return 3;
  if (isRiver(b)) return ((k % 6) + 6) % 6 === 3 ? 1 : 0; const l = railCell(k - 1, b), r = railCell(k, b); if (l === 'c' && r === 'c') return 0;
  return busy(k - 1, b) || busy(k, b) ? 2 : 1;
}
/** まん中の街の、東西の道（線 k の、行 a の所） */
function coreH(k, a) {
  if (same(a, k - 1, a, k) || k === RIVER[1]) return 0; if (AVE_H.includes(k)) return 3;
  const l = railCell(a, k - 1), r = railCell(a, k); if (l === 'c' && r === 'c') return 0; return busy(a, k - 1) || busy(a, k) ? 2 : 1;
}
/** 交差点（南北の線 a と東西の線 b）の、4 本の道の広さ { n, s, w, e } */
export const armsAt = (a, b) => ({ n: streetV(a, b - 1), s: streetV(a, b), w: streetH(b, a - 1), e: streetH(b, a) });
/** 信号のある交差点か: 大通りどうし・大通りと町なかの道（1 本おき）・大通りとせまい道（6 本に 1 本） */
export function signalAt(a, b) {
  const q = armsAt(a, b), v = Math.max(q.n, q.s), h = Math.max(q.w, q.e), hi = Math.max(v, h), lo = Math.min(v, h); if (hi < 3 || !q.n || !q.s || !q.w || !q.e) return false; if (lo === 3) return true;
  if (a <= CORE.a0 || a > CORE.a1 || b <= CORE.b0 || b > CORE.b1) return ((v === 3 ? b - 2 : a) % 12) === 0; const k = v === 3 ? b : a; return lo === 2 ? (k & 1) === 0 : ((k % 6) + 6) % 6 === 3;
}
export const HALF = [0, 2.7, 3.2, 7.2];     // 道の半分の幅（車の通る所）
export const BACK = [0, 3.4, 4.8, 10];      // 道の真ん中から、建物の土地まで
/** 建物を建てられる土地 [u0, u1, v0, v1] と、四方の道 { w, e, n, s } */
export function lotOf(a, b) {
  const w = streetV(a, b), e = streetV(a + 1, b), n = streetH(b, a), s = streetH(b + 1, a);
  return { w, e, n, s, r: [a * CX + BACK[w], (a + 1) * CX - BACK[e], b * CZ + BACK[n], (b + 1) * CZ - BACK[s]] };
}
/** 区画 (n, t) に入る日本のマスの、左上 (a, b) */
export const chunkCell = (n, t) => [n * 2, t * 2];
/** 川の底と水面の高さ（地面から）・川の岸の線 v */
export const BED = -3.4, WATER = -2.5, BANK = [RIVER[0] * CZ + 9.5, (RIVER[1] + 1) * CZ - 9.5];
