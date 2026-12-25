// 本物の街の駅のホーム（純ロジック）: 表（platform-list.js）と線路から、床の形・歩ける所・看板の場所を出す。形を組むのは platform-parts.js
import { trackLine } from '../../life/rail-line.js';
import { PLATFORMS } from './platform-list.js';

/** 線路のまん中からホームのふちまで・レールの台からホームの床までの高さ・幅を書く間・幅の 1 目盛り [m] */
export const EDGE = 1.62, RISE = 1.36, EVERY = 8, UNIT = 0.25;
/** 階段の穴: 切れの始まりから・長さ・幅・奥のふちから */
export const STAIR = { from: 1.3, len: 5.4, wide: 1.5, back: 0.25, need: 3 };
/** 線路の点 o = [x, z, 向き x, 向き z, 高さ] から、進む向きの右（side = 1）か左へ d m の点。z は南へ増えるので、右手 = (-向き z, 向き x) */
export const across = (o, side, d) => [o[0] - o[3] * side * d, o[1] + o[2] * side * d];
export const platformsOf = (id) => PLATFORMS[id] || [];
/** 幅 1 文字 ⇔ m。大文字 = 背中合わせの島のホーム */
export const widthChar = (m, isle) => String.fromCharCode((isle ? 64 : 96) + Math.max(1, Math.min(26, Math.round(m / UNIT)))), widthOf = (c) => (c.charCodeAt(0) & 31) * UNIT, isleAt = (c) => c.charCodeAt(0) < 96;

/** 街 id のホームを全部。data = rail.bin の中身 */
export function layPlatforms(id, data) {
  const lines = new Map(), T = [0, 0, 0, 0, 0]; return level(platformsOf(id).map(([k, s0, side, name, code], i) => {
    if (!lines.has(k)) lines.set(k, trackLine(data.tracks[k])); const L = lines.get(k), pts = [...code].map((c, j) => { L.pose(s0 + j * EVERY, T); return { x: T[0], z: T[1], ux: T[2], uz: T[3], h: T[4] + RISE, w: widthOf(c), isle: isleAt(c), b: 0 }; }), n = pts.length, mid = (n - 1) / 2, [route, color] = data.routes[data.tracks[k][0]];
    let stair = -1, best = 1e9; for (let j = 1; j < n - 2; j++) if (Math.min(pts[j].w, pts[j + 1].w) >= STAIR.need && Math.abs(j + 0.5 - mid) < best) { best = Math.abs(j + 0.5 - mid); stair = j; } let r = 0; for (const p of pts) r = Math.max(r, Math.hypot(p.x - pts[Math.floor(mid)].x, p.z - pts[Math.floor(mid)].z)); const c = pts[Math.floor(mid)];
    return { i, id, k, s0, side, name, route, color, L, pts, n, len: (n - 1) * EVERY, stair, us: id === 'newyork', x: c.x, z: c.z, r: r + 12 };
  }));
}
/** 島のホーム: となりの線路と高さが違うので、まん中で同じ高さになるように、奥へ向かって坂を付ける（b = 奥のふちでの高さの差）。相手がいない所は、壁のあるホームにする */
function level(L) {
  const o = {}, m = {}, B = L.map((P) => P.pts.map((p, j) => { if (!p.isle) return 0; spot(P, j * EVERY, p.w + 0.3, o); let b = null; for (const Q of L) { if (Q === P || Q.name !== P.name) continue; const q = locate(Q, o.x, o.z, m); if (q && q.off < 1 && q.d > -0.2 && q.d < q.w + 0.5 && Math.abs(q.y - p.h) < 1.7 && (b === null || Math.abs(q.y - p.h) < Math.abs(b))) b = q.y - p.h; } return b === null ? null : b / 2; }));
  L.forEach((P, i) => P.pts.forEach((p, j) => { if (B[i][j] === null) p.isle = false; else p.b = B[i][j]; })); return L;
}
/** ふちから d m の所の、坂の分の高さ */
const rise = (b, d, w) => (b && d > 0 ? b * Math.min(1.1, d / w) : 0);
/** ホーム P の、始まりから a m・ふちから d m の点 → o = { x, z, y 床の高さ（見える座標）, ux, uz 線路の向き, w 幅 } */
export function spot(P, a, d, o = {}) {
  const f = Math.max(0, Math.min(P.n - 1.0001, a / EVERY)), j = Math.floor(f), t = f - j, p = P.pts[j], q = P.pts[j + 1], ux = p.ux + (q.ux - p.ux) * t, uz = p.uz + (q.uz - p.uz) * t, l = Math.hypot(ux, uz) || 1, e = (EDGE + d) * P.side; o.ux = ux / l; o.uz = uz / l; o.x = p.x + (q.x - p.x) * t - o.uz * e; o.z = p.z + (q.z - p.z) * t + o.ux * e; o.w = p.w + (q.w - p.w) * t; o.y = p.h + (q.h - p.h) * t + rise(p.b + (q.b - p.b) * t, d, o.w); o.isle = p.isle && q.isle; return o;
}
/** (x, z) は、ホーム P のどこか → o = { a 始まりから, d ふちから（マイナス = 線路の側）, w 幅, y 床の高さ }。遠ければ null */
export function locate(P, x, z, o = {}) {
  if (Math.hypot(P.x - x, P.z - z) > P.r) return null; let best = 1e9; for (let j = 0; j < P.n - 1; j++) { const p = P.pts[j], q = P.pts[j + 1], dx = q.x - p.x, dz = q.z - p.z, l = dx * dx + dz * dz || 1, t = ((x - p.x) * dx + (z - p.z) * dz) / l, c = Math.max(0, Math.min(1, t)), ex = x - p.x - dx * c, ez = z - p.z - dz * c, m = ex * ex + ez * ez; if (m >= best) continue; best = m; const s = Math.sqrt(l); o.a = (j + t) * EVERY; o.d = ((-(dz / s) * ex + (dx / s) * ez) * P.side) - EDGE; o.w = p.w + (q.w - p.w) * c; o.y = p.h + (q.h - p.h) * c + rise(p.b + (q.b - p.b) * c, o.d, o.w); o.off = t < -0.02 && j === 0 ? -t * EVERY : t > 1.02 && j === P.n - 2 ? (t - 1) * EVERY : 0; } return o;
}
/** ホームの上か（m = ふちの内がわへの余裕） */
export const onDeck = (P, x, z, o = {}, m = 0) => { const q = locate(P, x, z, o); return !!q && !q.off && q.d > m && q.d < q.w - m; };
/** 階段の口（改札へ） → { x, z, y, a, d }。広い所が無いホームは、奥の壁の扉 */
export function exitOf(P) { const door = P.stair < 0, a = door ? Math.floor((P.n - 1) / 2) * EVERY + 4 : P.stair * EVERY + STAIR.from - 0.55, o = spot(P, a, 0), d = door ? o.w - 0.7 : o.w - STAIR.back - STAIR.wide / 2; return { ...spot(P, a, d), a, d, door }; }

/** 切れ j に置く物。0 = 何も無い */
export const thingAt = (P, j) => { if (j === P.stair || j < 1 || j > P.n - 3) return ''; const k = (j + P.i * 2) % 6; return k === 1 ? 'bench' : k === 3 ? 'name' : k === 4 ? (P.us ? 'bench' : 'vend') : k === 5 ? 'next' : ''; };
/** 看板の場所 [{ t: name 駅名・next 次の電車, x, y, z, yaw, w, h }]。形（板）と、文字（render/station-boards.js）の両方で使う */
export function boardsOf(P) {
  const out = []; for (let j = 0; j < P.n - 1; j++) { const t = thingAt(P, j), o = spot(P, (j + 0.5) * EVERY, 0), face = Math.atan2(o.uz * P.side, -o.ux * P.side); if (t === 'name') { const q = spot(P, (j + 0.5) * EVERY, o.w - (o.isle ? 0.5 : 0.24)); out.push({ t, j, x: q.x, y: q.y + (P.us ? 1.95 : 1.62), z: q.z, yaw: face, w: P.us ? 2.6 : 2.3, h: P.us ? 0.52 : 0.86 }); } else if (t === 'next') { const q = spot(P, (j + 0.5) * EVERY, Math.min(1.9, o.w * 0.6)); out.push({ t, j, x: q.x, y: q.y + 2.66, z: q.z, yaw: Math.atan2(o.ux, o.uz), w: 1.7, h: 0.5 }); } } return out;
}
