// 跡地の形 その 1: 全部の跡地に共通の物（門前・通り・広場）と、銀行・市役所・教会（純ロジック）。
import { pick } from './ruin-kit.js';

/** 共通: 門前のさく・通りの灯り・がれき・車 → 花だん・旗・噴水。hw・hd は敷地の半分 */
export function common(K, hw, hd, posts) {
  const { b, ok, fine, full, v } = K, along = (n, f) => { for (let k = 0; k < n; k++) f(k); };
  for (const s of [-1, 1]) {
    for (let q = 15; q < hd - 4; q += 14) for (const t of [-1, 1]) K.lamp(s * 5.4, t * q, -s, 0); for (let q = 17; q < hw - 4; q += 15) for (const t of [-1, 1]) K.lamp(t * q, s * 5.4, 0, -s);
    if (!ok) {   // 立入禁止のさくと土のう（門の片側だけ。通れる）
      for (const [x, z, al] of [[s * 2.6, hd - 2.6, 'x'], [-s * 2.6, -hd + 2.6, 'x'], [hw - 2.6, s * 2.6, 'z'], [-hw + 2.6, -s * 2.6, 'z']]) if (s > 0) { along(5, (k) => { const o = (k - 2) * 0.62; b(x + (al === 'x' ? o : 0), 0.62, z + (al === 'x' ? 0 : o), al === 'x' ? 0.62 : 0.1, 0.34, al === 'x' ? 0.1 : 0.62, k % 2 ? 'dark' : 'orange'); }); along(6, (k) => b(x + (al === 'x' ? (k - 2.5) * 0.56 : (k % 2) * 0.1), 0, z + (al === 'x' ? (k % 2) * 0.1 : (k - 2.5) * 0.56), al === 'x' ? 0.54 : 0.4, 0.3, al === 'x' ? 0.4 : 0.54, 'sack', 1)); }
      K.blood(s * 1.4, s * hd * 0.4, 9).blood(s * hw * 0.42, -s * 1.2, 9);
    }
    if (fine) for (let q = 12; q < hd - 8; q += 14) for (const t of [-1, 1]) K.bed(s * 5.9, t * (q + 5), 0.9, 4.4);
    if (full) for (let q = 13; q < hw - 6; q += 15) for (const t of [-1, 1]) { b(t * q, 0, s * 6, 0.1, 5.2, 0.1, 'dark', 1); b(t * q + 0.62, 3.7, s * 6, 1.1, 1.4, 0.04, pick(['royal', 'orange', 'blue', 'cloth'], v(q, s, t))); b(t * q + 0.62, 4.2, s * 6, 1.1, 0.34, 0.05, 'ivory'); }
  }
  for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.5, r = 7.6 + v(k) * 3; K.rubble(Math.cos(a) * r, Math.sin(a) * r + 1, 1.2, 1.1, 9); }
  if (!ok) for (let k = 0; k < hw * hd / 130; k++) { const x = (v(k, 31) - 0.5) * (hw * 2 - 10), z = (v(k, 32) - 0.5) * (hd * 2 - 10); if (k % 4 === 3) K.blood(x, z, 5); else K.rubble(x, z, 1.5, 1.2, 4 + Math.floor(v(k, 33) * 7), [['conc', 'soot', 'brick', 'rot'], ['tin', 'dark', 'pane', 'sack'], ['wood', 'rot', 'ivory', 'sack']][k % 3]); }   // 敷地じゅうのがれき・ごみ
  if (fine) for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) if (i * i + k * k < 18) b(i * 1.9, 0.05, k * 1.9, 1.84, 0.04, 1.84, (i + k) % 2 ? 'ivory' : (i * k) % 3 ? 'brick' : 'stone');   // 広場の敷石
  if (ok) for (let c = 0; c < 4; c++) {   // 広場の電球
    const [ax, az] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][c], [bx, bz] = [[1, -1], [1, 1], [-1, 1], [-1, -1]][c]; b(ax * 6.8, 0, az * 6.8, 0.12, 4.6, 0.12, 'wood', 1); if (fine) for (let q = 1; q < 11; q++) { const t = q / 11; b((ax + (bx - ax) * t) * 6.8, 4.3 - Math.sin(t * Math.PI) * 0.7, (az + (bz - az) * t) * 6.8, 0.14, 0.18, 0.14, q % 4 ? 'crystal' : 'gem'); }
  }
  if (fine) { K.bench(-8.6, 9.6).bench(8.6, 9.6).bench(9.6, -8.6, 'z').bench(-9.6, 8, 'z'); }
  if (full) { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; b(8.4 + Math.sin(a) * 1.75, 0, 8.4 + Math.cos(a) * 1.75 - 1.4, 1.2, 0.5, 1.2, 'stone', 1); } b(8.4, 0, 7, 2.6, 0.42, 2.6, 'water'); b(8.4, 0, 7, 0.5, 1.5, 0.5, 'marble', 1); b(8.4, 1.5, 7, 1.3, 0.16, 1.3, 'marble'); b(8.4, 1.66, 7, 0.34, 0.6, 0.34, 'water'); }
  for (const [role, x, z, yaw, from] of posts) if (role !== 'merchant' || from > 1) K.stall(x, z, yaw, from, { cook: 'orange', doctor: 'white', smith: 'dark', merchant: 'tarp' }[role] || 'orange');
  if (ok && !fine) for (const s of [-1, 1]) { b(s * (hw - 9), 0, hd - 9, 3.2, 1.1, 2.1, 'orange', 1); for (let k = 0; k < 7; k++) b(s * (hw - 9) - 1 + k * 0.33, 1, hd - 9 + v(k) - 0.5, 0.5, 0.3 + v(k, 1) * 0.4, 0.5, k % 2 ? 'conc' : 'rot'); }   // 片付けのごみ箱
}

/** 銀行。front = 南。柱の並ぶ玄関・窓口・奥の金庫室。big = 本店 */
export function bank(K, [x, z, w, d], big) {
  const { b, ok, fine, full, v } = K, H = big ? 9 : 6.4, zf = z + d / 2, zb = z - d / 2, x0 = x - w / 2, x1 = x + w / 2, m = fine ? 'marble' : ok ? 'conc' : 'soot', zc = zf - (big ? 12 : 8), zp = zb + (big ? 10 : 8), g = 2, R0 = 1.5;
  K.slab(x, 0, z, w + 1, d + 1, 0.16, 'stone', 1); for (let i = 0; i < w / 4; i++) for (let k = 0; k < d / 4; k++) b(x0 + 2 + i * 4 - 0.5 * (w % 4 ? 1 : 0), 0.16, zb + 2 + k * 4 - 0.5 * (d % 4 ? 1 : 0), 3.96, 0.03, 3.96, (i + k) % 2 ? 'marble' : fine ? 'ivory' : 'conc');
  K.wall(x0, zb, x1, zb, 0, H, m).wall(x0, zb, x0, zf, 0, H, m).wall(x1, zb, x1, zf, 0, H, m).wall(x0, zf, x - g, zf, 0, H, m).wall(x + g, zf, x1, zf, 0, H, m).wall(x - g, zf, x + g, zf, 3.6, H - 3.6, m);
  const F = K.face(x, z, w + 0.32, d + 0.32, 's'); for (let u = 4.2; u < w / 2 - 1; u += 4.4) for (const s of [-1, 1]) { K.window(F, s * u, 1, 1.8, H * 0.32); K.window(F, s * u, H * 0.55, 1.8, H * 0.26); }
  for (const f of ['e', 'w', 'n']) { const S = K.face(x, z, w + 0.32, d + 0.32, f); for (let u = -S.len / 2 + 3; u < S.len / 2 - 1; u += 4.6) { K.window(S, u, 1.2, 1.7, H * 0.3); K.window(S, u, H * 0.58, 1.7, H * 0.24); } }
  for (const f of ['s', 'e', 'w', 'n']) { const S = K.face(x, z, w + 0.32, d + 0.32, f); for (const [y, h] of [[0, 0.8], [H * 0.5, 0.22]]) if (f !== 's') S.put(0, y, 0.04, S.len, h, 0.12, 'stone'); else for (const e of [-1, 1]) S.put(e * (S.len / 4 + g / 2), y, 0.04, S.len / 2 - g, h, 0.12, 'stone'); }
  const nc = big ? 5 : 3, zc0 = zf + 1.9;   // 玄関の柱と、三角の破風
  for (let k = 0; k < nc; k++) for (const s of [-1, 1]) { const u = 2.9 + k * (big ? 3.8 : 3.6), low = !ok && v(k, s) < 0.3; b(x + s * u, 0, zc0, 1.4, 0.4, 1.4, 'stone', 1); b(x + s * u, 0.4, zc0, 0.92, low ? H * (0.3 + v(k, s, 1) * 0.3) : H - 0.9, 0.92, fine ? 'ivory' : 'conc', 1); if (!low) b(x + s * u, H - 0.5, zc0, 1.4, 0.5, 1.4, 'stone'); else K.rubble(x + s * u, zc0 + 1.6, 1.4, 1.2, 9, ['soot', 'conc']); }
  const pw = big ? 38 : 22; K.slab(x, H, zc0 - 0.7, pw, 3.4, 0.9, m); for (let k = 0; k < 6; k++) if (ok || v(k, 9) < 0.8) K.slab(x + (ok ? 0 : -1.4 * k * 0.3), H + 0.9 + k * 0.5, zc0 - 0.7 + (k % 2) * 0.1, pw * (1 - k / 6.4), 2.8, 0.5, k % 2 ? 'stone' : fine ? 'ivory' : 'conc');
  b(x, 0, zf + 2.6, 5.6, 0.12, 2.4, 'stone', 1); if (fine) { b(x, 0.13, zf + 1.4, 2.4, 0.02, 5.4, 'cloth'); for (const s of [-1, 1]) K.bed(x + s * (w / 2 - 1.8), zf + 3.4, 2.6, 1.2); }
  for (let i = 0; i < Math.round(w / 5); i++) for (let k = 0; k < Math.round(d / 5); k++) if (ok || v(i, k, 5) > 0.3) b(x0 + (w / Math.round(w / 5)) * (i + 0.5), H, zb + (d / Math.round(d / 5)) * (k + 0.5), w / Math.round(w / 5), 0.3, d / Math.round(d / 5), 'conc'); else K.rubble(x0 + 5 * (i + 0.5), zb + 5 * (k + 0.5), 1.5, 1.5, 5, ['conc', 'soot']);
  for (const [f, y] of [['s', H + 0.3], ['n', H + 0.3], ['e', H + 0.3], ['w', H + 0.3]]) { const S = K.face(x, z, w, d, f); if (f !== 's') S.put(0, y, 0.05, S.len + 0.4, 0.6, 0.3, 'stone'); }
  const wall = (u, a, y, h, mat, o = 0.2) => b(u, y, zp + o, a, h, 0.08, mat);   // 奥の壁: 腰板・額・時計・銀行の印
  if (ok) { for (const s of [-1, 1]) { const a = w / 2 - R0 - 0.5, c = x + s * (R0 + 0.3 + a / 2); wall(c, a, 0.16, 1.5, 'wood'); wall(c, a, 1.66, 0.1, 'gold', 0.23); for (let k = 0; k < Math.floor(a / 3.4); k++) { const u = c - a / 2 + 1.9 + k * 3.4; if (fine) { wall(u, 2, 2.3, 1.4, 'wood'); wall(u, 1.76, 2.42, 1.16, pick(['royal', 'blue', 'leaf', 'orange', 'ivory'], v(k, s, 41)), 0.26); } else wall(u, 1.5, 2.3, 1.8, 'sack'); } } wall(x, 1.9, 3.7, 1.9, 'ivory'); wall(x, 1.5, 3.9, 1.5, 'royal', 0.26); wall(x, 0.24, 4, 1.3, 'gold', 0.32); wall(x, 1.1, 4.5, 0.24, 'gold', 0.32); }
  else for (let k = 0; k < 9; k++) { const u = x + (v(k, 42) - 0.5) * (w - 6); if (Math.abs(u - x) > 2.4) wall(u, 0.3 + v(k, 43) * 1.6, 0.5 + v(k, 44) * 2, 0.3 + v(k, 45) * 1.6, k % 3 ? 'conc' : 'cloth', 0.17); }
  // 窓口: カウンターとガラス（人は左の端から奥へ行ける）
  const cl = w - 6.4, cx = x + 1.6; K.wall(cx - cl / 2, zc, cx + cl / 2, zc, 0.16, 1.02, 'wood', 0.7); b(cx, 1.18, zc, cl + 0.1, 0.08, 0.9, fine ? 'marble' : 'dark');
  for (let k = 0; k * 2.6 < cl - 1.4; k++) { const u = cx - cl / 2 + 1.3 + k * 2.6; b(u - 1.3, 1.26, zc, 0.08, 1.1, 0.5, 'gold'); if (ok || v(k, 3) < 0.4) b(u, 1.26, zc, 2.3, ok ? 1 : 0.4, 0.04, 'glass'); if (fine) { b(u, 1.26, zc - 0.3, 0.5, 0.34, 0.06, 'dark'); b(u, 1.3, zc - 0.26, 0.42, 0.26, 0.02, 'win'); b(u + 0.6, 1.26, zc + 0.2, 0.3, 0.05, 0.2, 'ivory'); } }
  for (let k = 0; k < (big ? 4 : 2); k++) { const u = cx - cl / 2 + 3 + k * 7; b(u, 0.16, zc - 3.4, 2, 0.74, 0.9, 'wood', 1); if (!ok) b(u + 0.4, 0.9, zc - 3.3, 0.6, 0.4, 0.5, 'pane'); else b(u, 0.9, zc - 3.6, 0.6, 0.42, 0.08, fine ? 'win' : 'pane'); }
  for (let k = 0; k < (big ? 40 : 22); k++) if (!ok) b(x + (v(k, 1) - 0.5) * (w - 3), 0.2, z + (v(k, 2) - 0.5) * (d - 3), 0.24 + v(k, 3) * 0.2, 0.01, 0.2, v(k, 4) < 0.6 ? 'ivory' : 'leaf');   // 散らばった書類とお札
  for (const s of [-1, 1]) for (let k = 0; k < (big ? 3 : 1); k++) { K.bench(x + s * (w / 2 - 2.4), zf - 3 - k * 2.6, 'z'); if (fine) { b(x + s * (4 + k * 2), 0.16, zc + 2.4, 0.12, 0.95, 0.12, 'gold'); b(x + s * (5 + k * 2), 0.9, zc + 2.4, 2, 0.06, 0.05, 'cloth'); } }
  if (ok) for (const s of big ? [-1, 0, 1] : [0]) { const u = x + s * w * 0.3, y = H - 1.8; b(u, y + 0.4, zf - 5, 0.05, 1.4, 0.05, 'gold'); for (let k = 0; k < 6; k++) { const a = k * 1.047; b(u + Math.sin(a) * 0.7, y, zf - 5 + Math.cos(a) * 0.7, 0.18, 0.34, 0.18, 'crystal'); } b(u, y + 0.3, zf - 5, 1.6, 0.08, 1.6, 'gold'); }
  // 金庫室: 丸い扉。取り返すまでは閉まっている
  const dy = 0.16, R = R0; K.wall(x0, zp, x - R, zp, 0, H, m).wall(x + R, zp, x1, zp, 0, H, m).wall(x - R, zp, x + R, zp, 3.2, H - 3.2, m); const ring = (cx2, cz, al, t, r, mat) => { for (let k = 0; k < 7; k++) { const y = (k - 3) * (r * 2 / 7), c = 2 * Math.sqrt(Math.max(0.05, r * r - y * y)); b(cx2, dy + 1.5 + y - r / 7, cz, al ? c : t, r * 2 / 7, al ? t : c, mat); } };
  if (!ok) { b(x, 0.16, zp, R * 2, 3.05, 0.3, 'dark', 1); ring(x, zp + 0.24, true, 0.24, 1.42, 'tin'); ring(x, zp + 0.4, true, 0.12, 0.9, 'conc'); for (const s of [-1, 1]) { b(x, dy + 1.44, zp + 0.52, 1.3, 0.1, 0.1, 'gold'); b(x, dy + 0.85, zp + 0.52, 0.1, 1.3, 0.1, 'gold'); if (s > 0) K.blood(x - 1, zp + 1.6, 8, 0.2); } }
  else { b(x + R + 0.1, 0.16, zp + 1.5, 0.3, 3, 2.9, 'dark', 1); ring(x + R - 0.12, zp + 1.5, false, 0.2, 1.42, 'tin'); ring(x + R - 0.28, zp + 1.5, false, 0.1, 0.8, 'gold'); b(x, 3, (zb + zp) / 2, 1.6, 0.12, 0.3, 'win'); }
  for (const s of [-1, 1]) for (let k = 0; k < Math.floor(w / 2 / 1.5) - 1; k++) { const u = x + s * (2.6 + k * 1.5); b(u, 0.16, zb + 0.6, 1.44, 2.5, 0.7, 'tin', 1); for (let q = 0; q < 3; q++) b(u, 0.5 + q * 0.75, zb + 0.97, 1.2, 0.56, 0.04, q % 2 ? 'conc' : 'dark'); }
  if (full) for (let k = 0; k < 9; k++) b(x + (k % 3 - 1) * 0.5, 0.16 + Math.floor(k / 3) * 0.2, zb + 0.9, 0.44, 0.17, 0.24, 'gold');
  K.nest(x + w * 0.28, z + d * 0.18, big ? 2.2 : 1.6);
}

function cityhall(K) {
  const { b, ok, fine, full, v } = K, m = ['soot', 'conc', 'plaster'], x = -26, z = -31;
  K.block({ x, z, w: 36, d: 20, n: 3, fl: 3.6, door: 's', m, cut: 1 }); const th = ok ? 19 : 14.5, tz = -19.6;   // 時計塔
  for (let k = 0; k < Math.floor(th / 3); k++) { b(x - 7, k * 3, tz, 5.4, 3, 5.4, fine ? 'plaster' : ok ? 'conc' : 'soot', 1); b(x - 7, k * 3 + 2.8, tz, 5.7, 0.2, 5.7, fine ? 'white' : 'conc'); } const y = Math.floor(th / 3) * 3;
  const cy = ok ? y - 2.2 : y - 2.4; for (const [f, F] of ['s', 'e', 'w'].map((q) => [q, K.face(x - 7, tz, 5.4, 5.4, q)])) if (f) { for (let k = 0; k < 7; k++) { const q = (k - 3) * 0.5, c = 2 * Math.sqrt(1.75 * 1.75 - q * q); F.put(0, cy + q - 0.25, 0.08, c, 0.5, 0.12, ok ? 'ivory' : 'sack'); } F.put(0, cy, 0.17, 0.12, 1.2, 0.04, 'dark'); F.put(-0.42, cy - 0.05, 0.17, 0.9, 0.12, 0.04, 'dark'); if (fine) for (const [a, c] of [[0, 1.42], [0, -1.5], [1.42, 0], [-1.42, 0]]) F.put(a, cy + c - 0.08, 0.16, 0.16, 0.16, 0.04, 'gold'); }
  if (ok) { for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b(x - 7 + a * 2.2, y, tz + c * 2.2, 0.6, 2.6, 0.6, 'stone'); for (let k = 0; k < 5; k++) b(x - 7, y + 2.6 + k * 0.6, tz, 5.6 - k * 1.1, 0.6, 5.6 - k * 1.1, 'kawara'); if (fine) { b(x - 7, y + 0.8, tz, 1.3, 1.3, 1.3, 'gold'); b(x - 7, y + 0.6, tz, 1.7, 0.24, 1.7, 'gold'); } } else { for (let k = 0; k < 9; k++) b(x - 7 - 2.4 + (k % 3) * 2.4, y, tz - 2.4 + Math.floor(k / 3) * 2.4, 0.9, 0.3 + v(k) * 1.5, 0.9, 'soot'); K.rubble(x - 7, tz + 5, 3, 2, 26, ['soot', 'conc', 'kawara']); }
  for (let k = 0; k < 4; k++) b(x + 3, 0, -20.6 + k * 0.7, 9 + k * 0.6, 0.64 - k * 0.16, 0.7, 'stone', 1); if (full) for (const s of [-1, 1]) { b(x + 3 + s * 6.4, 0, -16.5, 0.12, 8, 0.12, 'dark', 1); b(x + 3 + s * 6.4 + 1.1, 6.2, -16.5, 2.1, 1.5, 0.04, s > 0 ? 'blue' : 'orange'); }
  K.block({ x: 28, z: -34, w: 28, d: 12, n: 2, door: 's', m, cut: -1 }).block({ x: -28, z: 34, w: 26, d: 12, n: 2, door: 'n', m: ['soot', 'brick', 'brick'], awn: 'tarp' }).block({ x: 30, z: 36, w: 24, d: 11, n: 2, door: 'n', m, awn: 'orange' });
  K.nest(-12, -12, 2).nest(14, 26, 1.6).wreck(12, -13, 'z').wreck(-14, 15, 'x', 'brick').rubble(16, -22, 3, 2, 18).laundry(28, 5.4, -27.6, 20);
}

function church(K) {
  const { b, ok, fine, full, v } = K, x = -19, z = -21, w = 14, d = 26, H = 6.4, x0 = x - 7, x1 = x + 7, zf = -8, zb = -34, m = fine ? 'ivory' : ok ? 'conc' : 'soot';
  K.slab(x, 0, z, w + 1, d + 1, 0.16, 'stone', 1); K.wall(x0, zb, x1, zb, 0, H, m).wall(x0, zb, x0, zf, 0, H, m).wall(x1, zb, x1, zf, 0, H, m).wall(x0, zf, x - 1.5, zf, 0, H, m).wall(x + 1.5, zf, x1, zf, 0, H, m).wall(x - 1.5, zf, x + 1.5, zf, 3.4, H - 3.4, m);
  for (let k = 0; k < 7; k++) { const t = k / 7, o = (w / 2 + 0.7) * (1 - t); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) if (ok || v(k, i, s) > 0.36) b(x + s * (o - 0.55), H + k * 0.86, zb - 0.4 + (i + 0.5) * 4.47, 1.3, 0.9, 4.45, k > 5 ? 'dark' : 'kawara'); for (const q of [zb, zf]) if (ok || q === zb || k < 4) b(x, H + k * 0.86, q, Math.max(0.6, o * 2 - 1.8), 0.88, 0.3, m); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const q = zb + 3.2 + i * 4.9; for (let c = 0; c < 3; c++) for (let r = 0; r < 5; r++) if (ok || v(i, c + r * 3, s) < 0.45) b(x + s * (w / 2 + 0.02), 1.5 + r * 0.64, q - 0.5 + c * 0.5, 0.36, 0.6, 0.46, ok ? pick(['royal', 'gem', 'cloth', 'gold', 'blue', 'uv'], v(i, c, r)) : 'pane'); b(x + s * (w / 2 + 0.24), 0, q - 2.4, 0.5, H - 0.8, 0.6, 'stone', 1); }   // 色ガラスと控え壁
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) if (ok || v(i, s, 7) < 0.6) { const q = zf - 5 - i * 2.4; b(x + s * 3.5, 0.5, q, 3.9, 0.1, 0.6, 'wood', 1); b(x + s * 3.5, 0.6, q + 0.32, 3.9, 0.6, 0.1, 'wood'); for (const e of [-1.8, 1.8]) b(x + s * 3.5 + e, 0.16, q, 0.1, 0.4, 0.6, 'dark'); } else K.rubble(x + s * 3.5, zf - 5 - i * 2.4, 1.6, 0.8, 7, ['rot', 'wood', 'kawara']);
  b(x, 0.16, zb + 3, 8, 0.24, 4, 'stone', 1); b(x, 0.4, zb + 2.6, 2.6, 1, 1, 'marble', 1); if (ok) for (const s of [-1, 1]) { b(x + s * 2.4, 0.4, zb + 2.6, 0.12, 1.3, 0.12, 'gold'); b(x + s * 2.4, 1.7, zb + 2.6, 0.12, 0.22, 0.12, 'flame'); b(x + s * 0.8, 1.4, zb + 2.6, 0.08, 0.3, 0.08, 'flame'); } b(x, 2.4, zb + 0.3, 0.3, 2.8, 0.16, ok ? 'gold' : 'wood'); b(x, 4, zb + 0.3, 1.5, 0.3, 0.16, ok ? 'gold' : 'wood'); if (fine) b(x, 0.19, z + 1, 1.8, 0.02, 22, 'cloth');
  const tx = -29, tz = -11.4, n = ok ? 5 : 4; for (let k = 0; k < n; k++) { b(tx, k * 3, tz, 5, 3, 5, m, 1); b(tx, k * 3 + 2.8, tz, 5.3, 0.2, 5.3, 'stone'); for (const f of ['s', 'e']) K.window(K.face(tx, tz, 5, 5, f), 0, k * 3 + 0.8, 1, 1.5); }   // 鐘の塔
  if (ok) { for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b(tx + a * 2.1, 15, tz + c * 2.1, 0.6, 2.8, 0.6, 'stone'); b(tx, 15.6, tz, 1.4, 1.3, 1.4, 'gold'); b(tx, 15.3, tz, 1.8, 0.3, 1.8, 'gold'); for (let k = 0; k < 8; k++) b(tx, 17.8 + k * 0.7, tz, 5.2 - k * 0.62, 0.72, 5.2 - k * 0.62, 'kawara'); b(tx, 23.4, tz, 0.16, 1.8, 0.16, 'gold'); b(tx, 24.4, tz, 0.9, 0.16, 0.16, 'gold'); } else K.rubble(tx - 1, tz + 4.6, 2.6, 1.8, 26, ['soot', 'kawara', 'conc']);
  K.block({ x: 21, z: -25, w: 20, d: 10, n: 2, door: 's', m: ['soot', 'brick', 'brick'], cut: 1 }).block({ x: -20, z: 27, w: 20, d: 10, n: 2, door: 'n', m: ['soot', 'conc', 'plaster'], awn: full ? 'cloth' : 'tarp' });
  for (let k = 0; k < 9; k++) { const gx = 11 + (k % 3) * 3.4, gz = -13 + Math.floor(k / 3) * -0.01 - Math.floor(k / 3) * 2.2; b(gx, 0, gz, 0.9, 0.7 + v(k) * 0.4, 0.2, 'stone', 1); if (fine) b(gx, 0, gz + 0.4, 0.5, 0.24, 0.3, k % 2 ? 'gold' : 'cloth'); } K.nest(-19, -26, 1.8).nest(18, 24, 1.6).wreck(12, 17, 'z').laundry(21, 5, -19.4, 14);
}
export const PARTS1 = {
  bankhq(K) { bank(K, [-30, -31, 44, 30], true); const m = ['soot', 'conc', 'plaster']; K.block({ x: 34, z: -34, w: 36, d: 16, n: 4, door: 's', m, cut: 1, awn: 'royal' }).block({ x: -36, z: 36, w: 30, d: 12, n: 3, door: 'n', m: ['soot', 'brick', 'brick'], cut: -1 }).block({ x: 36, z: 36, w: 30, d: 12, n: 3, door: 'n', m, awn: 'gold' }); K.nest(20, -15, 2.2).nest(-16, 18, 2).wreck(16, 16, 'x').wreck(-44, -11, 'x').wreck(46, -14, 'z').rubble(26, -20, 4, 2, 24).laundry(-36, 8.4, 29.4, 20); },
  bankport(K) { bank(K, [-19, -22, 26, 22], false); K.block({ x: 21, z: -26, w: 20, d: 12, n: 3, door: 's', m: ['soot', 'conc', 'plaster'], cut: 1, awn: 'blue' }).block({ x: -20, z: 27, w: 22, d: 10, n: 2, door: 'n', m: ['soot', 'brick', 'brick'] }); K.nest(12, -13, 1.6).wreck(12, 22, 'z').wreck(-24, 13, 'x').laundry(-20, 5.2, 21.2, 14); },
  bankhill(K) { bank(K, [-19, -22, 26, 22], false); K.block({ x: 21, z: -26, w: 20, d: 12, n: 2, door: 's', m: ['soot', 'conc', 'ivory'], cut: -1, awn: 'cloth' }).block({ x: -20, z: 27, w: 22, d: 10, n: 2, door: 'n', m: ['soot', 'conc', 'plaster'] }); K.nest(13, -14, 1.6).wreck(12, 24, 'z').rubble(-26, 14, 2.4, 1.6, 16).laundry(-20, 5.2, 21.2, 14); },
  cityhall, church,
};
