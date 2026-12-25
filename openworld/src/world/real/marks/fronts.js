// 店・遊び場・公共の建物・家の表と、充電器・空港行きの看板（純ロジック）。本物の建物の 1 階に、重ねて置く。場所は ../sites.js
import { CIVIC } from '../../civic/sites.js';
import { bolt, post } from '../../charge.js';
import { LOOK as FUNLOOK, funRow } from '../../fun/house.js';
import { BRANDS } from '../../shop/brands.js';
import { LOOK, shopRow } from '../../shop/house.js';
import { REAL_SITES } from '../sites.js';

const F = 0.36, DK = 0x24292e, WARM = 0xffe6b8, LOW = 1.1;   // F = 壁の面が、本物の壁から出る分。LOW = 坂でも下がすかないように、地面の下まで伸ばす分
/** 下地の壁。top = 上の端の高さ */
const base = (T, W, top, c, m) => T.box(c, 0, (top - LOW) / 2, F / 2, W, top + LOW, F, { m });
/** 高さ何 m までを使うか（この下に、街の看板は出さない） */
export const FRONT_TOP = { shop: 6.6, fun: 8.4, civic: 5.4, home: 3.6 };
const FRONT = {
  shop(T, id, W) {
    const L = LOOK[id], n = BRANDS[id].n, lux = BRANDS[id].rank === 'lux', w = W - 0.5, top = Math.min(L.h + (lux ? 0.5 : 1.4), 6.4); base(T, W, top, L.wall, L.m); T.box(L.trim, 0, top, F / 2 + 0.1, W + 0.2, 0.22, F + 0.3, { m: lux ? 'mikage' : 'plain' }); shopRow(T, id, w, F);
    const sw = Math.min(w * 0.6, lux ? 5.6 : 7), y = lux ? 4.28 : L.h + 0.5; T.art('qn' + n, 0, y, F + 0.2, sw, sw / 5, 0); T.box(L.trim, w / 2 - 0.2, top - 1, F + 0.72, 0.12, 1.4, 1.2, {}); for (const e of [-1, 1]) T.art('qe' + n, w / 2 - 0.2 + e * 0.075, top - 1, F + 0.72, 1.1, 1.1, (e * Math.PI) / 2);
    if (lux) for (const s of [-1, 1]) for (const k of [0, 1]) T.box(L.trim, s * (w / 2 - 0.12 - k * (w / 2 - 1.9)), top / 2, F + 0.05, 0.16, top - 0.3, 0.14, {});
  },
  fun(T, id, W, H) {
    const L = FUNLOOK[id], w = W - 0.4, sw = Math.min(w * 0.94, 15), top = 4.6 + sw * 0.21, up = Math.min(H - 1.4, top + 7); base(T, W, top, L.wall, L.m); funRow(T, id, w, F); T.box(L.trim, 0, top, F / 2 + 0.1, W + 0.1, 0.2, F + 0.3, { m: 'neon' });
    if (up > top + 2) for (const s of [-1, 1]) { T.box(0x1c1f24, s * (w / 2 - 0.3), (top + up) / 2, F + 0.42, 0.2, up - top, 1, {}); for (const e of [-1, 1]) T.box(L.neon[0], s * (w / 2 - 0.3) + e * 0.12, (top + up) / 2, F + 0.9, 0.05, up - top - 0.2, 0.08, { m: 'neon' }); }
  },
  civic(T, id, W) {
    const n = CIVIC[id].n, V = { koban: [0xe6e2d6, 'tile', 0x2a4a8a, 2.2], police: [0xc9bfa8, 'granite', 0x14264a, 3], post: [0xf0eee6, 'tile', 0xc8281c, 2.6], uspost: [0xd8d0bc, 'granite', 0x1f3f7a, 2.6], hosp: [0xf4f6f4, 'tile', 0x2fa88a, 3.4], ushosp: [0xf4f6f4, 'tile', 0x2f6ac0, 3.4] }[id], [c, m, k, dw] = V, cop = id === 'koban' || id === 'police', top = 4.9, sw = Math.min(W * 0.84, 10.4), side = (W - dw) / 2 - 0.9;
    base(T, W, top, c, m); T.box(k, 0, 3.95, F + 0.05, W + 0.1, 1.5, 0.12, { m: 'gloss' }).art('xn' + n, 0, 3.95, F + 0.15, sw, sw * 0.1216, 0).box(k, 0, top + 0.06, F / 2 + 0.1, W + 0.2, 0.2, F + 0.3, { m: 'metal' });
    T.box(0xdcecf4, 0, 1.4, F + 0.03, dw, 2.8, 0.06, { m: 'lit' }); for (const s of [-1, 0, 1]) T.box(DK, s * (dw / 2), 1.4, F + 0.08, s ? 0.14 : 0.07, 2.8, 0.12, { m: 'metal' }); T.box(DK, 0, 2.86, F + 0.08, dw + 0.3, 0.14, 0.14, { m: 'metal' }).box(k, 0, 3.12, F + 0.75, dw + 1.4, 0.16, 1.5, { m: 'gloss' }).box(WARM, 0, 3.02, F + 0.8, dw + 0.9, 0.05, 0.3, { m: 'neon' });
    if (side > 1) for (const s of [-1, 1]) { const x = s * (dw / 2 + 0.5 + side / 2); T.box(0xeaf2f0, x, 1.75, F + 0.03, side, 2.1, 0.06, { m: 'lit' }).box(DK, x, 1.75, F + 0.07, 0.07, 2.1, 0.05, {}).box(DK, x, 0.66, F + 0.08, side + 0.1, 0.1, 0.12, { m: 'metal' }).art('xp' + (cop ? (s < 0 ? 0 : 1) : id.endsWith('hosp') ? 2 : 3), x + s * Math.min(0.5, side * 0.2), 1.75, F + 0.1, 0.9, 1.26, 0); }
    T.art('xk' + (cop ? 7 : id.endsWith('hosp') ? 6 : 5), W / 2 - 0.62, 3.0, F + 0.14, 0.86, 0.86, 0); if (cop) for (const s of [-1, 1]) T.box(id === 'koban' ? 0xff2a1c : 0x3a7aff, s * (dw / 2 + 0.42), 2.55, F + 0.24, 0.3, 0.36, 0.3, { m: 'neon' });
  },
  home(T, id, W, H) {
    const tall = H > 60, low = H < 13, dw = tall ? 5.4 : 1.5, w = Math.min(W, tall ? 9 : 3.2), h = tall ? 3.3 : 2.9; base(T, w, h, tall ? 0x2c2a28 : low ? 0x5a4636 : 0x3f3a36, tall ? 'granite' : low ? 'ita' : 'stain');
    if (tall) { T.box(0xffe2b4, 0, 1.45, F + 0.03, dw, 2.9, 0.06, { m: 'lit' }); for (let k = 0; k <= 4; k++) T.box(0xb8925a, -dw / 2 + (k * dw) / 4, 1.45, F + 0.08, 0.08, 2.9, 0.1, { m: 'chrome' }); T.box(0x2c2a28, 0, 3.1, F + 1.2, w, 0.24, 2.6, { m: 'gloss' }).box(WARM, 0, 2.97, F + 1.2, w - 0.6, 0.04, 2, { m: 'neon' }); return; }
    T.box(low ? 0x7a5a3c : 0x8a2f2a, 0, 1.1, F + 0.04, 1, 2.2, 0.08, { m: low ? 'ita' : 'gloss' }).box(0xd8bf86, 0.36, 1.05, F + 0.12, 0.05, 0.16, 0.06, { m: 'chrome' }).box(DK, 0, 2.52, F + 0.5, w, 0.12, 1.1, { m: 'metal' }).box(WARM, 0, 2.42, F + 0.4, 0.5, 0.06, 0.22, { m: 'neon' }).box(0xc9ced0, w / 2 - 0.5, 1.35, F + 0.08, 0.42, 0.32, 0.16, { m: 'metal' }).box(0xb0aca2, 0, 0.05, F + 0.5, 1.6, 0.1, 0.9, { m: 'concrete' });
  },
};
/** 部品の道具に、絵を集める所を足す */
const withArt = (P, arts) => { P.art = (...a) => { arts?.push(a); return P; }; return P; };
/** 絵だけ集める、何もしない道具 */
const MUTE = () => { const P = new Proxy({}, { get: (o, k) => o[k] || (() => P), set: (o, k, v) => { o[k] = v; return true; } }); return P; };
const mark = (o, draw) => ({ near: 170, tiny: 1, small: 1, make: (K) => K.parts((P) => draw(withArt(P, null))), arts() { const L = []; draw(withArt(MUTE(), L)); return L; }, ...o });
const deg = (v) => (v * 180) / Math.PI;
/** 街の、入口の表を全部 */
export function frontMarks(id) {
  const S = REAL_SITES[id], out = []; for (const k of Object.keys(FRONT)) S[k].forEach(([n, x, z, yaw, w, h], i) => out.push(mark({ id: k + i, name: '', at: [x, z], yaw: deg(yaw) }, (T) => FRONT[k](T, n, w, h))));
  const side = id === 'tokyo' ? 1 : -1; S.charge.forEach(([, ...L], i) => L.forEach(([x, z, yaw, e], j) => { const c = Math.cos(yaw) * side, s = -Math.sin(yaw) * side, r = e + 0.62; out.push(mark({ id: 'charge' + i + j, name: '', at: [x + c * r, z + s * r], yaw: deg(Math.atan2(-c, -s)), near: 130, solids: () => [[[-0.55, -0.4, 0.55, -0.4, 0.55, 0.4, -0.55, 0.4], -1, 2.1]] }, (T) => { post(T, 0, 0); if (!j) { T.pipe(0xd9dcdc, 0.06, [1.1, 0, -0.1], [1.1, 3.1, -0.1], 'metal').box(DK, 1.1, 3.1, -0.1, 0.9, 1.05, 0.1, { m: 'gloss' }); bolt(T, 1.1, 3.1, -0.02, 0.44); } })); }));
  for (const [, x, z, yaw] of S.air) out.push(mark({ id: 'air', name: '', at: [x, z - 2.2], yaw: deg(yaw), near: 220, solids: () => [[[-1.9, -0.2, 1.9, -0.2, 1.9, 0.2, -1.9, 0.2], -1, 3]] }, (T) => { for (const s of [-1, 1]) T.box(DK, s * 1.8, 1.5, 0, 0.16, 3, 0.2, { m: 'metal' }); T.box(0x123a78, 0, 2.6, 0, 3.6, 0.62, 0.16, { m: 'gloss' }).box(0xeef2f4, 0, 1.3, 0, 3.4, 1.7, 0.08, { m: 'lit' }); for (const s of [0, 1]) T.art('xs0', 0, 2.6, s ? -0.1 : 0.1, 3.5, 0.44, s * Math.PI).art('xk9', s ? 0.9 : -0.9, 1.3, s ? -0.07 : 0.07, 1.3, 1.3, s * Math.PI).art('xk11', s ? -0.9 : 0.9, 1.3, s ? -0.07 : 0.07, 1.3, 1.3, s * Math.PI); }));
  return out;
}
/** 店の表と重なる、街の看板をどける。arts = [絵, x, y, z, 幅, 高さ, 向き] の並び */
export function clearFronts(id, arts) {
  const S = REAL_SITES[id], L = []; for (const k in FRONT_TOP) for (const q of S[k]) L.push([q[1], q[2], Math.sin(q[3]), Math.cos(q[3]), (k === 'home' ? Math.min(q[4], q[5] > 60 ? 9 : 3.2) : q[4]) / 2 + 0.5, FRONT_TOP[k]]); return arts.filter((s) => !L.some(([x, z, nx, nz, w, top]) => { const a = s[1] - x, b = s[3] - z, out = a * nx + b * nz, along = a * nz - b * nx; return out > -0.5 && out < 3 && Math.abs(along) < w + (Math.abs(Math.cos(s[6]) * nz + Math.sin(s[6]) * nx) > 0.7 ? s[4] / 2 : 0.2) && s[2] - s[5] / 2 < top; }));
}
/** 入口の真上か（非常階段を付けない所） */
export const overFront = (id, x, z) => ['shop', 'fun', 'civic', 'home'].some((k) => REAL_SITES[id][k].some((q) => { const a = x - q[1], b = z - q[2], s = Math.sin(q[3]), c = Math.cos(q[3]); return Math.abs(a * s + b * c) < 3 && Math.abs(a * c - b * s) < q[4] / 2 + 2.4; }));
/** 充電の場所のそば（街の車を、止めない所） */
export const atBay = (id, x, z) => REAL_SITES[id].charge.some(([, ...L]) => L.some((b) => Math.hypot(b[0] - x, b[1] - z) < 6.6));
/** 充電の場所の、道の印（緑の地と白いわく）。区画 (x0, z0) の分 */
export const bayPaint = (id, x0, z0, W, D) => REAL_SITES[id].charge.flatMap(([, ...L]) => L.filter(([x, z]) => x >= x0 && x < x0 + W && z >= z0 && z < z0 + D).flatMap(([x, z, yaw]) => { const s = Math.sin(yaw), c = Math.cos(yaw), P = (a, b) => [x + s * a + c * b, z + c * a - s * b]; return [['bay', 1.9, [...P(-2.7, 0), ...P(2.7, 0)]], ...[-1.06, 1.06].map((b) => ['edge', 0.14, [...P(-2.84, b), ...P(2.84, b)]]), ...[-2.79, 2.79].map((a) => ['edge', 0.14, [...P(a, -1), ...P(a, 1)]])]; }));
