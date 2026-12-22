// 家具の組み立て・その 2: 台所・水まわり・設備・遊び（純ロジック）。F は lux-frame の枠（原点 = 背面の中央の床、正面 = +z）。
/** 壁づけの台所。len = 長さ。左から 冷蔵庫・収納・流し・こんろ */
export function kitchen(F, len, front, h = 2.35) {
  const x0 = -len / 2, L = len - 1.0, cx = x0 + 1.0 + L / 2, n = Math.max(3, Math.round(L / 0.6)), p = L / n;
  F.box(x0 + 0.48, 0, 0.36, 0.92, 2.05, 0.7, 'steel').box(x0 + 0.48, 0.02, 0.713, 0.01, 2.0, 0.006, 'black').box(x0 + 0.42, 0.8, 0.735, 0.02, 0.75, 0.03, 'chrome').box(x0 + 0.54, 0.8, 0.735, 0.02, 0.75, 0.03, 'chrome').box(x0 + 0.48, 2.05, 0.3, 0.92, h - 2.05, 0.58, front);
  F.box(cx, 0, 0.28, L, 0.1, 0.5, 'black').box(cx, 0.1, 0.3, L, 0.76, 0.58, front).box(cx, 0.86, 0.31, L + 0.02, 0.04, 0.64, 'marble').box(cx, 0.9, 0.012, L, 0.6, 0.02, 'tile');
  F.box(cx, 1.5, 0.18, L, h - 1.5, 0.35, front).box(cx, 1.485, 0.3, L - 0.1, 0.012, 0.03, 'strip');
  for (let i = 0; i <= n; i++) F.box(cx - L / 2 + i * p, 0.12, 0.592, 0.006, 0.72, 0.006, 'black').box(cx - L / 2 + i * p, 1.52, 0.357, 0.006, h - 1.55, 0.006, 'black');
  for (let i = 0; i < n; i++) F.box(cx - L / 2 + (i + 0.5) * p, 0.78, 0.605, 0.22, 0.014, 0.022, 'brass');
  const xs = cx - L * 0.24, xc = cx + L * 0.24;
  F.box(xs, 0.895, 0.32, 0.62, 0.012, 0.42, 'steel').box(xs, 0.9, 0.32, 0.54, 0.01, 0.34, 'iron').box(xs, 0.9, 0.1, 0.03, 0.34, 0.03, 'chrome').box(xs, 1.22, 0.19, 0.026, 0.026, 0.2, 'chrome');
  F.box(xc, 0.9, 0.32, 0.76, 0.01, 0.5, 'screen').box(xc, 0.2, 0.594, 0.58, 0.52, 0.012, 'screen').box(xc, 0.66, 0.62, 0.48, 0.02, 0.03, 'chrome').box(xc, 1.42, 0.24, 0.8, 0.09, 0.46, 'steel'); for (const [a, b] of [[-0.18, 0.2], [0.18, 0.2], [-0.18, 0.44], [0.18, 0.44]]) F.box(xc + a, 0.909, b, 0.17, 0.003, 0.17, 'grey');
  F.put('pot', xc - 0.18, 0.912, 0.2, 0, 0.75).put('bowl', cx, 0.9, 0.3).put('wine', cx - L / 2 + 0.36, 0.9, 0.14, 0, 0.9).put('plantS', cx + L / 2 - 0.16, 0.9, 0.22).wallOf(0, 0, 0.32, len, 2.2, 0.64);
}
/** 島の調理台と丸いす（正面側に座る） */
export function island(F, len, front) {
  F.box(0, 0, -0.1, len - 0.1, 0.1, 0.6, 'black').box(0, 0.1, -0.1, len - 0.06, 0.78, 0.72, front).box(0, 0.88, 0.02, len + 0.06, 0.05, 1.02, 'marble'); for (const s of [-1, 1]) F.box(s * (len / 2 + 0.005), 0, 0.02, 0.05, 0.88, 1.02, 'marble');
  F.wallOf(0, 0, 0, len, 0.93, 1.0); const n = Math.max(2, Math.round(len / 0.75)); for (let i = 0; i < n; i++) F.put('stool', (i - (n - 1) / 2) * 0.72, 0, 0.72, Math.PI); F.put('bowl', -len * 0.2, 0.93, 0, 0.4).put('vaseB', len * 0.28, 0.93, -0.1, 0, 0.9);
}
/** 浴槽: ふち・底のタイル・湯。原点は真ん中 */
export function tub(F, w, d, h = 0.46) {
  const e = 0.28; F.box(0, 0, 0, w, 0.08, d, 'mosaic'); for (const s of [-1, 1]) F.box(s * (w / 2 + e / 2), 0, 0, e, h, d + e * 2, 'marbleG').box(0, 0, s * (d / 2 + e / 2), w, h, e, 'marbleG').box(s * (w / 2 - 0.01), 0.05, 0, 0.03, h - 0.06, d, 'mosaic').box(0, 0.05, s * (d / 2 - 0.01), w, h - 0.06, 0.03, 'mosaic');
  F.box(0, h - 0.1, 0, w, 0.02, d, 'water'); for (const s of [-1, 1]) F.box(s * (w / 2 + e + 0.006), 0.05, 0, 0.012, 0.03, d + e, 'strip');
}
/** 洗面台。n = 鉢の数 */
export function vanity(F, w, n, mat = 'walnut') {
  F.box(0, 0.52, 0.26, w, 0.28, 0.5, mat).box(0, 0.8, 0.27, w + 0.03, 0.035, 0.54, 'marble').box(0, 0.46, 0.2, w - 0.2, 0.012, 0.03, 'strip').box(0, 1.16, 0.02, w - 0.04, 1.08, 0.02, 'strip').box(0, 1.19, 0.035, w - 0.1, 1.02, 0.02, 'mirror');
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * w; F.box(x, 0.835, 0.28, 0.44, 0.12, 0.34, 'white').box(x, 0.945, 0.28, 0.37, 0.012, 0.27, 'grey').box(x, 0.835, 0.07, 0.03, 0.27, 0.03, 'chrome').box(x, 1.09, 0.14, 0.024, 0.024, 0.16, 'chrome').box(x + 0.32, 0.835, 0.16, 0.06, 0.16, 0.06, 'brass'); }
  F.wallOf(0, 0.4, 0.26, w, 0.45, 0.5);
}
/** 洗い場（腰かけ・シャワー・鏡） */
export function washSpot(F, x) { F.box(x, 0.75, 0.03, 0.5, 0.65, 0.02, 'mirror').box(x + 0.36, 0.7, 0.05, 0.025, 1.4, 0.025, 'chrome').box(x + 0.36, 2.06, 0.18, 0.2, 0.025, 0.2, 'chrome').box(x, 0.6, 0.1, 0.62, 0.04, 0.18, 'marble').put('bucket', x + 0.18, 0, 0.62).box(x - 0.12, 0, 0.68, 0.34, 0.3, 0.26, 'plank'); for (let i = 0; i < 3; i++) F.box(x - 0.18 + i * 0.12, 0.64, 0.1, 0.05, 0.17, 0.05, ['white', 'sage', 'black'][i]); }
export function towels(F, x, y, z) { for (let i = 0; i < 4; i++) F.box(x, y + i * 0.075, z, 0.4, 0.08, 0.28, i % 2 ? 'softG' : 'softW'); }
/** サウナの段（3 段・すのこ）。w = 幅 */
export function saunaBench(F, w) {
  for (let i = 0; i < 3; i++) { const y = 0.42 + (2 - i) * 0.42, z = 0.34 + i * 0.62; for (let k = 0; k < 5; k++) F.box(0, y, z - 0.24 + k * 0.12, w, 0.04, 0.1, 'plank'); F.box(0, y - 0.3, z + 0.24, w, 0.3, 0.03, 'plank').box(0, y - 0.035, z + 0.2, w - 0.2, 0.014, 0.03, 'strip'); }
  for (const s of [-1, 0, 1]) F.box(s * w * 0.3, 1.5, 0.05, w * 0.24, 0.5, 0.05, 'plank');
  F.wallOf(0, 0, 0.34, w, 1.3, 0.62).wallOf(0, 0, 0.96, w, 0.88, 0.62).wallOf(0, 0, 1.58, w, 0.46, 0.62);
}
export function stove(F, x, z) { F.box(x, 0.05, z, 0.62, 0.7, 0.55, 'iron', true).box(x, 0.2, z + 0.28, 0.4, 0.3, 0.01, 'ledR'); for (let i = 0; i < 12; i++) F.box(x - 0.2 + (i % 4) * 0.135, 0.74 + (i % 3) * 0.035, z - 0.16 + Math.floor(i / 4) * 0.16, 0.14, 0.12, 0.13, 'concreteD'); for (const s of [-1, 1]) F.box(x + s * 0.42, 0, z, 0.04, 0.95, 0.8, 'plank').box(x, 0.9, z + s * 0.4, 0.88, 0.05, 0.04, 'plank'); }
export function lockers(F, w, mat = 'oakv') {
  const n = Math.max(1, Math.floor(w / 0.48)), p = w / n; F.box(0, 0, 0.25, w, 0.08, 0.44, 'black').box(0, 0.08, 0.25, w, 2.1, 0.5, mat, true).box(0, 2.18, 0.25, w + 0.04, 0.04, 0.54, 'trimD');
  for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * p; F.box(x + p / 2, 0.09, 0.503, 0.008, 2.08, 0.006, 'black').box(x + p * 0.32, 1.1, 0.515, 0.03, 0.12, 0.025, 'brass').box(x, 1.85, 0.504, 0.1, 0.05, 0.005, 'brass'); } F.box(0, 1.1, 0.503, w, 0.008, 0.006, 'black');
}
/** 電池と制御盤の列。n = 台数 */
export function cabinets(F, n) { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.74; F.box(x, 0, 0.35, 0.72, 2.0, 0.68, i % 3 === 2 ? 'white' : 'dark'); for (let k = 0; k < 6; k++) F.box(x, 0.3 + k * 0.24, 0.695, 0.54, 0.15, 0.012, 'grey').box(x - 0.2, 0.36 + k * 0.24, 0.703, 0.025, 0.025, 0.004, k === 4 ? 'term' : 'ledG'); F.box(x, 1.76, 0.695, 0.34, 0.16, 0.01, 'screen').box(x, 1.79, 0.702, 0.28, 0.1, 0.004, 'term'); } F.wallOf(0, 0, 0.35, n * 0.74, 2.0, 0.7); }
export function pipes(F, w, y) { for (const [k, m] of [[0, 'red'], [1, 'chrome'], [2, 'yellow']]) { F.box(0, y + k * 0.16, 0.12, w, 0.09, 0.09, m); for (let x = -w / 2 + 0.4; x < w / 2; x += 1.5) F.box(x, y + k * 0.16 - 0.02, 0.1, 0.04, 0.13, 0.15, 'iron'); } }
/** 食料の棚。n = 棚の数（1.1 m ずつ） */
export function pantry(F, n, seed = 0) {
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 1.14; F.put('rack', x, 0, 0.27);
    [0.12, 0.62, 1.1, 1.6].forEach((y, k) => { const c = (i * 3 + k + seed) % 5; if (c === 0) F.put('carton', x - 0.24, y, 0.26, Math.PI / 2, 0.8).put('cans', x + 0.24, y, 0.28); else if (c === 1) F.put('cans', x - 0.18, y, 0.2).put('cans', x + 0.12, y, 0.36, 0.2); else if (c === 2) F.put('carton', x - 0.2, y, 0.26, 0, 0.8).put('carton', x + 0.25, y, 0.26, 0.1, 0.75); else if (c === 3) { for (let j = 0; j < 6; j++) F.box(x - 0.4 + j * 0.16, y, 0.27, 0.12, 0.2, 0.12, ['white', 'red', 'sage', 'yellow'][(j + i) % 4]).box(x - 0.4 + j * 0.16, y + 0.2, 0.27, 0.1, 0.02, 0.1, 'chrome'); } else F.put('wine', x, y, 0.2).put('wine', x + 0.06, y, 0.36); }); }
  F.wallOf(0, 0, 0.26, n * 1.14, 2.1, 0.5);
}
export function freezer(F, x, n) { for (let i = 0; i < n; i++) { const a = x + i * 0.98; F.box(a, 0, 0.42, 0.96, 2.15, 0.82, 'steel').box(a + 0.36, 0.7, 0.86, 0.03, 0.7, 0.04, 'chrome').box(a - 0.22, 1.72, 0.834, 0.2, 0.08, 0.006, 'term').box(a, 0.02, 0.834, 0.9, 0.1, 0.006, 'black'); } F.wallOf(x + ((n - 1) * 0.98) / 2, 0, 0.42, n * 0.98, 2.15, 0.84); }
/** 映画の部屋の大画面（w = 画面の幅） */
export function bigScreen(F, w) { const h = w * 0.5; F.box(0, 0, 0.05, w + 1.2, 3.0, 0.1, 'acoustic').box(0, 0.62, 0.11, w + 0.16, h + 0.16, 0.03, 'black').box(0, 0.7, 0.13, w, h, 0.01, 'tv').box(0, 0.05, 0.3, w * 0.7, 0.3, 0.42, 'ebony').box(0, 0.36, 0.3, 0.9, 0.1, 0.16, 'black'); for (const s of [-1, 1]) F.box(s * (w / 2 + 0.34), 0, 0.3, 0.3, 1.25, 0.36, 'black').box(s * (w / 2 + 0.34), 0.7, 0.485, 0.2, 0.2, 0.012, 'grey').box(s * (w / 2 + 0.34), 0.3, 0.485, 0.24, 0.24, 0.012, 'grey'); }
export function barCounter(F, len) { F.box(0, 0, -0.15, len, 1.02, 0.42, 'walnut').box(0, 1.02, 0, len + 0.1, 0.05, 0.78, 'marbleD').box(0, 0.16, 0.12, len, 0.03, 0.05, 'brass').box(0, 0.97, 0.2, len - 0.1, 0.012, 0.03, 'strip').wallOf(0, 0, -0.05, len, 1.07, 0.65); const n = Math.floor(len / 0.8); for (let i = 0; i < n; i++) F.put('stool', (i - (n - 1) / 2) * 0.8, 0, 0.7, Math.PI, 1.08); }
export function wineWall(F, w) { F.box(0, 0, 0.04, w, 2.5, 0.06, 'ebony').wallOf(0, 0, 0.16, w, 2.5, 0.32); for (let j = 0; j < 4; j++) { const y = 0.95 + j * 0.42; F.box(0, y, 0.18, w, 0.03, 0.26, 'walnut').box(0, y - 0.012, 0.06, w - 0.1, 0.012, 0.02, 'strip'); for (let i = 0; i < Math.floor(w / 0.75); i++) F.put('wine', -w / 2 + 0.4 + i * 0.75, y + 0.03, 0.18); } F.box(0, 0, 0.2, w, 0.9, 0.36, 'walnut').box(0, 0.9, 0.2, w + 0.02, 0.03, 0.4, 'marbleD'); }
export function billiard(F) { F.box(0, 0.72, 0, 2.7, 0.14, 1.5, 'walnut').box(0, 0.83, 0, 2.44, 0.035, 1.24, 'felt').wallOf(0, 0, 0, 2.7, 0.88, 1.5); for (const a of [-1, 1]) { F.box(0, 0.84, a * 0.68, 2.7, 0.06, 0.12, 'ebony').box(a * 1.28, 0.84, 0, 0.12, 0.06, 1.24, 'ebony'); for (const b of [-1, 1]) F.box(a * 1.12, 0, b * 0.52, 0.18, 0.72, 0.18, 'ebony'); } for (let i = 0; i < 10; i++) { const r = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2), c = i - (r * (r + 1)) / 2; F.box(0.5 + r * 0.055, 0.865, (c - r / 2) * 0.062, 0.05, 0.05, 0.05, ['red', 'yellow', 'navy', 'sage', 'black'][i % 5]); } F.box(-0.6, 0.865, 0, 0.05, 0.05, 0.05, 'white'); }
/** 運動の部屋: ランニングマシン・ダンベル・ベンチ */
export function treadmill(F, x, z) { F.box(x, 0.06, z, 0.78, 0.14, 1.8, 'black').box(x, 0.2, z + 0.06, 0.52, 0.012, 1.5, 'rubber').box(x, 1.12, z - 0.78, 0.72, 0.34, 0.06, 'black').box(x, 1.17, z - 0.748, 0.46, 0.22, 0.008, 'term').wallOf(x, 0, z, 0.8, 0.22, 1.8); for (const s of [-1, 1]) F.box(x + s * 0.36, 0.14, z - 0.78, 0.06, 1.05, 0.08, 'steel').box(x + s * 0.36, 0.98, z - 0.5, 0.05, 0.05, 0.6, 'black'); }
export function dumbbells(F, w) { for (let j = 0; j < 3; j++) { const y = 0.24 + j * 0.36; F.box(0, y, 0.2 - j * 0.03, w, 0.04, 0.32, 'iron'); const n = Math.floor(w / 0.24); for (let i = 0; i < n; i++) { const x = -w / 2 + 0.14 + i * 0.24; F.box(x, y + 0.08, 0.2 - j * 0.03, 0.03, 0.03, 0.22, 'chrome'); for (const s of [-1, 1]) F.box(x, y + 0.04, 0.2 - j * 0.03 + s * 0.12, 0.11, 0.11, 0.09, 'black'); } } for (const s of [-1, 1]) F.box(s * w / 2, 0, 0.16, 0.06, 1.1, 0.4, 'iron'); F.wallOf(0, 0, 0.18, w, 1.1, 0.4); }
export function benchPress(F, x, z) { F.box(x, 0.36, z, 0.3, 0.1, 1.25, 'black').box(x, 0, z + 0.45, 0.4, 0.36, 0.06, 'iron').box(x, 0, z - 0.4, 0.4, 0.36, 0.06, 'iron').box(x, 1.02, z - 0.55, 1.9, 0.03, 0.03, 'chrome').wallOf(x, 0, z, 0.4, 0.46, 1.25); for (const s of [-1, 1]) F.box(x + s * 0.5, 0, z - 0.62, 0.07, 1.1, 0.07, 'iron').box(x + s * 0.78, 0.83, z - 0.55, 0.06, 0.4, 0.4, 'black').box(x + s * 0.86, 0.88, z - 0.55, 0.05, 0.3, 0.3, 'black'); }
