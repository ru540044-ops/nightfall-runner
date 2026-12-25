// 日本の地図の外側（純ロジック）。6 × 6 マス（144 × 156 m）の「街区」ごとに何の土地かを決め、道の網を 1 枚の表にする。
// 座標は「決まりの座標」。街区 (I, J) = マス a: 6I..6I+5・b: 2+6J..7+6J。まん中の街（CORE）は plan.js が受け持つ。
import { RELIEF, noise, reliefAt } from '../relief.js';
import { CX, CZ } from './grid.js';
import { PASS } from './pass-line.js';

export const WA0 = -204, WA1 = 203, WB0 = -226, WB1 = 97;       // マスの範囲（9.8 × 8.4 km）
export const CORE = { a0: -60, a1: 59, b0: -58, b1: 55 };
export const HWY = { a: 60, x: 61 * CX, b0: -106, b1: 67, top: 7.2, half: 8.7 };   // 都市高速（南北にまっすぐ。2 列分）。両端は、地面へ下りる
export const INTER = [-82, -22, 38], RAMP = [9, 13.2], RUN = [12, 80];                // 出入り口のある大通り・坂の幅の範囲・坂の始まりと長さ
/** 出入り口 B の坂の高さ 0..1（1 を超えたら、合流の平らな所） */
export const rampT = (B, z) => (Math.abs(z - B * CZ) - RUN[0]) / RUN[1];
/** 高架の両端の坂の高さ */
export const endT = (z) => (Math.min(z - HWY.b0 * CZ, (HWY.b1 + 1) * CZ - z) - RUN[0]) / RUN[1];
/** 坂道の上の、地面の高さ（坂でなければ null） */
export function hwyY(x, z) {
  const d = Math.abs(x - HWY.x); if (d > RAMP[1] || z < HWY.b0 * CZ || z > (HWY.b1 + 1) * CZ) return null; if (d <= HWY.half) { const t = endT(z); return t < 1 ? HWY.top * Math.max(0, t) : null; }
  if (d < RAMP[0]) return null; for (const B of INTER) { const t = rampT(B, z); if (t < 1) return HWY.top * Math.max(0, t); } return null;
}
export const LINE2 = { a0: 66, a1: 113, b0: -104, b1: 53, c: 4 };   // みなと線が通るマス
export const RIVER_A = -150;                                          // さくら川の始まり（ここから東）
export const blockI = (a) => Math.floor(a / 6), blockJ = (b) => Math.floor((b - 2) / 6);
export const inCore = (a, b) => a >= CORE.a0 && a <= CORE.a1 && b >= CORE.b0 && b <= CORE.b1;
export const inWide = (a, b) => a >= WA0 && a <= WA1 && b >= WB0 && b <= WB1;
/** 海が始まる街区の行 */
export const seaRow = (I) => (I <= -11 ? 12 : I <= -5 ? 11 : I < 0 ? 10 : I < 10 ? 9 : 13);

/** 道の間隔（マス）。0 = 道は引かない（大通りだけ通す） */
export const STEP = { core: 1, house: 3, new: 3, bay: 3, onsen: 3, field: 6, farm: 6, tea: 6, solar: 6, golf: 6, mall: 6, school: 6, danchi: 6, bigpark: 6, station: 6, factory: 6, tanks: 6, depot: 6, power: 6, beach: 6, bayside: 6, quay: 6, expo: 6, fair: 6, aqua: 6, museum: 6, stadium: 6, villa: 3, wood: 0, sea: 0 };
const TOWNY = new Set(['core', 'house', 'new', 'bay', 'mall', 'school', 'danchi', 'station', 'factory', 'tanks', 'depot', 'power', 'bayside', 'quay', 'expo', 'fair', 'aqua', 'museum', 'stadium', 'villa', 'beach', 'bigpark', 'onsen']);
const n2 = (I, J, s) => noise(I * 0.37 + 11.3, J * 0.37 + 5.9, s), pick = (I, J, s) => { let h = (Math.imul(I + 97, 0x9e3779b1) ^ Math.imul(J + 61, 0x85ebca6b) ^ Math.imul(s + 5, 0xc2b2ae35)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
/** 決まった場所の街区 'I,J' */
const FIXED = { '1,-17': 'bigpark', '2,-17': 'mall', '0,-17': 'mall', '1,-18': 'bigpark', '2,-18': 'bigpark', '-4,-16': 'school', '6,-19': 'school', '13,-15': 'school', '14,-18': 'station', '15,-19': 'mall', '15,8': 'station', '16,9': 'expo', '17,9': 'expo', '17,10': 'fair', '17,6': 'stadium', '18,9': 'aqua', '18,10': 'museum', '13,-5': 'villa', '14,-5': 'villa', '13,-4': 'villa', '14,-4': 'villa', '11,0': 'station', '-19,-5': 'school', '29,2': 'power', '-16,4': 'mall', '20,-3': 'mall' };
function typeRaw(I, J) {
  if (I === -34 || I === 33 || J === -38) return J >= seaRow(I) ? 'sea' : 'wood'; const sea = seaRow(I); if (J >= sea) return 'sea'; const f = FIXED[I + ',' + J]; if (f) return f;
  if (J === sea - 1) return I < -28 ? 'wood' : I < 0 ? 'beach' : I <= 22 ? 'bayside' : 'quay'; const u = (I * 6 + 3) * CX, v = (J * 6 + 5) * CZ, k = pick(I, J, 1), n = n2(I, J, 63);
  if (I >= 14 && I <= 22 && J >= 2) return 'bay'; if (I >= 23 && J >= 3) return k < 0.3 ? 'tanks' : k < 0.62 ? 'factory' : 'depot';
  if (I >= -23 && I <= -20 && J >= -21 && J <= -19) return 'onsen'; if (RELIEF.jp.wild(u, v) > 0.035) return 'wood';
  if (J === -18 && I >= 11 && I <= 18) return 'new'; if (I >= -8 && I <= 18 && J >= -22 && J <= -13) return k < 0.1 ? 'danchi' : k < 0.14 ? 'bigpark' : 'new';
  const dI = Math.max(-10 - I, I - 9, 0), dJ = Math.max(-10 - J, 0), d = Math.max(dI, dJ);
  if (I > 9) { if (I >= 23 && I <= 26 && J >= -9 && J <= -6) return 'golf'; if (I <= 14 + n * 9 && J >= -12) return k < 0.05 ? 'danchi' : k < 0.08 ? 'bigpark' : 'house'; }
  else if (J < -9) { if (d <= 3) return 'house'; } else if (dI <= 1.5 + n * 5) return k < 0.05 ? 'danchi' : 'house';
  if (Math.abs(I + 20) <= 1 && Math.abs(J - 3) <= 1) return 'house'; const w = n2(I, J, 71); if (w > 0.66) return 'wood'; return k < 0.16 ? 'farm' : k < 0.26 ? 'tea' : k < 0.3 ? 'solar' : k < 0.38 ? 'house' : 'field';
}
const types = new Map();
export function blockType(I, J) { if (I >= -10 && I <= 9 && J >= -10 && J <= 8) return 'core'; if (I < -34 || I > 33 || J < -38 || J > 15) return 'sea'; const k = I * 100 + J; let t = types.get(k); if (!t) types.set(k, (t = typeRaw(I, J))); return t; }
export const typeAt = (a, b) => blockType(blockI(a), blockJ(b));
/** みなと線のマス: 'h' 東西・'v' 南北・'c' 角・null */
export function rail2(a, b) { const { a0, a1, b0, b1, c } = LINE2; if (a < a0 || a > a1 || b < b0 || b > b1) return null; if ((a < a0 + c || a > a1 - c) && (b < b0 + c || b > b1 - c)) return 'c'; return b === b0 || b === b1 ? 'h' : a === a0 || a === a1 ? 'v' : null; }
export const isHwy = (a, b) => (a === HWY.a || a === HWY.a + 1) && b >= HWY.b0 && b <= HWY.b1;
export const wideRiver = (a, b) => (b === 31 || b === 32) && a >= RIVER_A;

const AH = new Set([-106, -82, -58, -22, 20, 38, 56, 62, 68]), mod = (v, n) => ((v % n) + n) % n, h = [0, 0, 0];
const steep = (u0, v0, u1, v1) => { const a = reliefAt('jp', u0, v0, h)[2], b = reliefAt('jp', u1, v1, h)[2]; return Math.abs(a - b) / Math.hypot(u1 - u0, v1 - v0) > 0.15; };
const level = (L, R, ave, hit) => { if (L === 'sea' || R === 'sea') return 0; if (ave) return TOWNY.has(L) || TOWNY.has(R) ? 3 : 2; return hit ? (L === 'bay' || R === 'bay' ? 2 : 1) : 0; };
/** 外側の道の、もとの広さ（つながりを調べる前） */
function rawV(k, b) {
  const L = typeAt(k - 1, b), R = typeAt(k, b), ave = mod(k, 24) === 0 || Math.abs(k) === 60, hit = (STEP[L] && mod(k, STEP[L]) === 0) || (STEP[R] && mod(k, STEP[R]) === 0); if (wideRiver(k, b) && !ave && mod(k, 12)) return 0; if (k === HWY.a + 1 && isHwy(k, b)) return 0; if (rail2(k - 1, b) === 'c' && rail2(k, b) === 'c') return 0;
  const w = level(L, R, ave, hit); return w && steep(k * CX, b * CZ, k * CX, (b + 1) * CZ) ? 0 : w;
}
const byRamp = (k) => INTER.some((B) => k !== B && Math.abs(k - B) <= 5) || (k !== HWY.b0 && k - HWY.b0 <= 4) || (k !== HWY.b1 + 1 && HWY.b1 + 1 - k <= 4);
function rawH(k, a) {
  if ((isHwy(a, k) || isHwy(a, k - 1)) && byRamp(k)) return 0;
  const L = typeAt(a, k - 1), R = typeAt(a, k); if (a >= RIVER_A && k > 30 && k < 34) return k === 32 || !STEP[L] ? 0 : L === 'sea' ? 0 : 1; if (rail2(a, k - 1) === 'c' && rail2(a, k) === 'c') return 0;
  const ave = AH.has(k), hit = (STEP[L] && mod(k - 2, STEP[L]) === 0) || (STEP[R] && mod(k - 2, STEP[R]) === 0), w = level(L, R, ave, hit); return w && steep(a * CX, k * CZ, (a + 1) * CX, k * CZ) ? 0 : w;
}
const NA = WA1 - WA0 + 2, NB = WB1 - WB0 + 2, at = (a, b) => (b - WB0) * NA + a - WA0; let NET = null;
const rim = (a, b) => a < WA0 + 2 || a > WA1 - 1 || b < WB0 + 2 || b > WB1 - 1;
/** 道の網 { V, H }。V[at(a, b)] = 線 a の、列 b の道。core = plan.js の { v(k, b), h(k, a) } */
export function buildNet(core) {
  if (NET) return NET; const V = new Uint8Array(NA * NB), H = new Uint8Array(NA * NB); NET = { V, H };
  for (let b = WB0; b <= WB1; b++) for (let a = WA0; a <= WA1; a++) { const i = at(a, b), c = inCore(a, b); if (!rim(a, b) && !rim(a - 1, b)) V[i] = c && inCore(a - 1, b) ? core.v(a, b) : rawV(a, b); if (!rim(a, b) && !rim(a, b - 1)) H[i] = c && inCore(a, b - 1) ? core.h(b, a) : rawH(b, a); }
  for (const [t, a, b, n] of PASS) for (let k = 0; k < n; k++) { const i = t ? at(a, b + k) : at(a + k, b), q = t ? V : H; if (!q[i]) q[i] = 2; }
  // 行き止まりを消す（まん中の街の中は、そのまま）
  const inner = (a, b) => a > CORE.a0 && a <= CORE.a1 && b > CORE.b0 && b <= CORE.b1, edges = (a, b) => [[V, at(a, b - 1), a, b - 1], [V, at(a, b), a, b + 1], [H, at(a - 1, b), a - 1, b], [H, at(a, b), a + 1, b]].filter(([q, i]) => q[i]), todo = [];
  const trim = (a, b) => { while (!inner(a, b)) { const e = edges(a, b); if (e.length !== 1) return; const [q, i, x, y] = e[0]; q[i] = 0; a = x; b = y; } };
  for (let b = WB0 + 1; b <= WB1; b++) for (let a = WA0 + 1; a <= WA1; a++) if (!inner(a, b)) trim(a, b);
  // まん中の街から行けない道を消す
  const seen = new Uint8Array(NA * NB); todo.push(0, 0); seen[at(0, 0)] = 1; while (todo.length) { const b = todo.pop(), a = todo.pop(); for (const [, , x, y] of edges(a, b)) { const i = at(x, y); if (!seen[i]) { seen[i] = 1; todo.push(x, y); } } }
  for (let b = WB0 + 1; b <= WB1; b++) for (let a = WA0 + 1; a <= WA1; a++) if (!inner(a, b) && !seen[at(a, b)]) V[at(a, b)] = H[at(a, b)] = 0; NET.seen = seen; return NET;
}
export const netV = (k, b) => (NET && inWide(k, b) ? NET.V[at(k, b)] : 0), netH = (k, a) => (NET && inWide(a, k) ? NET.H[at(a, k)] : 0);
/** 外側のマスの種類 */
export function wideKind(a, b) {
  if (!inWide(a, b)) return 'none'; const t = typeAt(a, b); if (t === 'sea') return 'sea'; if (rim(a, b)) return 'edge'; if (wideRiver(a, b)) return 'river'; const r = rail2(a, b); if (r) return r === 'c' ? 'railcorner' : 'rail'; if (isHwy(a, b)) return 'hwy'; if (t === 'wood') return 'wood'; if (t !== 'house' && t !== 'new') return 'lot';
  const road = netV(a, b) || netV(a + 1, b) || netH(b, a) || netH(b + 1, a), k = pick(a, b, 7); if (!road) return k < 0.12 ? 'park' : 'house'; if (t === 'new') return k < 0.02 ? 'konbini' : k < 0.05 ? 'park' : k < 0.1 ? 'mansion' : 'house'; return k < 0.03 ? 'konbini' : k < 0.06 ? 'park' : k < 0.09 ? 'parking' : k < 0.15 ? 'mansion' : k < 0.165 ? 'shrine' : k < 0.22 ? 'field' : 'house';
}
/** 街区の中の土地（道・川・線路をよけた四角） [{ r: [u0, u1, v0, v1], w, e, n, s 四方の道, a0, b0 }] */
export function lotsOf(I, J, BACK) {
  const t = blockType(I, J), S = STEP[t], out = []; if (!S || t === 'station') return out;
  for (let i = 0; i < 6; i += S) for (let j = 0; j < 6; j += S) {
    let a0 = I * 6 + i, a1 = a0 + S, b0 = 2 + J * 6 + j, b1 = b0 + S; const A = a0, B = b0; while (a0 < a1 && (isHwy(a0, b0) || rail2(a0, b0 + 1) === 'v')) a0++; while (a1 > a0 && rail2(a1 - 1, b0 + 1) === 'v') a1--; while (b0 < b1 && (wideRiver(a0, b0) || rail2(a0 + 1, b0) === 'h')) b0++; while (b1 > b0 && (wideRiver(a0, b1 - 1) || rail2(a0 + 1, b1 - 1) === 'h')) b1--; if (a1 - a0 < 2 || b1 - b0 < 1) continue;
    let w = 0, e = 0, n = 0, s = 0, corner = false; for (let b = b0; b < b1; b++) { w = Math.max(w, netV(a0, b)); e = Math.max(e, netV(a1, b)); } for (let a = a0; a < a1; a++) { n = Math.max(n, netH(b0, a)); s = Math.max(s, netH(b1, a)); for (let b = b0; b < b1; b++) corner ||= rail2(a, b) === 'c'; } if (corner) continue;
    out.push({ r: [a0 * CX + BACK[w], a1 * CX - BACK[e], b0 * CZ + BACK[n], b1 * CZ - BACK[s]], w, e, n, s, a: A, b: B });
  }
  return out;
}
export { pick as blockRnd };
