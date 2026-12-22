// 家の外まわり（純ロジック）: 空中の台・手すり・庭（芝生・プール・テラス・木）・塀・屋上・ガレージ。
// 台の縁から 2.2 m の所は犬が見回るので、縁から 1.5〜3 m には大きな物を置かない。
import { WALL_T, BAY_W, GH, garageW, colsOf, rowsOf } from './home-tiers.js';
import { frame } from './lux-frame.js';
import { sofa, THEMES } from './lux-parts.js';

// 空中の台の範囲（家・庭・ガレージぜんぶ）。西側に庭（yard m）
export function deckRect(t) { const m = (t.pad || 0) + 3; return { x0: -t.w / 2 - m - (t.yard || 0), x1: t.w / 2 + garageW(t) + m, z0: -t.d / 2 - m, z1: t.d / 2 + m }; }
export function deck(B, t) {
  const b = B.box, r = deckRect(t), W = r.x1 - r.x0, D = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, H = 2.6, th = 0.35, hide = (x, y, z, w, h, d) => b(x, y, z, w, h, d, 'solid', true);
  hide(cx, -1.5, cz, W, 3, D);
  // 台の見た目（街から見上げる所）: 薄い白いふち + 引っ込んだ胴体 + 段々に細くなる底 + 光の線 + 四隅の浮揚エンジン
  b(cx, -0.29, cz, W, 0.54, D, 'stucco'); b(cx, -0.62, cz, W - 0.7, 0.1, D - 0.7, 'strip'); b(cx, -1.6, cz, W - 1.8, 1.9, D - 1.8, 'dark'); b(cx, -2.62, cz, W - 1.7, 0.12, D - 1.7, 'brass');
  b(cx, -3.2, cz, W - 6, 1.1, D - 6, 'stone'); b(cx, -3.82, cz, W - 6.8, 0.12, D - 6.8, 'strip'); b(cx, -4.4, cz, W - 10, 1.1, D - 9, 'dark');
  for (const s of [-1, 1]) for (const e of [-1, 1]) { const x = cx + s * (W / 2 - 4.4), z = cz + e * (D / 2 - 4.4); b(x, -3.3, z, 2.6, 1.3, 2.6, 'steel'); b(x, -4.0, z, 2.0, 0.14, 2.0, 'screen'); b(x, -4.12, z, 1.2, 0.12, 1.2, 'ledW'); }
  hide(cx, H / 2, r.z0 + th / 2, W, H, th); hide(cx, H / 2, r.z1 - th / 2, W, H, th); hide(r.x0 + th / 2, H / 2, cz, th, H, D); hide(r.x1 - th / 2, H / 2, cz, th, H, D);
  b(cx, -0.012, cz, W - 0.1, 0.02, D - 0.1, 'paver');
  // ガラスの手すり（低いふち + ガラス + 金属の手すり）
  for (const [x, z, w, d] of [[cx, r.z0 + th / 2, W, 0], [cx, r.z1 - th / 2, W, 0], [r.x0 + th / 2, cz, 0, D], [r.x1 - th / 2, cz, 0, D]]) {
    const L = w || D, X = (l, o) => (w ? l : o), K = (l, o) => (w ? o : l); b(x, 0.12, z, X(L, 0.35), 0.24, K(L, 0.35), 'stucco'); b(x, 0.7, z, X(L - 0.4, 0.02), 0.9, K(L - 0.4, 0.02), 'glass'); b(x, 1.17, z, X(L, 0.07), 0.05, K(L, 0.07), 'steel'); b(x, 0.25, z, X(L - 0.4, 0.05), 0.015, K(L - 0.4, 0.05), 'strip');
    const n = Math.round(L / 2.4); for (let i = 0; i <= n; i++) { const o = -L / 2 + 0.1 + (i * (L - 0.2)) / n; b(w ? x + o : x, 0.7, w ? z : z + o, 0.05, 0.94, 0.05, 'steel'); }
  }
  for (const [x, z] of [[r.x0 + 0.6, r.z0 + 0.6], [r.x1 - 0.6, r.z0 + 0.6], [r.x0 + 0.6, r.z1 - 0.6], [r.x1 - 0.6, r.z1 - 0.6]]) { b(x, 1.8, z, 0.14, 3.6, 0.14, 'iron', true); b(x, 3.7, z, 0.42, 0.24, 0.42, 'lampW'); }
}
/** 木（葉のかたまりを重ねた軽いモデル）と、1 m ずつの生け垣 */
export function tree(F, x, z, s = 1) { F.put('tree', x, 0, z, x * 7 + z, s).wallOf(x, 0, z, 0.3, 2.2, 0.3); }
export function hedge(F, x, z, n, a = 0) { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.92; F.put('hedge', a ? x : x + o, 0, a ? z + o : z, a + (i % 2) * Math.PI); } }
/** 庭。家の西側 */
export function garden(B, t) {
  if (!t.yard) return; const r = deckRect(t), x0 = r.x0 + (t.id === 'secure' ? 5.2 : 3.4), x1 = -t.w / 2 - 1.4, w = x1 - x0, F = frame(B, (x0 + x1) / 2, 0, 0, 0, 900), D = t.d;
  F.box(0, 0, 0, w, 0.05, D + 1, 'grass'); for (const s of [-1, 1]) F.box(0, 0, s * (D / 2 + 0.5), w, 0.07, 0.1, 'steel').box((s * w) / 2, 0, 0, 0.1, 0.07, D + 1, 'steel');
  // プール（地面から 45 cm 上がった縁つき）とデッキ
  const pw = Math.min(4.2, w * 0.5), pd = D * 0.55, px = -w / 2 + pw / 2 + 0.7, pz = -D * 0.16, h = 0.42;
  F.box(px, 0.02, pz, pw + 1.5, 0.08, pd + 1.5, 'deckw').box(px, 0.05, pz, pw, 0.06, pd, 'mosaic').box(px, h - 0.1, pz, pw, 0.03, pd, 'water'); for (const s of [-1, 1]) F.box(px + s * (pw / 2 + 0.17), 0.05, pz, 0.34, h, pd + 0.68, 'marbleG').box(px, 0.05, pz + s * (pd / 2 + 0.17), pw, h, 0.34, 'marbleG').box(px + s * (pw / 2 - 0.01), 0.05, pz, 0.03, h - 0.04, pd, 'mosaic').box(px + s * (pw / 2 - 0.03), 0.2, pz, 0.02, 0.05, pd - 0.6, 'ledW');
  const lx = px + pw / 2 + 1.5; for (const z of [pz - 2, pz + 0.2]) F.box(lx + 0.5, 0.05, z, 1.9, 0.24, 0.66, 'plank').box(lx + 0.6, 0.27, z, 1.7, 0.12, 0.62, 'softW').box(lx + 1.25, 0.36, z, 0.36, 0.13, 0.5, 'softN').wallOf(lx + 0.5, 0, z, 1.9, 0.4, 0.66);
  F.put('side', lx + 0.4, 0.05, pz - 0.9);
  // 火を囲む席
  const tz = D * 0.32; F.box(w * 0.1, 0.02, tz, w * 0.72, 0.07, D * 0.3, 'paver').put('firepit', w * 0.1, 0.09, tz, 0, 0.9).box(w * 0.1, 0.24, tz, 0.5, 0.16, 0.5, 'lampW').wallOf(w * 0.1, 0, tz, 1.1, 0.45, 1.1); sofa(F.at(w * 0.1, 0.09, tz - 2.3), 2.6, { ...THEMES[1], sofa: 'softG' }); F.put('lounger', w * 0.1 - 1.9, 0.09, tz + 0.5, 1.4).put('lounger', w * 0.1 + 1.9, 0.09, tz + 0.5, -1.4);
  tree(F, w / 2 - 0.9, -D / 2 + 0.9, 1.15); tree(F, -w / 2 + 0.9, D / 2 - 0.7, 1.0); tree(F, w / 2 - 0.8, D * 0.08, 0.85); for (const z of [-0.3, 0, 0.3]) F.put('fern', w / 2 - 0.9, 0.05, z * D + 0.7, z * 9, 0.7).put('planter', -w / 2 + 0.5, 0.05, z * D * 0.2 + D * 0.12, Math.PI / 2, 0.9).put('fern', -w / 2 + 0.5, 0.5, z * D * 0.2 + D * 0.12, 1, 0.35);
  for (let i = 0; i < 5; i++) F.box(w / 2 + 0.5, 0.0, -D * 0.4 + i * D * 0.2, 0.1, 0.4, 0.1, 'iron').box(w / 2 + 0.5, 0.4, -D * 0.4 + i * D * 0.2, 0.12, 0.07, 0.12, 'strip');
}
export function garage(B, t) {
  const b = B.box, { w, d, gd } = t, gw = garageW(t), zf = d / 2, cols = colsOf(t), rows = rowsOf(t), gz0 = zf - gd, gh = GH, cx = w / 2 + gw / 2, cz = zf - gd / 2, F = frame(B, cx, 0, gz0 + WALL_T / 2, 0, 901);
  b(cx, 0.015, cz, gw, 0.03, gd, 'epoxy'); b(cx, gh / 2, gz0, gw, gh, WALL_T, 'concrete', true); b(w / 2 + gw, gh / 2, cz, WALL_T, gh, gd, 'concrete', true);
  b(cx, gh + 0.15, cz, gw + 0.6, 0.3, gd + 0.6, 'roof'); b(cx, gh - 0.01, cz, gw - 0.3, 0.02, gd - 0.2, 'ceil'); b(cx, gh - 0.35, zf, gw, 0.5, 0.25, 'dark'); b(cx, gh - 0.62, zf + 0.02, gw - 0.6, 0.03, 0.12, 'strip');
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const x = w / 2 + WALL_T + (c + 0.5) * BAY_W, z = cz + (r - (rows - 1) / 2) * 7 - 0.2; for (const s of [-1, 1]) b(x + s * 2.3, 0.034, z, 0.1, 0.008, 5.5, 'white'); b(x, 0.034, z - 2.75, 4.7, 0.008, 0.1, 'white'); b(x, gh - 0.1, z, 0.16, 0.05, 4.2, 'ledW'); }
  b(w / 2 + 0.9, 0.6, gz0 + 0.45, 0.9, 1.2, 0.6, 'metal', true); b(w / 2 + 0.9, 1.0, gz0 + 0.78, 0.72, 0.5, 0.05, 'term');   // 端末（home-plan の terminal と同じ位置）
  // 奥の壁ぎわの棚と工具（1 台ぶんの小さいガレージは少なめ）
  const small = gw < 8, tx = small ? 0.75 : gw * 0.2, rx = small ? -0.45 : -gw * 0.12; F.put('tools', tx, 0, 0.3).put('rack', rx, 0, 0.3).put('carton', rx, 1.1, 0.3, 0.2).put('crate', small ? 1.95 : gw * 0.38, 0, 0.45, 1.57);
  if (!small) F.put('tools', tx + 0.95, 0, 0.3).put('rack', rx + 1.15, 0, 0.3).put('carton', rx + 1.1, 0.62, 0.3); const pw = small ? 1.5 : 2.4, px = tx + (small ? 0.3 : 0.45), pn = small ? 5 : 9;
  F.box(px, 1.3, 0.03, pw, 1.1, 0.03, 'wood'); for (let i = 0; i < pn; i++) F.box(px - pw / 2 + 0.2 + i * 0.25, 1.55 + (i % 3) * 0.12, 0.06, 0.05, 0.5 - (i % 2) * 0.15, 0.03, i % 2 ? 'chrome' : 'red');
  b(w / 2 + gw + 1.2, 6, zf + 0.5, 0.3, 12, 0.3, 'metal'); b(w / 2 + gw + 1.2, 12.2, zf + 0.5, 0.9, 0.5, 0.9, 'term');   // 目印の柱
}
/** 家ごとの外の飾り（玄関のひさし・屋上・塀・土の屋根） */
export function dress(B, t) {
  const b = B.box, { id, w, d, fh, floors } = t, total = floors * fh, zf = d / 2, zb = -d / 2, gw = garageW(t), F = frame(B, 0, 0, zf, 0, 902);
  if (id !== 'shelter') { F.box(0, 2.95, 1.1, 6.4, 0.18, 2.3, id === 'tower' ? 'dark' : 'stucco').box(0, 2.94, 1.1, 5.9, 0.012, 1.9, 'plank').box(0, 0, 1.3, 4.2, 0.02, 2.2, 'marbleG'); for (const x of [-2.2, 0, 2.2]) F.box(x, 2.92, 1.1, 0.16, 0.03, 0.16, 'lampW'); for (const s of [-1, 1]) F.box(s * 2.9, 0, 1.0, 0.75, 0.6, 0.75, 'stucco').put('hedge', s * 2.9, 0.5, 1.0, 0, 0.95); }
  if (id === 'tower') {
    for (let x = -w / 2; x <= w / 2 + 0.01; x += 2.75) for (const z of [zb - 0.42, zf + 0.42]) if (Math.abs(x) > 3.5 || z < 0) b(x, total / 2 + (z > 0 ? 1.6 : 0), z, 0.09, total - (z > 0 ? 3.2 : 0), 0.3, 'brass');
    for (let z = -d / 2 + 2; z <= d / 2 - 1; z += 2.4) if (Math.abs(z) > 1.3) b(-w / 2 - 0.42, total / 2, z, 0.3, total, 0.09, 'brass');
    b(0, total + 0.5, 0, 12, 0.4, 12, 'concrete', true); b(0, total + 0.72, 0, 8, 0.05, 8, 'strip'); b(0, total + 4, zb + 1, 0.3, 7, 0.3, 'metal'); b(0, total + 7.6, zb + 1, 0.9, 0.5, 0.9, 'term');
  }
  if (id === 'secure') {
    const x0 = -w / 2 - 3.5 - (t.yard || 0), x1 = w / 2 + gw + 3.5, z0 = zb - 3.5, z1 = zf + 4.5, H = 3.4, th = 0.5, wall = (x, z, a, c) => { b(x, H / 2, z, a, H, c, 'stucco', true); b(x, H + 0.05, z, a + 0.12, 0.1, c + 0.12, 'dark'); b(x, 0.35, z, a + 0.06, 0.7, c + 0.06, 'concreteD'); };
    wall((x0 + x1) / 2, z0, x1 - x0, th); wall(x0, (z0 + z1) / 2, th, z1 - z0); wall(x1, (z0 + z1) / 2, th, z1 - z0); const g0 = w / 2 + 1, g1 = w / 2 + gw - 1;   // 門のすきま（玄関の前 6 m と、ガレージの前）
    wall((x0 - 3) / 2, z1, -3 - x0, th); wall((3 + g0) / 2, z1, g0 - 3, th); wall((g1 + x1) / 2, z1, x1 - g1, th);
    for (const x of [-3.4, 3.4]) { b(x, 2, z1, 0.8, 4, 0.8, 'dark', true); b(x, 4.15, z1, 1.0, 0.3, 1.0, 'lampW'); }
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { b(x, 3, z, 1.4, 6, 1.4, 'dark', true); b(x, 6.2, z, 1.8, 0.5, 1.8, 'ledR'); b(x, 5.2, z, 1.44, 0.5, 1.44, 'screen'); }   // 見張りの塔
    b(0, 12.4, 0, 3, 0.4, 3, 'dark'); for (let i = 0; i < 6; i++) { b(-w / 2 + 4 + i * 5, 2 * fh + 0.45, zb + 4, 4, 0.08, 2.2, 'screen'); b(-w / 2 + 4 + i * 5, 2 * fh + 0.38, zb + 4, 4.1, 0.08, 2.3, 'steel'); }   // 屋上の太陽光パネル
    for (const x of [-15.2, -9.2, 9.2, 15.2]) for (let i = 0; i < 6; i++) b(x - 0.6 + i * 0.24, fh / 2 + 0.05, zf + 0.23, 0.14, fh - 0.4, 0.05, 'deckw');   // 木の格子
    for (const s of [-1, 1]) hedge(frame(B, s * (w / 4 + 2.6), 0, zf + 1.0, 0, 904), 0, 0, 14);
  }
  if (id === 'shelter') {
    b(0, total + 1.6, 0, w + 4, 3.2, d + 4, 'earth'); b(0, total + 3.3, 0, w - 2, 0.8, d - 2, 'grass'); for (const [x, z] of [[-14, -5], [9, 4], [16, -7], [-6, 6]]) tree(frame(B, x, total + 3.6, z, 0, 903), 0, 0, 1.3);
    F.box(0, 0, 0.46, 5.4, 4.6, 0.14, 'concreteD').box(0, 0, 0.545, 2.6, 2.6, 0.02, 'black').box(0, 4.6, 0.6, 5.8, 0.3, 0.5, 'iron'); for (const s of [-1, 1]) { F.box(s * 2.35, 0, 0.75, 1.9, 3.1, 0.3, 'steel').box(s * 2.35, 0.5, 0.92, 1.5, 0.12, 0.05, 'iron').box(s * 2.35, 1.5, 0.92, 1.5, 0.12, 0.05, 'iron').box(s * 2.35, 2.5, 0.92, 1.5, 0.12, 0.05, 'iron').box(s * 1.5, 1.2, 0.95, 0.09, 0.8, 0.07, 'yellow').box(s * 3.0, 3.6, 0.6, 0.3, 0.3, 0.2, 'ledR'); for (let i = 0; i < 6; i++) F.box(s * (0.25 + i * 0.42), 3.2, 0.545, 0.2, 0.22, 0.012, 'yellow'); }
    for (const x of [-12, 12]) { b(x, total + 5, 0, 0.5, 3.2, 0.5, 'metal'); b(x, total + 6.8, 0, 1.2, 0.3, 1.2, 'metal'); }   // 換気口
  }
}
