// スーパー「SUPER」の形（純データ）。店の中心を原点、地面を y=0、広場側（入口）を +z とする。
//  - storeSpec: 入口・窓口・棚の位置（買い物の窓口と店員の場所は、前の版と同じ）
//  - storePlan: 描く箱 [x, 中心の高さ, z, 幅, 高さ, 奥行, 材質]・当たり判定 solids
export const STORE_H = 4.2, WALL = 0.4, DOOR_W = 3.4, WIN_W = 3.8;

export function storeSpec({ w, d }) {
  const zf = d / 2, zb = -d / 2, xl = -w / 2, xr = w / 2, doorX = -w / 4, winX = w / 4, rows = [], segs = [];
  for (let z = zf - 4.6; z - 0.9 > zb + 1.2; z -= 3.0) rows.push(z);
  for (const [a, b] of [[xl + 1.2, doorX - 1.4], [doorX + 1.4, xr - 1.2]]) if (b - a >= 1.5) segs.push([a, b]);
  const last = rows.length ? rows[rows.length - 1] - 0.4 : zf - 4, cold = Math.min(0.8, Math.max(0.45, last - (zb + WALL) - 1.15));   // 冷蔵ケースの奥行（棚との間を 1.15 m 以上あける）
  const island = [doorX + DOOR_W / 2 + 0.5, winX - WIN_W / 2 - 0.5];
  return { w, d, zf, zb, xl, xr, doorX, winX, rows, segs, cold, coldX: [xl + 0.6, xr - 0.6], island: island[1] - island[0] > 1.4 ? island : null, crates: [[doorX - 2.8, zf + 0.9, 0.8], [doorX - 3.8, zf + 0.8, 0.7]], vend: [winX + 3.2, zf + 0.75] };
}
/** 棚 1 本の段の高さ（板の上面） */
export const LEVELS = [0.17, 0.53, 0.89, 1.25], COLD_LEVELS = [0.5, 0.86, 1.22, 1.58];

export function storePlan(S) {
  const s = storeSpec(S), boxes = [], solids = [], { zf, zb, xl, xr, doorX, winX, w, d } = s, H = STORE_H, T = WALL;
  const b = (x0, x1, y0, y1, z0, z1, mat, solid = false) => { if (x1 - x0 < 0.01 || y1 - y0 < 0.005 || z1 - z0 < 0.005) return; const o = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat]; if (mat) boxes.push(o); if (solid) solids.push(o); };
  // 壁（後ろ・左右）と、足元の黒い帯・色の帯
  b(xl, xr, 0, H, zb, zb + T, 'stucco', true); b(xl, xl + T, 0, H, zb + T, zf, 'stucco', true); b(xr - T, xr, 0, H, zb + T, zf, 'stucco', true);
  for (const [y0, y1, m] of [[0, 0.45, 'concreteD'], [3.2, 3.55, 'red'], [3.55, 3.68, 'white']]) { b(xl - 0.02, xl, y0, y1, zb, zf, m); b(xr, xr + 0.02, y0, y1, zb, zf, m); b(xl, xr, y0, y1, zb - 0.02, zb, m); }
  // 前: 柱とガラス。入口と窓口はあける
  for (const [x0, x1] of [[xl, doorX - DOOR_W / 2], [doorX + DOOR_W / 2, winX - WIN_W / 2], [winX + WIN_W / 2, xr]]) {
    b(x0, x1, 0, H, zf - T, zf, null, true); const g0 = x0 + 0.32, g1 = x1 - 0.32;
    if (g1 - g0 < 0.8) { b(x0, x1, 0, 3, zf - T, zf, 'stucco'); continue; }
    b(x0, g0, 0, 3, zf - T, zf, 'stucco'); b(g1, x1, 0, 3, zf - T, zf, 'stucco'); b(g0, g1, 0, 0.45, zf - T, zf, 'concreteD'); b(g0, g1, 0.45, 0.52, zf - T - 0.03, zf + 0.03, 'grey');
    b(g0, g1, 0.52, 3, zf - 0.22, zf - 0.19, 'glass'); const n = Math.max(1, Math.round((g1 - g0) / 1.6)); for (let i = 0; i <= n; i++) { const x = g0 + ((g1 - g0) * i) / n; b(x - 0.03, x + 0.03, 0.52, 3, zf - 0.26, zf - 0.14, 'iron'); }
    b(g0, g1, 2.2, 2.25, zf - 0.25, zf - 0.15, 'iron');
  }
  b(xl, xr, 3, H, zf - T, zf, 'stucco'); for (const x of [doorX, winX]) { const W = x === doorX ? DOOR_W : WIN_W; solids.push([x, 3.6, zf - T / 2, W, 1.2, T, 'solid']); b(x - W / 2 - 0.05, x - W / 2, 0, 3, zf - T - 0.02, zf + 0.03, 'iron'); b(x + W / 2, x + W / 2 + 0.05, 0, 3, zf - T - 0.02, zf + 0.03, 'iron'); }
  b(xl - 0.02, xr + 0.02, 3.2, 3.55, zf, zf + 0.03, 'red'); b(xl - 0.02, xr + 0.02, 3.55, 3.68, zf, zf + 0.03, 'white'); b(xl, xr, 3.7, 3.74, zf, zf + 0.05, 'ledW');
  // 入口: 開いたままの自動ドア（ガラスの後ろに重なる）とマット。窓口: 台
  for (const e of [-1, 1]) { const x = doorX + e * (DOOR_W / 2 + 0.75); b(x - 0.7, x + 0.7, 0.05, 2.3, zf - 0.36, zf - 0.33, 'glass'); }
  b(doorX - 1.5, doorX + 1.5, 0.03, 0.045, zf - 0.35, zf + 0.9, 'rubber');
  b(winX - WIN_W / 2, winX + WIN_W / 2, 0, 1, zf - T, zf, 'oakv', true); b(winX - WIN_W / 2 - 0.1, winX + WIN_W / 2 + 0.1, 1, 1.06, zf - T - 0.12, zf + 0.7, 'white');
  // ひさし（下に灯り）・屋根・室外機
  for (const [x, W] of [[doorX, DOOR_W + 1.2], [winX, WIN_W + 1.4]]) { b(x - W / 2, x + W / 2, 3.02, 3.14, zf, zf + 1.8, 'iron'); b(x - W / 2 + 0.2, x + W / 2 - 0.2, 2.99, 3.02, zf + 0.8, zf + 0.95, 'ledW'); }
  b(xl - T, xr + T, H, H + 0.3, zb - T, zf + T, 'roof', true); for (const [x0, x1, z0, z1] of [[xl - T, xr + T, zf + T - 0.16, zf + T], [xl - T, xr + T, zb - T, zb - T + 0.16], [xl - T, xl - T + 0.16, zb - T, zf + T], [xr + T - 0.16, xr + T, zb - T, zf + T]]) b(x0, x1, H + 0.3, H + 0.56, z0, z1, 'white');
  for (const x of [xl + 2.4, xl + 4.2]) { b(x - 0.65, x + 0.65, H + 0.36, H + 1.36, zb + 1.2, zb + 1.9, 'grey'); b(x - 0.45, x + 0.45, H + 0.46, H + 1.26, zb + 1.9, zb + 1.93, 'iron'); }
  // 床・天井・灯り
  b(xl + T, xr - T, 0, 0.03, zb + T, zf - T, 'marble'); b(xl + T, xr - T, H - 0.3, H - 0.24, zb + T, zf - T, 'ceil');
  for (let z = zf - 1.8; z > zb + 1; z -= 2.6) for (let x = xl + 1.6; x < xr - 1; x += 2.7) { b(x - 0.72, x + 0.72, H - 0.36, H - 0.3, z - 0.18, z + 0.18, 'steel'); b(x - 0.68, x + 0.68, H - 0.375, H - 0.36, z - 0.14, z + 0.14, 'ledW'); }
  // 棚
  for (const z of s.rows) for (const [x0, x1] of s.segs) {
    solids.push([(x0 + x1) / 2, 0.75, z, x1 - x0, 1.5, 0.8, 'solid']); b(x0, x1, 0, 0.14, z - 0.4, z + 0.4, 'dark'); b(x0, x1, 0.14, 1.62, z - 0.025, z + 0.025, 'white');
    for (const x of [x0, x1 - 0.04]) b(x, x + 0.04, 0.14, 1.62, z - 0.4, z + 0.4, 'grey');
    for (const y of LEVELS) for (const e of [-1, 1]) { b(x0 + 0.04, x1 - 0.04, y - 0.025, y, z + (e < 0 ? -0.39 : 0.02), z + (e < 0 ? -0.02 : 0.39), 'steel'); b(x0 + 0.04, x1 - 0.04, y - 0.045, y, z + e * 0.395 - 0.008, z + e * 0.395 + 0.008, 'yellow'); }
  }
  // 冷蔵ケース（奥の壁）
  const [c0, c1] = s.coldX, cz = zb + T, D = s.cold; solids.push([(c0 + c1) / 2, 1.1, cz + D / 2, c1 - c0, 2.2, D, 'solid']);
  b(c0, c1, 0, 0.42, cz, cz + D, 'white'); b(c0, c1, 0.42, 2.1, cz, cz + 0.05, 'white'); b(c0, c1, 2.0, 2.22, cz, cz + D * 0.85, 'white'); b(c0 + 0.05, c1 - 0.05, 1.975, 2.0, cz + D * 0.6, cz + D * 0.72, 'ledW'); b(c0, c1, 0.36, 0.42, cz + D, cz + D + 0.012, 'red');
  for (const y of COLD_LEVELS) { b(c0, c1, y - 0.02, y, cz + 0.05, cz + D * (y < 0.6 ? 0.96 : 0.72), 'steel'); b(c0, c1, y - 0.05, y, cz + D * (y < 0.6 ? 0.96 : 0.72), cz + D * (y < 0.6 ? 0.96 : 0.72) + 0.012, 'white'); }
  const nc = Math.max(2, Math.round((c1 - c0) / 2.4)); for (let i = 0; i <= nc; i++) { const x = c0 + ((c1 - c0) * i) / nc; b(x - 0.03, x + 0.03, 0.42, 2.1, cz, cz + D * 0.8, 'white'); }
  // 青果の台（左の壁ぎわと、入口の右の島）
  const tab = (x0, x1, z0, z1) => { solids.push([(x0 + x1) / 2, 0.45, (z0 + z1) / 2, x1 - x0, 0.9, z1 - z0, 'solid']); b(x0, x1, 0, 0.1, z0 + 0.06, z1 - 0.06, 'dark'); b(x0 + 0.03, x1 - 0.03, 0.1, 0.62, z0 + 0.05, z1 - 0.05, 'plank'); b(x0, x1, 0.62, 0.68, z0, z1, 'plank'); for (const z of [z0, z1 - 0.03]) b(x0, x1, 0.68, 0.8, z, z + 0.03, 'plank'); for (const x of [x0, x1 - 0.03]) b(x, x + 0.03, 0.68, 0.8, z0, z1, 'plank'); };
  s.tables = [[xl + T, xl + T + 0.75, zf - 3.4, zf - 1.0]]; if (s.island) s.tables.push([s.island[0], s.island[1], zf - 2.7, zf - 1.75]); for (const t of s.tables) tab(...t);
  // レジ（窓口の台の上）・買い物かご・店先の木箱・自動販売機
  const rx = winX + 1.25; b(rx - 0.22, rx + 0.22, 1.06, 1.16, zf - 0.42, zf - 0.02, 'black'); b(rx - 0.03, rx + 0.03, 1.16, 1.3, zf - 0.24, zf - 0.18, 'iron'); b(rx - 0.18, rx + 0.18, 1.28, 1.54, zf - 0.24, zf - 0.2, 'black'); b(rx - 0.16, rx + 0.16, 1.3, 1.52, zf - 0.252, zf - 0.24, 'term');
  for (let i = 0; i < 7; i++) b(doorX - 2.35, doorX - 1.9, 0.05 + i * 0.07, 0.1 + i * 0.07, zf - 0.85, zf - 0.52, i % 2 ? 'red' : 'softT');
  for (const [x, z, q] of s.crates) { solids.push([x, q / 2, z, q, q, q, 'solid']); const h = q / 2; for (const e of [-1, 1]) { b(x + e * (h - 0.015) - 0.015, x + e * (h - 0.015) + 0.015, 0, q, z - h, z + h, 'plank'); b(x - h, x + h, 0, q, z + e * (h - 0.015) - 0.015, z + e * (h - 0.015) + 0.015, 'plank'); } b(x - h + 0.03, x + h - 0.03, q - 0.16, q - 0.13, z - h + 0.03, z + h - 0.03, 'plank'); }
  const [vx, vz] = s.vend; b(vx - 0.5, vx + 0.5, 0.04, 1.88, vz - 0.38, vz + 0.36, 'red', true); b(vx - 0.46, vx + 0.46, 0, 0.04, vz - 0.34, vz + 0.32, 'dark');
  // 看板の枠と柱（板は store-goods.js の絵）
  const sw = Math.min(w - 3, 12), sh = sw * 0.219; s.sign = { w: sw, h: sh, y: H + 0.95 + sh / 2, z: zf - 0.1 }; b(-sw / 2 - 0.1, sw / 2 + 0.1, H + 0.85, H + 0.95, zf - 0.24, zf + 0.02, 'iron'); b(-sw / 2 - 0.1, sw / 2 + 0.1, H + 0.95 + sh, H + 1.05 + sh, zf - 0.24, zf + 0.02, 'iron'); for (const e of [-1, 1]) { b(e * (sw / 2 + 0.05) - 0.05, e * (sw / 2 + 0.05) + 0.05, H + 0.85, H + 1.05 + sh, zf - 0.24, zf + 0.02, 'iron'); b(e * sw * 0.36 - 0.07, e * sw * 0.36 + 0.07, H + 0.3, H + 0.9, zf - 0.2, zf - 0.06, 'iron'); }
  return { spec: s, boxes, solids };
}
