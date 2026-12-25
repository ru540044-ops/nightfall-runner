// 電気自動車だけの充電スタンド「ソラ・チャージ」。場所・車を置く所・建物の形（配置だけ。純ロジック）
import { CX, CZ } from './jp/grid.js';
import { lotOf as jpLot } from './jp/plan.js';
import { realStations } from './real/doors.js';
import { BD, BW, lotOf as usLot } from './us/plan.js';

/** [マス（日本）か街区（アメリカ）, 向き（0 南・1 東・2 北・3 西）, 名前]。どれも大通りに面した所 */
const PLACES = {
  jp: [[0, 14, 3, '星渡 南'], [21, -5, 1, 'でんき街 北'], [-22, -16, 3, '北の住宅街'], [-23, 28, 1, '西の川ぞい'], [46, -10, 3, '東の大通り'], [0, -34, 3, '北の大通り'], [72, 3, 3, '東星渡'], [81, 56, 2, 'みなと新都心'], [0, -64, 3, 'ひかり台の手前'], [-72, -63, 3, '北西の村'], [-80, 20, 2, '里山の入口']],
  us: [[-1, 4, 0, 'ストリップ'], [6, -4, 2, 'フリーウェイ東'], [-7, -9, 1, '丘のふもと'], [-6, 9, 3, 'サウス通り'], [9, -2, 1, '砂漠の入口'], [3, 10, 3, 'スクール通り'], [16, -1, 0, '砂漠の一本道'], [25, 0, 2, 'ネオン・メサ'], [44, 0, 2, '西部の町のとなり'], [-2, 23, 2, '南の大通り'], [7, -26, 2, '北の住宅街'], [0, 34, 2, '南の住宅街']],
};
const at = new Map(); for (const land of ['jp', 'us']) for (const [a, b, dir, name] of PLACES[land]) at.set(land + a + ',' + b, { dir, name });
/** このマス（街区）は充電スタンドか。{ dir, name } か undefined */
export const chargeAt = (land, a, b) => at.get(land + a + ',' + b);
const VEC = [[0, 1], [1, 0], [0, -1], [-1, 0]], SPEC = { jp: { n: 6, pitch: 2.9, mid: 15.1, off: -3, deep: 6.9, trees: [9.6, 20.6] }, us: { n: 8, pitch: 3.1, mid: 51, off: -3.5, deep: 13, trees: [44, 58] } };
/** 充電スタンドの表 [{ id, name, x, z, dir, bays: [{ x, z, yaw 入る向き, back 道の真ん中から土地まで, deep 土地のふちから車のまん中まで, auto 自動運転が使える }] }] */
export function stations(land) {
  if (!PLACES[land]) return realStations(land); const S = SPEC[land]; return PLACES[land].map(([a, b, dir, name], i) => {
    const l = land === 'jp' ? jpLot(a, b) : usLot(a, b), [x0, x1, z0, z1] = l.r, [vx, vz] = VEC[dir], w = land === 'jp' ? CX : BW, d = land === 'jp' ? CZ : BD, edge = dir === 0 ? z1 : dir === 1 ? x1 : dir === 2 ? z0 : x0, line = dir === 0 ? (b + 1) * d : dir === 1 ? (a + 1) * w : dir === 2 ? b * d : a * w, start = dir % 2 ? b * d : a * w, bays = [];
    for (let k = 0; k < S.n; k++) { const t = S.mid + (k + S.off) * S.pitch, p = start + t, q = edge - (vx + vz) * S.deep; bays.push({ x: dir % 2 ? q : p, z: dir % 2 ? p : q, yaw: Math.atan2(-vx, -vz), back: Math.abs(line - edge), deep: S.deep, t, auto: S.trees.every((v) => Math.abs(v - t) > 1.7) && t > S.trees[0] && t < S.trees[1] }); }
    const c = bays[Math.floor(S.n / 2)]; return { id: land + i, name, dir, x: c.x + vx * 6, z: c.z + vz * 6, road: { w: dir % 2 ? (dir === 1 ? l.e : l.w) : dir ? l.n : l.s }, rect: l.r, bays };
  });
}
/** スタンドに止まっている、ほかの人の電気自動車 */
export const CITY = ['ev', 'coco', 'mare'];
const WHITE = 0xf2f4f4, DARK = 0x2a3036, GREEN = 0x58f0a0;
/** いなずまの形 [左から右へ一周する点]。横に細く切って、箱で並べる */
const ZAP = [[0.02, 1], [0.44, 1], [0.15, 0.2], [0.52, 0.2], [-0.3, -1], [-0.03, -0.1], [-0.46, -0.1]];
const strips = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - ((i + 0.5) * 2) / n, X = []; for (let a = 0; a < ZAP.length; a++) { const [x0, y0] = ZAP[a], [x1, y1] = ZAP[(a + 1) % ZAP.length]; if (y0 > y !== y1 > y) X.push(x0 + ((y - y0) / (y1 - y0)) * (x1 - x0)); } const l = Math.min(...X), h = Math.max(...X); return [(l + h) / 2, y, h - l, 2 / n]; });
const SIGN = strips(14), MARK = strips(12);
/** いなずまの印（立てた看板） */
export const bolt = (T, x, y, z, k) => { for (const [a, b, w, h] of SIGN) T.box(GREEN, x + a * k, y + b * k, z, w * k, h * k + 0.004, 0.06, { m: 'glow' }); };
/** 充電器 1 台。白い柱・画面・緑の光・電線 */
export function post(T, x, z) {
  T.box(0xb9bab4, x, 0.2, z, 1.1, 0.16, 0.8, { m: 'concrete', s: 1 }).block(WHITE, x, 0.27, z, 0.62, 1.86, 0.34, { m: 'gloss' }).box(DARK, x, 1.42, z + 0.18, 0.44, 0.94, 0.03, { m: 'gloss' }).box(0x9fe8ff, x, 1.62, z + 0.2, 0.32, 0.22, 0.02, { m: 'glow' }).box(GREEN, x, 2.15, z, 0.64, 0.05, 0.36, { m: 'glow' });
  for (const s of [-1, 1]) T.box(GREEN, x + s * 0.315, 1.2, z + 0.1, 0.02, 1.7, 0.04, { m: 'glow' }); T.pipe(0x17181a, 0.03, [x + 0.24, 1.15, z + 0.2], [x + 0.4, 0.62, z + 0.34]).pipe(0x17181a, 0.03, [x + 0.4, 0.62, z + 0.34], [x + 0.3, 1.0, z + 0.26]);
}
/** 充電スタンドの建物。T = 正面が手前（+z）の道具、bays = T の中での車の置き場 [[x, z]] */
export function chargePark(T, W, D, bays, land, r) {
  const us = land === 'us', z = bays[0][1], back = z - 2.95, x0 = bays[0][0], x1 = bays[bays.length - 1][0], lo = Math.min(x0, x1), hi = Math.max(x0, x1), P = Math.abs(bays[1][0] - x0), cx = (lo + hi) / 2, w = hi - lo + P + 0.6;
  if (us) T.box(0x4d4f53, 0, 0.075, 0, W, 0.15, D, { m: 'road', s: 1 }); else T.floor(0x4d4f53, 0, 0, W - 0.2, D - 0.2, 3, 'street');
  const y = us ? 0.165 : 0.13; for (let k = 0; k <= bays.length; k++) T.box(0xe8e6de, lo - P / 2 + k * P, y, z, 0.1, 0.02, 5.2, {}); for (const [x] of bays) { T.box(0x2f9f68, x, y - 0.006, z, P - 0.3, 0.02, 4.7, {}); for (const [a, b, m, h] of MARK) T.box(0xe6e8e4, x + a * 0.8, y + 0.004, z + 1.3 - b * 0.8, m * 0.8, 0.02, h * 0.8 + 0.004, {}); post(T, x, back); }
  // 屋根: うすい板と、下に光の線。柱は充電器の後ろ
  const rz = z - 0.6, rd = 6.4, ry = us ? 4.6 : 4.2; T.box(WHITE, cx, ry, rz, w, 0.26, rd, { m: 'gloss', s: 1 }).box(0x1c2126, cx, ry + 0.17, rz, w - 0.5, 0.08, rd - 0.5, { m: 'glass' }).box(GREEN, cx, ry, rz + rd / 2 + 0.03, w, 0.1, 0.05, { m: 'glow' }); bays.forEach(([x], i) => T.box(i % 3 === 1 ? 0xb9c4c8 : 0xf4fbff, x, ry - 0.15, rz, 0.16, 0.04, 4.6, { m: i % 3 === 1 ? 'neon' : 'lamp' })); for (let k = 0; k <= 3; k++) T.block(0xd9dcdc, lo - P / 2 + (k * (hi - lo + P)) / 3, 0, back - 0.55, 0.26, ry - 0.1, 0.26, { m: 'metal' });
  bolt(T, cx, ry + 1.35, rz + rd / 2 - 0.2, 1.05); T.box(DARK, cx, ry + 1.35, rz + rd / 2 - 0.32, 2, 2.1, 0.12, { m: 'gloss' });
  // 自動運転が使わない、はしの場所には、ほかの電気自動車が止まっている
  [0, bays.length - 1].forEach((k) => { if (r() < 0.75) { const [x, q] = bays[k]; T.mesh('car', x, 0, q, { c: [0xeef0f0, 0x1c2f52, 0x9aa1a6, 0x7a1a1e][Math.floor(r() * 4)], len: 4.7, kind: CITY[Math.floor(r() * CITY.length)] }, Math.PI).solid(x, 0.8, q, 1.9, 1.6, 4.7); } });
  if (!us) { T.block(0xd9dbd6, 0, 0, -D / 2 + 0.2, W - 0.4, 1.5, 0.16, { m: 'concrete' }); return; }
  // アメリカ: 後ろに、ガラスの休けい所・駐車場・ヤシの木
  const lz = back - 15, lw = 18; T.box(WHITE, cx, 2.15, lz, lw, 4, 8, { m: 'gloss', s: 1 }).box(0xffe9c8, cx, 1.8, lz + 4.05, lw - 1.6, 2.9, 0.08, { m: 'lit' }).box(DARK, cx, 4.35, lz + 0.8, lw + 1.6, 0.34, 10.4, { m: 'metal' }).box(GREEN, cx, 4.35, lz + 6.04, lw + 1.6, 0.1, 0.06, { m: 'glow' }); for (let k = 0; k <= 7; k++) T.box(DARK, cx - lw / 2 + 0.8 + (k * (lw - 1.6)) / 7, 1.8, lz + 4.12, 0.1, 2.9, 0.1, {}); bolt(T, cx - lw / 2 + 2, 5.6, lz + 4, 0.9);
  for (const s of [-1, 1]) { T.block(0xa5a29a, cx + s * 7, 0.15, lz + 8, 3.4, 0.6, 1.4, { m: 'concrete' }); T.bushes(cx + s * 7, lz + 8, 3, 1, 5, r); } const px = cx + (cx > 0 ? -1 : 1) * (w / 2 + 6); T.pipe(0xd9dcdc, 0.2, [px, 0, D / 2 - 5], [px, 9, D / 2 - 5], 'metal').solid(px, 4.5, D / 2 - 5, 0.5, 9, 0.5).box(DARK, px, 8, D / 2 - 5, 2.8, 3, 0.4, { m: 'gloss' }); for (const s of [-1, 1]) bolt(T, px, 8, D / 2 - 5 + s * 0.24, 1.25);
  for (let k = 0; k < 7; k++) T.tree('palm', -W / 2 + 3 + (k * (W - 6)) / 6, -D / 2 + 3, 9 + r() * 4, 1 + Math.floor(r() * 9e5)); for (const s of [-1, 1]) T.box(0x7f9a4c, s * (W / 2 - 4), 0.17, -4, 7, 0.06, D * 0.7, { m: 'lawn' }).tree('leaf', s * (W / 2 - 4), -10, 8, 1 + Math.floor(r() * 9e5)).tree('leaf', s * (W / 2 - 4), 6, 7, 1 + Math.floor(r() * 9e5));
}
/** 世界の点 → 建物の中の点（正面が +z） */
export function localOf(rect, dir, x, z) { const u = (rect[0] + rect[1]) / 2, v = (rect[2] + rect[3]) / 2, S = [0, 1, 0, -1][dir], C = [1, 0, -1, 0][dir], dx = x - u, dz = z - v; return [dx * C - dz * S, dx * S + dz * C]; }
/** マスに建てる。plot = [T, W, D] */
export function buildCharge(land, a, b, [T, W, D], r) { const s = stations(land).find((q) => chargeAt(land, a, b)?.name === q.name); chargePark(T, W, D, s.bays.map((q) => localOf(s.rect, s.dir, q.x, q.z)), land, r); }
