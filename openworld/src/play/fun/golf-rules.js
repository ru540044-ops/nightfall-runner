// ゴルフの決まり（純ロジック）: さくら台の 3 ホール。球の飛び方・転がり・カップ・点の呼び方。高さは「地面からの高さ」で計算する
import { blockRnd, lotsOf } from '../../world/jp/wide.js';
import { BACK } from '../../world/jp/plan.js';
import { seeded } from '../../world/jp/city-parts.js';

export const CLUBS = [{ id: 'iron', n: '7 番アイアン', loft: 38, max: 140 }, { id: 'wedge', n: 'ウェッジ', loft: 54, max: 75 }, { id: 'putt', n: 'パター', loft: 0, max: 24 }], CUP = 0.16;
/** 使う街区と、打つ場所のずれ [I, J, 横 m, 手前へ m] */
const PICK = [[23, -7, 0, 0], [24, -7, 14, 34], [25, -7, -12, 12]];
let made = null;
/** 3 ホール: { pin, tee, par, green, sand, pond, rect }。旗の位置は、街を建てる時（country.js の golf）と同じ乱数で決まる */
export function course() { return (made ||= PICK.map(([I, J, dx, dz], n) => { const l = lotsOf(I, J, BACK)[0], [u0, u1, v0, v1] = l.r, r = seeded(1 + Math.floor(blockRnd(I * 7, J, 31) * 2e9)), s = r() < 0.5 ? 1 : -1, W = u1 - u0, D = v1 - v0, m = (u0 + u1) / 2, z = (v0 + v1) / 2, pin = [m + s * W * 0.06, v0 + 22], tee = [m + dx, v1 - 13 - dz]; return { n: n + 1, pin, tee, par: 3, rect: l.r, fair: [m, z, W * 0.46, D - 16], green: [pin[0], v0 + 24, 24, 22], sand: [0, 1, 2, 3].map((k) => [m + (k % 2 ? 1 : -1) * W * 0.2, v0 + 20 + k * 26, 9, 7]), pond: [m - s * W * 0.32, z + D * 0.12, 26, 34] }; })); }
const inBox = ([x, z, w, d], a, b) => Math.abs(a - x) < w / 2 && Math.abs(b - z) < d / 2;
/** 球のある所: 'green' 'sand' 'pond' 'fair' 'rough' 'out' */
export function lieOf(H, x, z) { const [u0, u1, v0, v1] = H.rect; if (x < u0 || x > u1 || z < v0 || z > v1) return 'out'; if (inBox(H.pond, x, z)) return 'pond'; if (inBox(H.green, x, z)) return 'green'; if (H.sand.some((q) => inBox(q, x, z))) return 'sand'; return inBox(H.fair, x, z) ? 'fair' : 'rough'; }
export const LIE = { green: 'グリーン', sand: 'バンカー', pond: '池', fair: 'フェアウェイ', rough: 'ラフ', out: 'コースの外' }, DRAG = { green: 0.75, fair: 2.6, rough: 5.5, sand: 14, out: 5.5, pond: 9 }, LOSS = { sand: 0.62, rough: 0.86 };
/** 道のり d m に要る強さ 0..1 */
export const needOf = (club, d, lie) => Math.min(1, club.loft ? Math.sqrt(d / (club.max * (LOSS[lie] || 1))) : Math.sqrt(d / club.max));
/** 打つ。ang = 向き（0 = -z、右回り）、k = 強さ、off = ずれ -1..1（芯を外すと曲がる） */
export function shoot(B, club, ang, k, off, lie) { const a = ang + off * (club.loft ? 0.14 : 0.05), t = (club.loft * Math.PI) / 180, far = club.max * k * k * (club.loft ? LOSS[lie] || 1 : 1), v = club.loft ? Math.sqrt((far * 9.8) / Math.sin(2 * t)) : Math.sqrt(2 * DRAG.green * far); B.vx = Math.sin(a) * Math.cos(t) * v; B.vz = -Math.cos(a) * Math.cos(t) * v; B.vy = Math.sin(t) * v; B.y = club.loft ? 0.05 : 0; B.live = true; B.curve = off * (club.loft ? 1.6 : 0); B.far = 0; return B; }
/** 1 こま。戻り値 '' | 'bounce' | 'in' カップ | 'pond' | 'stop' */
export function fly(B, H, wind, dt) {
  if (!B.live) return ''; let e = ''; for (let i = 0; i < 4; i++) { const h = dt / 4, v = Math.hypot(B.vx, B.vz); if (B.y > 0 || B.vy > 0) { B.vy -= 9.8 * h; const nx = -B.vz / (v || 1), nz = B.vx / (v || 1); B.vx += (nx * B.curve + wind[0] * 0.22) * h; B.vz += (nz * B.curve + wind[1] * 0.22) * h; B.x += B.vx * h; B.z += B.vz * h; B.y += B.vy * h; if (B.y <= 0) { B.y = 0; const lie = lieOf(H, B.x, B.z); if (lie === 'pond') { B.live = false; return 'pond'; } e = 'bounce'; const soft = lie === 'sand' ? 0 : lie === 'green' ? 0.26 : 0.34, keep = lie === 'sand' ? 0.05 : lie === 'green' ? 0.34 : lie === 'fair' ? 0.42 : 0.28; B.vy = -B.vy * soft; if (B.vy < 1.1) B.vy = 0; B.vx *= keep; B.vz *= keep; } }
    else { const lie = lieOf(H, B.x, B.z); if (lie === 'pond') { B.live = false; return 'pond'; } const f = Math.max(0, v - DRAG[lie] * h) / (v || 1); B.vx *= f; B.vz *= f; const x0 = B.x, z0 = B.z; B.x += B.vx * h; B.z += B.vz * h; const dx = B.x - x0, dz = B.z - z0, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((H.pin[0] - x0) * dx + (H.pin[1] - z0) * dz) / l)) : 0; if (Math.hypot(H.pin[0] - x0 - dx * t, H.pin[1] - z0 - dz * t) < CUP && v < 3.4) { B.live = false; B.x = H.pin[0]; B.z = H.pin[1]; return 'in'; } if (v < 0.06) { B.live = false; return 'stop'; } } }
  return e;
}
export const nameOf = (n, par) => (n === 1 ? 'ホールインワン！！！' : { '-2': 'イーグル！！', '-1': 'バーディー！', 0: 'パー', 1: 'ボギー', 2: 'ダブルボギー' }[n - par] || `${n - par} オーバー`);
