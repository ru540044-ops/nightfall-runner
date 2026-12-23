// 跡地の形 その 2: 駅前ビル街・第二団地・中央卸売市場・学生寮・工員宿舎と、まとめ（純ロジック）。
import { RUINS, ruinOf } from './ruin-list.js';
import { createKit, pick } from './ruin-kit.js';
import { PARTS1, common } from './ruin-parts.js';
import { lawns } from './ruin-green.js';

function ekimae(K) {
  const { b, ok, full, v } = K, T = [[-27, -27, 24, 18, 5, 's', 'orange', 1], [27, -28, 26, 16, 4, 's', 'blue', 0], [-28, 35, 26, 12, 4, 'n', 'cloth', 0], [28, 36, 26, 12, 3, 'n', 'leaf', -1]];
  T.forEach(([x, z, w, d, n, door, awn, cut], i) => {
    K.block({ x, z, w, d, n, door, awn, cut, m: ['soot', 'conc', ['plaster', 'brick', 'conc', 'plaster'][i]] }); const F = K.face(x, z, w, d, door), H = n * 3.2, c = [['royal', 'gem'], ['orange', 'crystal'], ['blue', 'uv'], ['cloth', 'crystal']][i];
    F.put(-w / 2 + 1, 3.6, 0.9, 1.1, H - 4.4, 0.5, ok ? c[0] : 'soot'); F.put(-w / 2 + 1, 3.6, 0.55, 0.16, H - 4.4, 0.3, 'dark'); if (ok) for (let k = 0; k < Math.floor((H - 5) / 1.5); k++) F.put(-w / 2 + 1, 4.2 + k * 1.5, 1.18, 0.66, 0.8, 0.06, full || (k + i) % 3 ? 'win' : 'pane');   // たて看板
    if (i < 2) { const y = H + 0.8; for (const s of [-1, 1]) b(x + s * w * 0.3, H, z + d / 2 - 1.2, 0.3, 2.4, 0.3, 'dark', 1); if (ok || i) { b(x, y, z + d / 2 - 1, w * 0.72, 3.4, 0.24, ok ? 'dark' : 'tin'); if (ok) for (let k = 0; k < 6; k++) for (let r = 0; r < 2; r++) b(x - w * 0.3 + k * w * 0.12, y + 0.3 + r * 1.5, z + d / 2 - 0.84, w * 0.11, 1.3, 0.06, full ? pick([c[1], c[0], 'win', 'ivory'], v(k, r, i)) : r ? c[0] : 'pane'); } else K.rubble(x, z + d / 2 + 2, 6, 1.6, 22, ['tin', 'dark', 'pane']); }   // 屋上の大看板
  });
  for (const s of [-1, 1]) { b(s * 12, 0, -14.6, 0.14, 2.5, 0.14, 'dark', 1); b(s * 16, 0, -14.6, 0.14, 2.5, 0.14, 'dark', 1); b(s * 14, 2.5, -14.2, 5, 0.12, 1.8, ok ? 'blue' : 'tin'); if (ok) { b(s * 14, 0.5, -15, 4, 1.7, 0.05, 'glass'); K.bench(s * 14, -14.4); } b(s * 11, 0, -13, 0.08, 2.4, 0.08, 'dark'); b(s * 11, 2.1, -13, 0.7, 0.7, 0.05, 'orange'); }   // バス停
  K.nest(-13, 16, 2).nest(16, -17, 1.8).wreck(13, 13, 'x').wreck(-14, -11, 'x', 'orange').wreck(40, 12, 'z').rubble(-36, -14, 3, 1.6, 18).laundry(-28, 7.4, 28.2, 18, 3);
}

function oldblock(K) {
  const { b, ok, fine, v } = K, B = [[-27, -24, 1], [27, -24, 0], [-27, 37, -1], [27, 37, 0]];
  B.forEach(([x, z, cut], i) => {
    const w = 34, d = 8, n = 4; K.block({ x, z, w, d, n, door: 'n', cut, m: ['soot', 'conc', i % 2 ? 'ivory' : 'plaster'] });
    for (let k = 1; k < n - (cut && !fine ? 1 : 0); k++) for (let u = 0; u < 6; u++) {   // 南のベランダ
      const px = x - w / 2 + (u + 0.5) * (w / 6), y = k * 3.2, r = v(px, y, z); if (!ok && r < 0.18) continue; b(px, y - 0.1, z + d / 2 + 0.8, w / 6 - 0.2, 0.16, 1.5, 'conc', 1); b(px, y + 0.06, z + d / 2 + 1.5, w / 6 - 0.3, ok || r > 0.4 ? 0.95 : 0.4, 0.08, fine ? ['orange', 'tarp', 'gold', 'blue'][i] : ok ? 'conc' : 'soot');
      if (fine && r < 0.6) K.laundry(px, y + 2.2, z + d / 2 + 1.1, w / 6 - 1); else if (r > 0.8) b(px + 1.4, y + 0.06, z + d / 2 + 0.6, 0.8, 0.7, 0.5, 'tin');
    }
    b(x + w / 2 + 0.06, 9.6, z, 0.06, 2, 2.6, ok ? 'ivory' : 'sack'); for (let k = 0; k <= i % 3; k++) b(x + w / 2 + 0.1, 9.9, z - 0.7 + k * 0.7, 0.05, 1.4, 0.3, 'dark');
  });
  b(12, 0, 14.4, 0.3, 2.2, 0.3, 'dark', 1); b(16, 0, 14.4, 0.3, 2.2, 0.3, 'dark', 1); b(14, 2.2, 14.4, 4.4, 0.14, 0.14, ok ? 'orange' : 'rot'); for (const s of [-0.8, 0.8]) { b(14 + s, ok || s > 0 ? 0.5 : 0.1, 14.4, 0.6, 0.06, 0.3, 'wood'); if (ok || s > 0) for (const e of [-0.26, 0.26]) b(14 + s + e, 0.5, 14.4, 0.03, 1.7, 0.03, 'dark'); }   // ぶらんこ
  b(-14, 0, 14.4, 4, 0.24, 4, 'wood', 1); b(-14, 0.24, 14.4, 3.6, 0.03, 3.6, 'sack'); K.nest(-12, -14, 1.8).nest(14, -36, 2).nest(-30, -38, 2).wreck(13, -13, 'x').wreck(-40, 14, 'x', 'blue').rubble(30, 14, 3, 2, 16); if (fine) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) K.bed(s * (12 + k * 8), -40, 5, 3.4); else for (const s of [-1, 1]) K.rubble(s * 24, -40, 9, 4, 34, ['soil', 'conc', 'rot']);   // 裏の菜園
}

function ichiba(K) {
  const { b, ok, fine, full, v } = K;
  for (const s of [-1, 1]) {
    const x = s * 26, z = -27, w = 36, d = 34;   // 柱と大屋根の市場。横はふきさらし
    K.slab(x, 0, z, w, d, 0.1, 'conc'); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const px = x - 17 + i * 11.3, pz = z - 16 + k * 10.6; b(px, 0, pz, 0.6, 6.2, 0.6, ok ? 'conc' : 'soot', 1); b(px, 0, pz, 0.72, 1, 0.72, ok ? 'gold' : 'rot'); }
    for (let k = 0; k < 4; k++) b(x, 6, z - 16 + k * 10.6, w, 0.4, 0.3, 'dark'); for (let c = 0; c < 6; c++) for (let r = 0; r < 6; r++) if (ok || v(c * s, r, 3) > 0.34) { const e = 1 - Math.abs(c - 2.5) / 3; b(x - 15 + c * 6, 6.4 + e * 1.5, z - 14.2 + r * 5.67, 6.1, 0.14, 5.7, fine && (c === 2 || c === 3) && r % 2 ? 'win' : fine ? 'blue' : ok ? 'tin' : 'rot', 1); } else if (r % 2) K.rubble(x - 15 + c * 6, z - 14.2 + r * 5.67, 1.8, 1.4, 8, ['tin', 'rot', 'dark']);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {   // 売り台: くさった箱 → 魚・野菜・果物
      const px = x - 13 + c * 8.6, pz = z - 9 + r * 8.6, q = v(px, pz); if (Math.hypot(px - s * 16, pz + 14) < 5) continue; if (!ok && q < 0.35) { b(px, 0, pz, 2.6, 0.5, 1, 'rot', 1); K.rubble(px + 1, pz + 1, 1.4, 1, 6, ['rot', 'wood']); continue; }
      b(px, 0, pz, 3.8, 0.8, 1.5, ok ? 'wood' : 'rot', 1); for (let k = 0; k < 6; k++) { const col = !ok ? pick(['soil', 'rot', 'cloth'], v(px, pz, k)) : fine ? pick(['orange', 'leaf', 'cloth', 'gold', 'blue', 'white'], v(px, pz, k)) : 'sack'; if (ok || v(px, pz, k, 1) < 0.6) b(px - 1.25 + (k % 3) * 1.25, 0.8, pz + (k < 3 ? -0.36 : 0.36), 1.1, 0.16 + v(px, pz, k, 2) * 0.24, 0.6, col); }
      if (full) { b(px, 2.9, pz, 3.6, 0.6, 0.06, pick(['royal', 'cloth', 'blue', 'orange'], q)); b(px, 2.6, pz, 0.26, 0.26, 0.26, 'crystal'); b(px, 3.5, pz, 0.04, 2.6, 0.04, 'dark'); }
    }
    if (ok) for (let k = 0; k < 3; k++) { b(x, 5.4, z - 11 + k * 11, 0.05, 0.8, 0.05, 'dark'); b(x, 5.2, z - 11 + k * 11, 3, 0.12, 0.3, 'win'); }
  }
  K.block({ x: -28, z: 35, w: 28, d: 13, n: 2, fl: 3.8, door: 'n', m: ['soot', 'conc', 'conc'], cut: 1, awn: 'tarp' }).block({ x: 29, z: 37, w: 24, d: 10, n: 2, door: 'n', m: ['soot', 'brick', 'brick'] });
  for (const s of [-1, 1]) { b(s * 18, 0, 17, 2.4, 0.9, 7, 'dark', 1); b(s * 18, 0.9, 18, 2.4, ok ? 2.3 : 1.7, 5, ok ? (s > 0 ? 'white' : 'blue') : 'brick', 1); b(s * 18, 0.9, 14.5, 2.2, 1.5, 1.6, ok ? 'orange' : 'soot', 1); b(s * 18, 1.6, 13.66, 1.9, 0.6, 0.06, 'pane'); for (const e of [-1.1, 1.1]) for (const q of [14.8, 18.4, 19.8]) b(s * 18 + e, 0, q, 0.3, 0.9, 0.9, 'dark'); }   // 冷凍トラック
  K.nest(-26, -26, 2.2).nest(26, -36, 1.8).wreck(38, 13, 'x').wreck(-40, 14, 'z', 'orange');
}

function dorm(K) {
  const { b, ok, fine, full, v } = K, m = ['soot', 'conc', 'ivory']; K.block({ x: -20, z: -24, w: 26, d: 10, n: 3, door: 's', m, cut: -1 }).block({ x: 21, z: -24, w: 22, d: 10, n: 3, door: 's', m }).block({ x: -20, z: 28, w: 22, d: 9, n: 2, door: 'n', m: ['soot', 'brick', 'brick'], awn: 'blue' });
  for (const [x, w] of [[-20, 26], [21, 22]]) for (let k = 0; k < 3; k++) for (let u = 0; u < Math.floor(w / 3); u++) if (fine) b(x - w / 2 + 1.5 + u * 3, k * 3.2 + 0.2, -18.86, 2.7, 0.62, 0.05, pick(['orange', 'blue', 'gold', 'leaf', 'cloth', 'royal'], v(x + u, k)));   // 窓の下の色の板
  for (let u = 0; u < 9; u++) for (let r = 0; r < 4; r++) if (v(u, r, 5) < (ok ? 0.75 : 0.4)) b(32.06, 0.7 + r * 0.8, -28.2 + u * 0.95, 0.05, 0.3 + v(u, r) * 0.6, 0.35 + v(u, r, 1) * 0.7, pick(['orange', 'gem', 'royal', 'gold', 'cloth', 'blue'], v(u, r, 2)));   // 落書き。消さない
  const cx = 21, cz = 28; b(cx, 0.06, cz, 17, 0.04, 11, ok ? 'blue' : 'soot'); for (const s of [-1, 1]) { b(cx + s * 8.2, 0.1, cz, 0.1, 0.02, 10.6, 'white'); b(cx, 0.1, cz + s * 5.2, 16.4, 0.02, 0.1, 'white'); if (!ok && s < 0) { b(cx - 5, 0.1, cz + 1, 3, 0.2, 0.2, 'tin'); continue; } b(cx + s * 8.6, 0, cz, 0.2, 3.6, 0.2, 'dark', 1); b(cx + s * 7.9, 2.8, cz, 0.08, 1.2, 1.9, 'white'); b(cx + s * 7.5, 3, cz, 0.6, 0.06, 0.6, 'orange'); } b(cx, 0.1, cz, 0.1, 0.02, 10.4, 'white'); if (ok) b(cx + 2, 0.1, cz - 1, 0.26, 0.26, 0.26, 'orange');
  for (let k = 0; k < 7; k++) if (ok || k % 3) { const x = -10 - k * 0.7; b(x, 0.34, -14, 0.06, 0.5, 1.1, pick(['blue', 'cloth', 'dark', 'orange'], v(k))); for (const q of [-0.55, 0.55]) b(x, 0, -14 + q, 0.05, 0.66, 0.62, 'dark'); }   // 自転車
  if (full) for (let k = 0; k < 14; k++) b(-6 + k * 0.9, 5.2 + Math.sin(k) * 0.1, -13.4, 0.5, 0.44, 0.03, pick(['orange', 'blue', 'gold', 'cloth', 'leaf'], v(k, 8))); K.nest(12, -14, 1.8).nest(20, 26, 1.8).wreck(-13, 14, 'x').laundry(21, 8.2, -17.9, 16).laundry(-20, 8.2, -17.9, 18).rubble(9, -30, 2, 3, 16);
}

function workers(K) {
  const { b, ok, fine, full, v } = K, wall = fine ? 'wood' : ok ? 'wood' : 'rot';
  const row = (x, z, n, f) => { for (let k = 0; k < n; k++) {   // 長屋 1 軒 = 幅 5.4 m
    const px = x + (k - (n - 1) / 2) * 5.4, r = v(px, z), gone = !ok && r < 0.22, D = 6; if (gone) { for (const s of [-1, 1]) b(px + s * 2.6, 0, z, 0.2, 1 + r * 4, D, 'rot', 1); K.rubble(px, z, 2.2, 2.4, 20, ['rot', 'wood', 'tin']); continue; }
    b(px, 0, z, 5.2, 2.9, D - 0.2, 'dark', 1); for (const s of [-1, 1]) for (let u = 0; u < 4; u++) b(px - 2.02 + u * 1.35, 0, z + s * D / 2, 1.33, 2.9, 0.16, wall); for (let c = 0; c < 6; c++) if (ok || v(px, z, c) > 0.2) { const e = 1 - Math.abs(c - 2.5) / 3; b(px, 2.9 + e * 1.5, z - 3 + c * 1.2, 5.4, 0.16, 1.26, fine ? 'kawara' : 'tin', 1); if (c === 2 || c === 3) for (const s of [-1, 1]) if (k === 0 || k === n - 1) b(px + s * 2.5, 2.9, z - 3 + c * 1.2, 0.16, e * 1.5, 1.2, wall); }
    const F = K.face(px, z, 5.2, D, f > 0 ? 's' : 'n'); F.put(-1.2, 0.1, 0.12, 1.5, 2.1, 0.08, ok ? 'ivory' : 'dark'); if (ok) for (let q = 0; q < 3; q++) F.put(-1.2, 0.4 + q * 0.62, 0.18, 1.5, 0.05, 0.03, 'wood'); else F.put(-1.2, 0.8 + r, 0.18, 1.9, 0.22, 0.05, 'wood'); K.window(F, 1.2, 0.95, 1.5, 1.1); if (fine) { F.put(-1.2, 2.3, 0.6, 2, 0.08, 1, 'kawara'); F.put(1.9, 0, 0.7, 0.5, 0.5, 0.5, 'wood'); F.put(1.9, 0.5, 0.7, 0.4, 0.4, 0.4, 'leaf'); } if (full) { F.put(-0.2, 1.9, 0.5, 0.3, 0.42, 0.3, 'win'); }
  } };
  row(-20, -14, 4, 1); row(-20, -28, 4, 1); row(17, -14, 3, 1); row(-20, 15, 4, -1); row(-20, 29, 4, -1); row(21, 31, 4, -1); for (const z of [-20.6, 22]) K.laundry(-20, 2.5, z, 18, 1);
  for (let k = 0; k < 6; k++) { b(27, k * 2.6, -26, 2 - k * 0.14, 2.6, 2 - k * 0.14, ok ? 'brick' : 'soot', 1); if (k % 2) b(27, k * 2.6, -26, 2.2 - k * 0.14, 0.2, 2.2 - k * 0.14, 'conc'); } if (ok) b(27, 15.6, -26, 0.7, 0.3, 0.7, 'dark'); K.block({ x: 18, z: -29, w: 13, d: 10, n: 1, fl: 4, door: 's', m: ['soot', 'tile', 'tile'], awn: 'tarp' });   // 銭湯と煙突
  b(-7.5, 0, -10, 0.9, 0.7, 0.9, 'stone', 1); b(-7.5, 0.7, -10.3, 0.16, 0.9, 0.16, 'tin'); b(-7.5, 1.4, -10, 0.12, 0.1, 0.6, 'tin'); if (ok) b(-7.5, 0.62, -10, 0.7, 0.1, 0.7, 'water'); K.nest(9, -21, 1.8).nest(22, 22, 1.6).wreck(30, 14, 'x', 'brick').wreck(-8, 21, 'z').rubble(30, -14, 2, 3, 16);
}
const PARTS = { ...PARTS1, ekimae, oldblock, ichiba, dorm, workers }, memo = new Map();

/** その段階の、跡地の部品の表 */
export function ruinBoxes(id, stage) {
  const s = ruinOf(id); if (!s) return []; const key = id + stage; if (memo.has(key)) return memo.get(key); const hw = ((s.i1 - s.i0 + 1) * 24) / 2, hd = ((s.j1 - s.j0 + 1) * 26) / 2, K = createKit(stage, 1 + RUINS.indexOf(s) * 7, hw, hd);
  common(K, hw, hd, s.posts); lawns(K, id); PARTS[id](K); if (memo.size > 3) memo.clear(); memo.set(key, K.out); return K.out;
}
