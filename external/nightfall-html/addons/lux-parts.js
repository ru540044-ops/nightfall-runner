// 家具の組み立て・その 1: 寝室・居間・書斎（純ロジック）。F は lux-frame の枠（原点 = 背面の中央の床、正面 = +z）。寸法は実物に合わせた m。
export const THEMES = [
  { wall: 'wallN', head: 'softG', duvet: 'softW', throwc: 'softN', accent: 'softY', rug: 'rugG', cur: 'curtain', sofa: 'softG', cab: 'walnut' },
  { wall: 'wallO', head: 'softC', duvet: 'softC', throwc: 'softO', accent: 'softT', rug: 'rugW', cur: 'curtain', sofa: 'softC', cab: 'oakv' },
  { wall: 'wallT', head: 'softD', duvet: 'softW', throwc: 'softT', accent: 'softG', rug: 'rugT', cur: 'curtain', sofa: 'softD', cab: 'oakv' },
  { wall: 'wallG', head: 'softD', duvet: 'softG', throwc: 'softD', accent: 'softN', rug: 'rugN', cur: 'curtainD', sofa: 'softN', cab: 'ebony' },
];
const rand = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export function bed(F, t, w = 1.9) {
  F.box(0, 0, 0.05, w + 1.5, 1.35, 0.06, t.cab); for (const s of [-1, 1]) F.box(s * (w / 4 + 0.02), 0.36, 0.15, w / 2 + 0.02, 0.84, 0.16, t.head);
  F.box(0, 0, 1.18, w - 0.3, 0.1, 1.8, 'black').box(0, 0.09, 1.2, w + 0.06, 0.24, 2.1, t.head).box(0, 0.32, 1.22, w, 0.25, 2.02, 'softW');
  F.box(0, 0.36, 1.46, w + 0.14, 0.27, 1.62, t.duvet).box(0, 0.52, 0.8, w + 0.15, 0.14, 0.34, 'softW').box(0, 0.4, 1.92, w + 0.18, 0.26, 0.56, t.throwc);
  for (const s of [-1, 1]) F.box(s * w * 0.25, 0.54, 0.34, w * 0.42, 0.44, 0.2, 'softW').box(s * w * 0.25, 0.54, 0.53, w * 0.38, 0.36, 0.17, t.accent);
  F.box(0, 0.54, 0.68, 0.5, 0.26, 0.14, t.throwc).wallOf(0, 0, 1.15, w + 0.1, 0.6, 2.2);
}
export function bedside(F, x, seed) {
  F.put('side', x, 0, 0.3); F.box(x, 0.5, 0.26, 0.15, 0.02, 0.15, 'brass').box(x, 0.52, 0.26, 0.025, 0.2, 0.025, 'brass').box(x, 0.7, 0.26, 0.25, 0.22, 0.25, 'lampW');
  if (seed % 2) F.put('plantS', x + 0.16, 0.5, 0.4, 0, 0.7); else F.box(x + 0.14, 0.5, 0.42, 0.15, 0.03, 0.21, 'navy').box(x + 0.14, 0.53, 0.42, 0.14, 0.025, 0.2, 'white');
}
export function wardrobe(F, w, mat, h = 2.5) {
  const n = Math.max(2, Math.round(w / 0.55)), p = w / n; F.box(0, 0, 0.29, w, 0.08, 0.52, 'black').box(0, 0.08, 0.29, w, h - 0.08, 0.58, mat, true);
  for (let i = 0; i <= n; i++) F.box(-w / 2 + i * p, 0.09, 0.582, 0.008, h - 0.12, 0.008, 'black');
  for (let i = 0; i < n; i++) F.box(-w / 2 + (i + (i % 2 ? 0.1 : 0.9)) * p, 0.95, 0.6, 0.016, 0.5, 0.025, 'brass');
}
/** 組み合わせソファ。w = 幅、chaise = 片側（±1）の足のせ */
export function sofa(F, w, t, chaise = 0) {
  const c = t.sofa, n = Math.max(2, Math.round((w - 0.4) / 0.82)), p = (w - 0.4) / n;
  F.box(0, 0, 0.5, w - 0.12, 0.1, 0.84, 'black').box(0, 0.09, 0.5, w, 0.3, 0.98, c).box(0, 0.3, 0.12, w - 0.3, 0.42, 0.22, c);
  for (const s of [-1, 1]) F.box(s * (w / 2 - 0.11), 0.2, 0.5, 0.22, 0.42, 0.98, c);
  for (let i = 0; i < n; i++) { const x = -w / 2 + 0.2 + (i + 0.5) * p; F.box(x, 0.37, 0.62, p - 0.015, 0.18, 0.74, c).box(x, 0.5, 0.29, p - 0.03, 0.4, 0.2, c); }
  if (chaise) { const x = chaise * (w / 2 - 0.2 - p / 2); F.box(x, 0, 1.5, p - 0.1, 0.1, 0.9, 'black').box(x, 0.09, 1.42, p, 0.3, 1.0, c).box(x, 0.37, 1.45, p - 0.015, 0.18, 0.96, c).wallOf(x, 0, 1.4, p, 0.55, 1.1); }
  F.box(-w / 2 + 0.5, 0.54, 0.46, 0.44, 0.38, 0.16, t.accent).box(w / 2 - 0.5, 0.54, 0.46, 0.44, 0.38, 0.16, t.throwc).box(w / 2 - 0.82, 0.54, 0.54, 0.36, 0.3, 0.14, 'softW').wallOf(0, 0, 0.45, w, 0.7, 0.9);
}
/** テレビの壁。w = 幅（背面の板つき） */
export function tvWall(F, w, mat, size = 1) {
  const tw = 1.75 * size, th = 1.0 * size; F.box(0, 0, 0.04, w, 2.75, 0.08, mat); const n = Math.max(2, Math.round(w / 1.2)); for (let i = 1; i < n; i++) F.box(-w / 2 + (i * w) / n, 0.02, 0.083, 0.012, 2.7, 0.006, 'black');
  F.box(0, 0.98, 0.1, tw + 0.12, th + 0.12, 0.02, 'strip').box(0, 1.0, 0.15, tw + 0.04, th + 0.06, 0.05, 'black').box(0, 1.03, 0.177, tw, th, 0.006, 'screen');
  F.put('console', 0, 0, 0.36).put('plantS', -0.95, 0.67, 0.34).put('vase', 1.0, 0.67, 0.36, 0, 0.8); F.box(0.5, 0.67, 0.36, 0.4, 0.06, 0.12, 'black').wallOf(0, 0, 0.35, 2.4, 0.68, 0.5);
}
/** 仕切り壁（広い部屋を区切る。両面） */
export function divider(F, len, h, mat) { F.box(0, 0, 0, len, h, 0.16, mat, true).box(0, 0, 0, len + 0.02, 0.1, 0.18, 'trimD'); }
/** 本棚。棚に色ちがいの本と小物 */
export function bookcase(F, w, h, mat, seed = 1) {
  F.box(0, 0, 0.17, w, 0.08, 0.32, 'black').box(0, 0.08, 0.02, w, h - 0.08, 0.03, mat).wallOf(0, 0, 0.18, w, h, 0.36);
  const cols = Math.max(1, Math.round(w / 0.95)), cw = w / cols, rows = Math.floor((h - 0.1) / 0.37), rh = (h - 0.1) / rows, C = ['navy', 'red', 'sage', 'white', 'black', 'yellow', 'grey', 'trimD'];
  for (let i = 0; i <= cols; i++) F.box(-w / 2 + i * cw, 0.08, 0.18, 0.03, h - 0.08, 0.33, mat);
  for (let j = 0; j <= rows; j++) F.box(0, 0.08 + j * rh, 0.18, w, 0.028, 0.33, mat);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const k = rand(seed * 31 + i * 7 + j * 13), x0 = -w / 2 + i * cw + 0.04, y = 0.108 + j * rh;
    if (k < 0.16) { F.put(k < 0.08 ? 'vase' : 'plantS', x0 + cw / 2, y, 0.2, 0, 0.62); continue; }
    let x = x0; const end = x0 + (k < 0.6 ? cw - 0.08 : cw * 0.55); for (let n = 0; x < end - 0.12 && n < 7; n++) { const bw = 0.08 + rand(seed + i * 17 + j * 5 + n * 3) * 0.1, bh = 0.2 + rand(n + i * 3 + j) * 0.09; F.box(x + bw / 2, y, 0.19, bw - 0.004, bh, 0.2, C[Math.floor(rand(n * 9 + j * 3 + i + seed) * C.length)]); x += bw; }
  }
}
export function desk(F, w, mat) {
  F.box(0, 0.7, 0.36, w, 0.045, 0.72, mat); for (const s of [-1, 1]) F.box(s * (w / 2 - 0.05), 0, 0.36, 0.05, 0.7, 0.66, 'iron'); F.box(-w / 2 + 0.3, 0.42, 0.36, 0.42, 0.26, 0.6, mat);
  F.box(0, 0.745, 0.2, 0.26, 0.015, 0.18, 'iron').box(0, 0.75, 0.16, 0.05, 0.22, 0.04, 'iron').box(0, 0.93, 0.2, 0.82, 0.48, 0.035, 'black').box(0, 0.945, 0.219, 0.79, 0.45, 0.004, 'tv');
  F.box(0, 0.745, 0.5, 0.42, 0.018, 0.14, 'black').box(0.32, 0.745, 0.5, 0.06, 0.025, 0.1, 'black').put('desklamp', w / 2 - 0.22, 0.745, 0.26, -0.6).put('armchair', 0, 0, 1.05, Math.PI, 0.92).wallOf(0, 0, 0.36, w, 0.74, 0.7);
}
export function dining(F, n, mat) {
  const L = 0.5 + n * 0.72; F.box(0, 0.71, 0, L, 0.05, 1.04, mat).wallOf(0, 0, 0, L, 0.76, 1.0); for (const s of [-1, 1]) { F.box(s * (L / 2 - 0.35), 0, 0, 0.07, 0.71, 0.75, 'iron').box(s * (L / 2 - 0.35), 0, 0, 0.09, 0.04, 0.9, 'iron'); }
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.72; F.put('chair', x, 0, -0.74, 0.03 * (i % 2 ? 1 : -1)).put('chair', x, 0, 0.74, Math.PI); for (const s of [-1, 1]) F.box(x, 0.76, s * 0.34, 0.28, 0.012, 0.28, 'white').box(x, 0.772, s * 0.34, 0.18, 0.01, 0.18, 'white').box(x + 0.19, 0.76, s * 0.34, 0.018, 0.008, 0.2, 'chrome'); }
  F.box(0, 0.76, 0, L * 0.5, 0.006, 0.3, 'linen').put('bowl', 0, 0.765, 0).put('vase', 0.42, 0.765, 0, 0, 0.8);
}
/** カーテン（ひだ）。左右の端に寄せる。w = 窓の幅、h = 高さ */
export function curtains(F, w, h, mat, part = 0.8) {
  F.box(0, h + 0.02, 0.13, w + 1.0, 0.03, 0.03, 'iron');
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) F.box(s * (w / 2 + 0.38 - (i * part) / 6 - part / 12), 0.01, 0.12 + (i % 2) * 0.055, part / 6 + 0.02, h, 0.07, mat);
}
export function rug(F, x, z, w, d, mat) { F.box(x, 0, z, w, 0.022, d, mat).box(x, 0, z, w + 0.06, 0.012, d + 0.06, 'linen'); }
/** 壁の絵。y = 下の高さ。kind 0: 額の風景画 / 1〜: 色の抽象画 */
export function art(F, x, y, w, h, kind) {
  if (kind === 0) { F.put('frame', x, y + h / 2, 0.01, 0, h / 0.84); return; }
  const P = [['softN', 'softY', 'softC'], ['softT', 'softW', 'softD'], ['softO', 'softC', 'softT'], ['softD', 'softG', 'softY']][kind % 4];
  F.box(x, y, 0.02, w + 0.05, h + 0.05, 0.035, kind % 2 ? 'black' : 'oakv').box(x, y + 0.025, 0.036, w, h, 0.012, 'white');
  F.box(x - w * 0.16, y + h * 0.18, 0.044, w * 0.42, h * 0.62, 0.006, 'curtainD').box(x + w * 0.14, y + h * 0.3, 0.048, w * 0.38, h * 0.36, 0.006, P[0] === 'softN' ? 'navy' : P[0] === 'softT' ? 'red' : P[0] === 'softO' ? 'sage' : 'trimD').box(x + w * 0.02, y + h * 0.12, 0.052, w * 0.5, h * 0.07, 0.006, 'yellow');
}
/** つり下げの丸い灯り。y = 天井の高さ */
export function pendant(F, x, y, z, s = 1) { F.put('lamp', x, y, z, 0, s).box(x, y - 0.76 * s, z, 0.1, 0.1, 0.1, 'lampW'); }
/** 天井の埋め込みの灯り */
export function spots(F, y, list) { for (const [x, z] of list) F.box(x, y - 0.012, z, 0.15, 0.02, 0.15, 'strip'); }
/** 床に立つ灯り */
export function floorLamp(F, x, z) { F.box(x, 0, z, 0.3, 0.025, 0.3, 'iron').box(x, 0.02, z, 0.025, 1.45, 0.025, 'brass').box(x, 1.42, z, 0.36, 0.28, 0.36, 'lampW'); }
/** くつろぎの一角: 椅子 2 つと丸い机 */
export function nook(F, x, z, a = 0) { F.put('lounger', x - 0.75, 0, z, 0.7 + a).put('lounger', x + 0.75, 0, z, -0.7 + a).put('coffeeR', x, 0, z + 0.55, 0, 0.62).put('vaseB', x, 0.26, z + 0.55, 0, 0.55); }
