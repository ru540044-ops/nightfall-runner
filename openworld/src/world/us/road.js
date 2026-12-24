// アメリカの道: 白線・横断歩道・信号・街灯・標識・道ばたの駐車（配置だけ。純ロジック）。1 街区 = 西の道と北の道を受け持つ
import { chargeAt } from '../charge.js';
import { pickOf } from '../jp/bits.js';
import { US_CARS } from './kit.js';
import { BACK, BD, BW, HALF, N, armsAt, lotOf, quarter, signalAt } from './plan.js';

const WHITE = 0xe4e2d8, YEL = 0xd8a82c, line = (P, x, z, w, d, c = WHITE) => P.box(c, x, 0.05, z, w, 0.02, d, {}), PAVE = 0xb7b3a8;
/** はしご形の横断歩道。along 'x' = 東西の道を…ではなく、南北に歩く人が渡る所（縞は x に並ぶ） */
function zebra(P, x, z, len, along) { const n = Math.floor(len / 1.25); for (let k = 0; k < n; k++) { const q = -len / 2 + 0.62 + k * 1.25; if (along === 'x') line(P, x + q, z, 0.6, 3); else line(P, x, z + q, 3, 0.6); } }
const trim = (a, b) => (signalAt(a, b) ? 5.6 : 4.6);   // 交差点の中心の線から先、線を描かない長さ（道の半分の幅に足す）
/** まっすぐな道 1 本分の線。L = 描く長さ、put(横, 縦, 幅, 長さ, 色) */
function lanes(put, w, L) {
  if (w === 1) return; for (const s of [-0.13, 0.13]) put(s, 0, 0.1, L, YEL); const n = Math.floor(L / 12);
  if (w === 3) { for (const s of [-1, 1]) for (let k = 0; k < n; k++) put(s * 3.85, -L / 2 + (k + 0.5) * (L / n), 0.12, 3); for (const s of [-1, 1]) put(s * 7.5, 0, 0.12, L); }
  else for (const s of [-1, 1]) for (let k = 0; k <= Math.floor((L - 8) / 6.4); k++) { const q = -L / 2 + 4 + k * 6.4; put(s * 4.95, q, 2.3, 0.09); }
}
/** 交差点 (a, b): 横断歩道・停止線・信号か「止まれ」・道の名前 */
function crossing(P, a, b, x, z) {
  const m = armsAt(a, b), v = Math.max(m.n, m.s), h = Math.max(m.w, m.e), hw = HALF[v], hn = HALF[h], sig = signalAt(a, b); if (!v || !h) return;
  const arm = (w, dx, dz) => {   // 腕 1 本: 中心から (dx, dz) の向き
    if (!w) return; const H = dx ? hw : hn, W = HALF[w], c = H + 2.4, st = H + 4.7, big = sig || w > 1; if (big) { if (dx) zebra(P, x + dx * c, z, W * 2 - 0.7, 'z'); else zebra(P, x, z + dz * c, W * 2 - 0.7, 'x'); }
    if (sig || w < Math.max(v, h) || (v < 2 && h < 2)) { const o = W / 2; if (dx) line(P, x + dx * st, z - dx * o, 0.45, W - 0.5); else line(P, x + dz * o, z + dz * st, W - 0.5, 0.45); if (!sig) { const q = W + 0.7, X = dx ? x + dx * (st - 0.6) : x + dz * q, Z = dx ? z - dx * q : z + dz * (st - 0.6), yaw = dx ? (dx * Math.PI) / 2 : dz > 0 ? 0 : Math.PI; P.pipe(0x7d8488, 0.035, [X, 0, Z], [X, 2.7, Z], 'plain').art('stop', X + dx * 0.05, 2.35, Z + dz * 0.05, 0.76, 0.76, yaw); } }
  };
  arm(m.n, 0, -1); arm(m.s, 0, 1); arm(m.w, -1, 0); arm(m.e, 1, 0);
  if (sig) for (const [s, q, yaw] of [[-1, 1, Math.PI], [1, -1, 0], [1, 1, -Math.PI / 2], [-1, -1, Math.PI / 2]]) { const X = x + s * (hw + 0.7), Z = z + q * (hn + 0.7), ns = s !== q; P.mesh('usignal', X, 0, Z, { arm: (ns ? hw : hn) * 0.72 }, yaw).solid(X, 2, Z, 0.26, 4, 0.26); const st = 'st' + (Math.abs(ns ? b / N : a / N) % 4), C = Math.cos(yaw), S = Math.sin(yaw), A = -(ns ? hw : hn) * 0.5; P.art(st, X + C * A + S * 0.1, 6.0, Z - S * A + C * 0.1, 1.9, 0.29, yaw); }
}
/** 歩道のかど・ふちの石・目地。r = 街区の中の土地（道から BACK だけ下がった所） */
function walks(P, l, i, j, green) {
  const x0 = i * BW + HALF[l.w], x1 = (i + 1) * BW - HALF[l.e], z0 = j * BD + HALF[l.n], z1 = (j + 1) * BD - HALF[l.s], S = 0.14, [a, b, c, d] = l.r, put = (u0, u1, v0, v1) => P.box(PAVE, (u0 + u1) / 2, S / 2, (v0 + v1) / 2, u1 - u0, S, v1 - v0, { m: 'concrete', s: 1 }), edge = (x, z, w, h) => P.box(0xa5a29a, x, S / 2 + 0.006, z, w, S + 0.012, h, { m: 'concrete' });
  if (l.w) { put(x0, a, z0, z1); edge(x0 + 0.08, (z0 + z1) / 2, 0.16, z1 - z0); } if (l.e) { put(b, x1, z0, z1); edge(x1 - 0.08, (z0 + z1) / 2, 0.16, z1 - z0); } const u0 = l.w ? a : x0, u1 = l.e ? b : x1; if (l.n) { put(u0, u1, z0, c); edge((u0 + u1) / 2, z0 + 0.08, u1 - u0, 0.16); } if (l.s) { put(u0, u1, d, z1); edge((u0 + u1) / 2, z1 - 0.08, u1 - u0, 0.16); }
  const J = 0x7d7a72, seam = (x, z, w, h) => P.box(J, x, 0.146, z, w, 0.012, h, {}); for (let z = Math.ceil(z0 / 3) * 3; z < z1; z += 3) { if (l.w) seam((x0 + a) / 2, z, a - x0, 0.03); if (l.e) seam((b + x1) / 2, z, x1 - b, 0.03); } for (let x = Math.ceil(u0 / 3) * 3; x < u1; x += 3) { if (l.n) seam(x, (z0 + c) / 2, 0.03, c - z0); if (l.s) seam(x, (d + z1) / 2, 0.03, z1 - d); }
  if (green) { const G = 1.1; for (const [on, x, z, w, h] of [[l.w === 1, x0 + 0.16 + G / 2, (z0 + z1) / 2, G, z1 - z0 - 8], [l.e === 1, x1 - 0.16 - G / 2, (z0 + z1) / 2, G, z1 - z0 - 8], [l.n === 1, (x0 + x1) / 2, z0 + 0.16 + G / 2, x1 - x0 - 8, G], [l.s === 1, (x0 + x1) / 2, z1 - 0.16 - G / 2, x1 - x0 - 8, G]]) if (on) P.box(0x7f9a4c, x, 0.151, z, w, 0.03, h, { m: 'lawn' }); }
}
/** 歩道の物: 街灯・木・消火栓・メーター・ごみ箱・標識・止めた車 */
function furniture(P, l, i, j, r, q) {
  const city = q === 'downtown' || q === 'brick', palm = q === 'strip' || q === 'coast', x0 = i * BW, x1 = (i + 1) * BW, z0 = j * BD, z1 = (j + 1) * BD;
  const VEC = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(String), gate = chargeAt('us', i, j)?.dir ?? -1;   // 充電スタンドの出入口の前には、木を植えない
  // side: 道に沿った 1 辺。at(t, o) = 角から t m・道の真ん中から o m の所
  for (const [w, len, at, face, along] of [[l.w, BD, (t, o) => [x0 + o, z0 + t], [-1, 0], 'z'], [l.e, BD, (t, o) => [x1 - o, z0 + t], [1, 0], 'z'], [l.n, BW, (t, o) => [x0 + t, z0 + o], [0, -1], 'x'], [l.s, BW, (t, o) => [x0 + t, z1 - o], [0, 1], 'x']]) {
    if (!w) continue; const H = HALF[w], k0 = 20, [fx, fz] = face, yaw = Math.atan2(fx, fz), put = (kind, t, o, m = {}) => { const [x, z] = at(t, o); P.mesh(kind, x, 0.14, z, m, yaw); return [x, z]; };
    for (let q = 0, n = w === 1 ? 3 : 4; q < n; q++) { const t = 14 + (q * (len - 28)) / (n - 1); const [x, z] = at(t, H + 0.6); P.lamp(x, z, w === 1 ? 7 : 8.6, fx, fz); }
    if (q !== 'desert' && (w > 1 || q === 'suburb')) for (let t = k0 - 4; t < len - 14; t += w === 1 ? 17 : 14) { if (r() < 0.2) continue; const [x, z] = at(t, H + (w === 1 ? 0.75 : 1.2)), kind = palm || (w === 3 && !city) ? 'palm' : 'leaf', h = kind === 'palm' ? 9 + r() * 5 : 6.4 + r() * 2.8, id = 1 + Math.floor(r() * 9e5); if (gate === VEC.indexOf(String(face)) && Math.abs(t - len / 2) < 12) continue; P.tree(kind, x, z, h, id, 0.14); if (city) P.box(0x4a3f30, x, 0.155, z, 1.5, 0.02, 1.5, { m: 'scrub' }); }
    { const [x, z] = put('hydrant', 15 + r() * 3, H + 0.7, { c: r() < 0.5 ? 0xc8281c : 0xd8b030 }); P.solid(x, 0.5, z, 0.3, 0.8, 0.3); }
    if (w === 2) { for (let t = 17; t < len - 15; t += 6.4) { if (city && r() < 0.8) put('meter', t, H + 0.45); if (r() < (city ? 0.68 : 0.42)) { const [x, z] = at(t + 3, H - 1.15); P.car(pickOf(US_CARS, r), x, z, along, { len: r() < 0.3 ? 5 : 4.6 }); } } }
    if (w === 1) for (let t = 24; t < len - 18; t += 9) if (r() < 0.16) { const [x, z] = at(t, H - 1); P.car(pickOf(US_CARS, r), x, z, along, { len: 4.6 }); }
    if (city) { put('basket', 13, H + 0.9); if (r() < 0.5) { const [x, z] = put('mailbox', len - 14, H + 0.8); P.solid(x, 0.7, z, 0.5, 1.2, 0.5); } if (r() < 0.4) { const [x, z] = at(len * 0.5 + 4, H + 1.4); P.mesh('scan', x, 0.14, z, { id: 'bench', s: [1.3, 1, 1] }, yaw + Math.PI).solid(x, 0.4, z, along === 'x' ? 1.6 : 0.5, 0.5, along === 'x' ? 0.5 : 1.6); } }
    if (r() < 0.6) { const [x, z] = at(len - 19, H + 0.55), id = pickOf(['speed', 'park', 'park'], r), y2 = along === 'z' ? (fx < 0 ? 0 : Math.PI) : fz < 0 ? -Math.PI / 2 : Math.PI / 2, s = Math.sin(y2), c = Math.cos(y2); P.pipe(0x7d8488, 0.03, [x, 0, z], [x, 2.8, z], 'plain').art(id, x + s * 0.045, 2.45, z + c * 0.045, 0.5, 0.67, y2); }
  }
}
/** 街区 (i, j) の道と歩道 */
export function roads(P, i, j, r) {
  const a = i * N, b = j * N, l = lotOf(i, j), x = i * BW, z = j * BD, q = quarter(i, j), nw = armsAt(a, b), ne = armsAt(a + N, b), sw = armsAt(a, b + N), top = (m) => HALF[Math.max(m.w, m.e)], sideW = (m) => HALF[Math.max(m.n, m.s)];
  if (l.w) { const z0 = z + top(nw) + trim(a, b), z1 = z + BD - top(sw) - trim(a, b + N), L = z1 - z0, m = (z0 + z1) / 2; lanes((o, t, w, d, c) => line(P, x + o, m + t, w, d, c), l.w, L); }
  if (l.n) { const x0 = x + sideW(nw) + trim(a, b), x1 = x + BW - sideW(ne) - trim(a + N, b), L = x1 - x0, m = (x0 + x1) / 2; lanes((o, t, w, d, c) => line(P, m + t, z + o, d, w, c), l.n, L); }
  crossing(P, a, b, x, z); walks(P, l, i, j, q === 'suburb' || q === 'coast'); if (q !== 'freeway' && q !== 'zone') furniture(P, l, i, j, r, q); else if (q === 'zone') furniture(P, l, i, j, r, 'suburb'); return l;
}
export { BACK };
