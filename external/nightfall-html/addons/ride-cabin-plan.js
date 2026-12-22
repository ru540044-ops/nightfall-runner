// 乗り物の中の部屋の間取り（純ロジック）。家の家具の部品を使い回す。座標は部屋の中心の床が原点、-z が前（運転席の方）。単位 m。
// 返す物: { w, d, h, boxes, items, spawn, beds, rack, drive, exit, bounds }。boxes の 8 番目 = 固い箱（通れない）
import { bag, frame } from './lux-frame.js';
import { THEMES, bed, sofa } from './lux-parts.js';
import { kitchen } from './lux-parts2.js';

const FORT = { w: 18, d: 6, h: 2.6 }, JET = { w: 2.7, d: 10.4, h: 2.15 };
export const SIZES = { fort: FORT, jet: JET };
const T = { ...THEMES[3], cab: 'ebony', head: 'softD', cur: 'curtainD' }, L = { ...THEMES[1], cab: 'walnut', head: 'softC' };

/** 床・天井・壁。厚みは外側へ */
function cabinShell(B, { w, d, h }, { floor, wall, ceil }) {
  B.box(0, -0.1, 0, w + 0.4, 0.2, d + 0.4, floor, true); B.box(0, h + 0.1, 0, w + 0.4, 0.2, d + 0.4, ceil, true);
  for (const s of [-1, 1]) { B.box(s * (w / 2 + 0.1), h / 2, 0, 0.2, h, d + 0.4, wall, true); B.box(0, h / 2, s * (d / 2 + 0.1), w, h, 0.2, wall, true); }
}
/** 窓: 枠・くもりガラスの光・格子。F の原点は壁の面、正面が部屋の中 */
function cabinWindow(F, x, y, w, h, bars, frameMat = 'iron') {
  F.box(x, y - 0.06, 0.02, w + 0.12, h + 0.12, 0.04, frameMat).box(x, y, 0.035, w, h, 0.03, 'sky'); for (let i = 1; i < bars; i++) F.box(x - w / 2 + (i * w) / bars, y, 0.06, 0.03, h, 0.03, frameMat);
}
/** 武器の棚（黒い板と、支えの金具）。本物の武器は ride-cabin.js が並べる */
export const RACK = { cols: 2, rows: 4, w: 3.0, y0: 0.95, dy: 0.36 };
export function rackSlots() { const out = []; for (let r = 0; r < RACK.rows; r++) for (let c = 0; c < RACK.cols; c++) out.push([(c - 0.5) * 1.45, RACK.y0 + r * RACK.dy]); return out; }

export function fortPlan() {
  const B = bag(), { w, d, h } = FORT, W = w / 2, D = d / 2; cabinShell(B, FORT, { floor: 'oak', wall: 'wallD', ceil: 'grey' });
  const F = (x, z, q = 0) => frame(B, x, 0, z, q), front = F(0, -D, 0), rear = F(0, D, 2);
  // せり出す壁の継ぎ目（鉄の枠）・天井の光の線・紫外線の明かり
  for (const x of [-6.68, -4.34, -2.0, 2.0, 4.34, 6.68]) { for (const s of [-1, 1]) B.box(x, h / 2, s * (D - 0.05), 0.12, h, 0.1, 'iron'); B.box(x, h - 0.06, 0, 0.12, 0.12, d, 'iron'); B.box(x, 0.006, 0, 0.1, 0.012, d, 'iron'); }
  for (const z of [-1.55, 1.55]) B.box(0, h - 0.025, z, w - 0.5, 0.03, 0.05, 'ledW'); for (const s of [-1, 1]) B.box(0, h - 0.05, s * (D - 0.04), w - 0.3, 0.05, 0.03, 'uvL');
  for (const s of [-1, 1]) B.box(0, 0.05, s * (D - 0.02), w, 0.1, 0.03, 'black');
  // 左の翼: ベッド 4 つ（頭は壁側・間は通路）。棚と窓
  const beds = []; for (const [x, z, q] of [[-7.35, -D, 0], [-4.2, -D, 0], [-7.35, D, 2], [-4.2, D, 2]]) { const f = F(x, z, q); bed(f, T, 1.35); beds.push({ x, z: z + (q ? -1.2 : 1.2) }); cabinWindow(f, 0, 1.62, 1.2, 0.42, 4); f.box(0, 1.42, 0.1, 1.9, 0.03, 0.2, 'ebony').box(0.72, 1.45, 0.1, 0.12, 0.16, 0.1, 'lampW'); }
  const left = F(-W, 0, 1); left.box(0, 0, 0.26, 1.1, 2.2, 0.5, 'ebony').box(0, 0.05, 0.515, 0.01, 2.1, 0.01, 'black').box(-0.08, 1.0, 0.53, 0.02, 0.4, 0.02, 'brass').box(0.08, 1.0, 0.53, 0.02, 0.4, 0.02, 'brass').wallOf(0, 0, 0.26, 1.1, 2.2, 0.5);
  B.box(-5.8, 0.008, 0, 5.2, 0.014, 1.1, 'rugN');
  // 真ん中: 後ろの出入り口・運転席（前へ）
  rear.box(0, 0, 0.03, 1.15, 2.12, 0.07, 'dark').box(0, 1.35, 0.07, 0.62, 0.42, 0.02, 'sky').box(0.42, 1.0, 0.09, 0.05, 0.24, 0.06, 'chrome').box(0, 2.18, 0.05, 0.6, 0.12, 0.04, 'ledG').box(0, 0.008, 0.6, 1.2, 0.014, 0.8, 'rubber');
  front.box(0, 0, 0.2, 3.6, 0.82, 0.4, 'dark').box(0, 0.82, 0.3, 3.7, 0.06, 0.62, 'black').box(0, 1.12, 0.035, 3.3, 0.74, 0.04, 'iron').box(0, 1.17, 0.06, 3.14, 0.64, 0.02, 'sky').wallOf(0, 0, 0.3, 3.7, 0.9, 0.62);
  for (const x of [-1.05, 0, 1.05]) front.box(x, 1.17, 0.08, 0.05, 0.64, 0.03, 'iron'); for (const [x, m] of [[-1.3, 'tv'], [0.05, 'ledG'], [1.3, 'tv']]) front.box(x, 0.88, 0.26, 0.62, 0.26, 0.04, 'black').box(x, 0.9, 0.285, 0.55, 0.21, 0.01, m === 'ledG' ? 'term' : m); for (let i = 0; i < 9; i++) front.box(-0.62 + i * 0.13, 0.885, 0.46, 0.05, 0.02, 0.05, ['ledR', 'ledG', 'yellow', 'white'][i % 4]);
  for (const x of [-0.8, 0.8]) { const f = front.at(x, 0, 1.05, 2); f.box(0, 0, 0, 0.12, 0.34, 0.12, 'iron').box(0, 0.32, 0, 0.58, 0.18, 0.56, 'softD').box(0, 0.46, -0.27, 0.56, 0.78, 0.16, 'softD').box(0, 1.2, -0.28, 0.32, 0.22, 0.12, 'softD').wallOf(0, 0, -0.05, 0.6, 1.2, 0.66); for (const s of [-1, 1]) f.box(s * 0.33, 0.5, 0.02, 0.07, 0.06, 0.44, 'black'); }
  front.box(-0.8, 0.82, 0.62, 0.06, 0.2, 0.06, 'iron').box(-0.8, 0.99, 0.66, 0.42, 0.05, 0.06, 'black').box(-0.8, 1.02, 0.67, 0.05, 0.02, 0.05, 'brass');
  // 右の翼: 台所・小さい食卓・ソファとテレビ・シャワー・武器の棚
  kitchen(F(4.75, -D, 0), 4.3, 'ebony', 2.3); const so = F(4.2, D, 2); sofa(so, 2.5, T); cabinWindow(so, 0, 1.42, 2.0, 0.5, 5); B.box(4.2, 0.008, 1.2, 3.0, 0.014, 1.8, 'rugG'); F(4.2, 1.35).put('coffeeR', 0, 0, 0, 0, 0.72).wallOf(0, 0, 0, 0.72, 0.4, 0.72).put('wine', 0.05, 0.31, 0, 0.6, 0.7);
  const sx = 7.95, sh = F(sx, D - 0.05, 2); sh.box(0, 0, 0.75, 1.9, 0.04, 1.5, 'mosaic').box(0, 0.04, 0.01, 1.9, 2.4, 0.03, 'tile').box(1.0, 0.04, 0.75, 0.03, 2.4, 1.5, 'glass').box(0.35, 0.04, 1.5, 1.25, 2.1, 0.03, 'glass').box(0.35, 2.14, 1.5, 1.3, 0.04, 0.05, 'chrome').box(-0.3, 0.7, 0.06, 0.025, 1.45, 0.025, 'chrome').box(-0.3, 2.12, 0.2, 0.24, 0.025, 0.24, 'chrome').box(0.45, 1.1, 0.1, 0.3, 0.03, 0.14, 'marble').box(0.4, 1.13, 0.1, 0.06, 0.16, 0.06, 'sage').box(0.5, 1.13, 0.1, 0.05, 0.13, 0.05, 'white').wallOf(1.0, 0, 0.75, 0.05, 2.2, 1.5).wallOf(0.35, 0, 1.5, 1.25, 2.2, 0.05);
  const rk = F(W, -0.75, 3); rk.box(0, 0.7, 0.03, RACK.w, 1.72, 0.06, 'black').box(0, 0.66, 0.05, RACK.w + 0.08, 0.05, 0.12, 'iron').box(0, 2.42, 0.05, RACK.w + 0.08, 0.05, 0.12, 'iron').box(0, 2.39, 0.11, RACK.w - 0.1, 0.012, 0.02, 'strip').box(0, 0, 0.24, RACK.w, 0.6, 0.46, 'dark').box(0, 0.6, 0.24, RACK.w + 0.04, 0.04, 0.5, 'ebony').wallOf(0, 0, 0.24, RACK.w, 0.66, 0.5);
  for (let i = 0; i < 5; i++) rk.box(-1.2 + i * 0.6, 0.08, 0.475, 0.54, 0.44, 0.02, 'iron').box(-1.2 + i * 0.6, 0.4, 0.49, 0.2, 0.025, 0.02, 'brass'); for (const [x, y] of rackSlots()) for (const s of [-1, 1]) rk.box(x + s * 0.3, y - 0.05, 0.1, 0.02, 0.03, 0.12, 'brass');
  F(2.5, -D).put('plant', 0, 0, 0.34, 0, 0.72); B.item({ m: 'crate', x: 2.55, y: 0, z: 2.55, yaw: 0.2, s: 0.8, r: 0, g: true }); B.item({ m: 'cans', x: 2.55, y: 0.34, z: 2.5, yaw: 0.5, s: 0.7, r: 0, g: false });
  return { ...FORT, boxes: B.boxes, items: B.items, beds, spawn: { x: 0, z: 1.9, yaw: 0 }, exit: { x: 0, z: 2.5 }, drive: { x: -0.8, z: -1.35 }, rack: { x: W - 1.1, z: -0.75, wall: W, yaw: -Math.PI / 2 } };
}

/** 革の席（前向き = +z） */
function seat(F, mat = 'softC') {
  F.box(0, 0, 0, 0.5, 0.2, 0.5, 'walnut').box(0, 0.2, 0.02, 0.66, 0.24, 0.64, mat).box(0, 0.36, 0.04, 0.5, 0.14, 0.58, mat).box(0, 0.4, -0.3, 0.6, 0.66, 0.2, mat).box(0, 0.96, -0.31, 0.38, 0.22, 0.15, mat); for (const s of [-1, 1]) F.box(s * 0.32, 0.36, 0, 0.13, 0.24, 0.58, mat).box(s * 0.32, 0.6, 0.02, 0.12, 0.02, 0.4, 'walnut'); F.wallOf(0, 0, 0, 0.74, 0.95, 0.72);
}
export function jetPlan() {
  const B = bag(), { w, d, h } = JET, W = w / 2, D = d / 2; cabinShell(B, JET, { floor: 'marbleG', wall: 'wallW', ceil: 'wallW' }); const F = (x, z, q = 0) => frame(B, x, 0, z, q);
  B.box(0, 0.006, 0.3, 0.86, 0.012, d - 2.2, 'rugW');
  for (const s of [-1, 1]) {   // 丸い胴体らしく、天井の角と足元を斜めに見せる段・明かりの線・荷物入れ
    B.box(s * (W - 0.1), h - 0.07, 0, 0.24, 0.16, d, 'wallW'); B.box(s * (W - 0.03), h - 0.24, 0, 0.1, 0.2, d, 'wallW'); B.box(s * (W - 0.235), h - 0.1, 0, 0.02, 0.05, d - 0.4, 'strip'); B.box(s * (W - 0.05), 0.36, 0, 0.1, 0.72, d, 'walnut'); B.box(s * (W - 0.055), 0.74, 0, 0.13, 0.03, d, 'marble'); B.box(s * (W - 0.1), 0.03, 0, 0.02, 0.03, d - 0.3, 'uvL');
    for (let i = 0; i < 7; i++) { const z = -2.7 + i * 0.98, f = F(s * W, z, s > 0 ? 3 : 1); f.box(0, 0.92, 0.02, 0.42, 0.58, 0.05, 'white').box(0, 0.97, 0.035, 0.32, 0.48, 0.04, 'sky').box(0, 1.29, 0.05, 0.32, 0.16, 0.03, 'linen'); }
  }
  for (let i = 0; i < 5; i++) B.box(0, h - 0.012, -3 + i * 1.5, 0.5, 0.02, 0.09, 'ledW');
  // 前: 操縦席への扉・台所・出入り口
  const front = F(0, -D, 0), rear = F(0, D, 2); front.box(0, 0, 0.03, 0.82, 1.95, 0.06, 'walnut').box(0.28, 0.95, 0.07, 0.04, 0.2, 0.04, 'brass').box(-0.92, 0, 0.05, 0.06, h, 0.1, 'walnut').box(0.92, 0, 0.05, 0.06, h, 0.1, 'walnut').box(0, 1.98, 0.05, 0.7, 0.06, 0.03, 'term');
  const g = F(W, -3.9, 3); g.box(0, 0, 0.27, 1.5, 0.88, 0.5, 'walnut').box(0, 0.88, 0.28, 1.54, 0.04, 0.54, 'marble').box(0, 1.35, 0.17, 1.5, 0.7, 0.32, 'walnut').box(0, 1.34, 0.28, 1.4, 0.012, 0.03, 'strip').box(-0.42, 0.92, 0.22, 0.3, 0.34, 0.3, 'black').box(-0.42, 1.16, 0.375, 0.16, 0.05, 0.01, 'term').box(0.3, 0.915, 0.28, 0.42, 0.012, 0.32, 'steel').box(0.3, 0.92, 0.1, 0.025, 0.24, 0.025, 'chrome').put('wine', 0.02, 0.92, 0.2, 0.3, 0.62).put('vaseB', 0.62, 0.92, 0.24, 0, 0.55).wallOf(0, 0, 0.27, 1.5, 0.95, 0.52); for (const x of [-0.5, 0, 0.5]) g.box(x, 0.1, 0.525, 0.46, 0.7, 0.012, 'walnut').box(x + 0.17, 0.5, 0.54, 0.02, 0.16, 0.02, 'brass');
  const door = F(-W, -3.9, 1); door.box(0, 0, 0.05, 0.86, 1.9, 0.12, 'white').box(0, 1.1, 0.12, 0.3, 0.42, 0.02, 'sky').box(0.3, 0.9, 0.13, 0.05, 0.22, 0.05, 'chrome').box(0, 1.94, 0.12, 0.5, 0.08, 0.02, 'ledG').box(0, 0.006, 0.55, 0.8, 0.014, 0.6, 'rugG');
  // 真ん中: 向かい合わせの革の席 4 つと机、ソファ
  for (const s of [-1, 1]) { const x = s * 0.83; seat(F(x, -2.0, 0)); seat(F(x, 0.0, 2)); const t = F(x, -1.0, 0); t.box(0, 0.6, 0, 0.62, 0.035, 0.56, 'walnut').box(0, 0.635, 0, 0.6, 0.006, 0.54, 'ebony').box(s * 0.18, 0, 0, 0.08, 0.6, 0.3, 'brass').wallOf(0, 0.3, 0, 0.6, 0.35, 0.5); if (s > 0) t.put('bowl', 0.02, 0.64, 0, 0, 0.6); else t.box(0, 0.64, 0, 0.32, 0.015, 0.22, 'grey').box(0, 0.65, -0.11, 0.32, 0.2, 0.01, 'tv'); }
  const so = F(-W + 0.06, 1.75, 1); so.box(0, 0, 0.36, 1.9, 0.12, 0.6, 'walnut').box(0, 0.12, 0.36, 1.9, 0.26, 0.66, 'softC').box(0, 0.34, 0.12, 1.86, 0.5, 0.2, 'softC').box(-0.6, 0.38, 0.28, 0.42, 0.34, 0.14, 'softN').box(0.62, 0.38, 0.28, 0.42, 0.34, 0.14, 'softY').wallOf(0, 0, 0.36, 1.9, 0.7, 0.66);
  const tv = F(W - 0.06, 1.75, 3); tv.box(0, 0, 0.18, 1.7, 0.66, 0.34, 'walnut').box(0, 0.66, 0.19, 1.74, 0.03, 0.38, 'marble').box(0, 0.76, 0.08, 1.24, 0.72, 0.05, 'black').box(0, 0.79, 0.108, 1.18, 0.66, 0.006, 'tv').put('plantS', -0.7, 0.69, 0.2).wallOf(0, 0, 0.18, 1.7, 0.7, 0.36);
  // 後ろ: 寝室の仕切りとベッド
  for (const s of [-1, 1]) B.box(s * 0.96, h / 2, 2.95, 0.78, h, 0.08, 'walnut', true), B.box(s * 0.56, h / 2, 2.95, 0.03, h, 0.1, 'brass'); bed(rear, L, 1.5); rear.box(0, 1.35, 0.05, 1.4, 0.5, 0.03, 'marbleD').box(0, 1.32, 0.09, 1.4, 0.02, 0.03, 'strip');
  return { ...JET, boxes: B.boxes, items: B.items, beds: [{ x: 0, z: D - 1.2 }], spawn: { x: -0.45, z: -3.75, yaw: Math.PI }, exit: { x: -0.7, z: -3.9 }, drive: { x: 0, z: -4.6 }, rack: null };
}
const cabinCache = {};
export const cabinPlan = (type) => (cabinCache[type] ||= type === 'fort' ? fortPlan() : jetPlan());
