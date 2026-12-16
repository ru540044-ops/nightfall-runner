import { makeCanvas, canvasTexture, addNoise } from './canvas-tex.js';
import { mulberry, windowLayout, TONES } from './window-layout.js';
import { normalFromHeight } from './normal-height.js';

// 壁+窓の手続き生成テクスチャ（色 / 発光 / 法線）。1 リピートが覆うメートル数が su × sv。ティアが決めた解像度で生成し、種類ごとに共有する
//  block: コンクリの集合住宅 / brick: レンガ / curtain: ガラスのタワー（縦長のガラスと各階の暗い帯）/ shop: 路地側の店舗基壇（大きな店先窓）
export const KINDS = {
  block:   { cols: 6, rows: 6, su: 21.6, sv: 22.8, wall: '#5a5d5f', frame: '#26282a', glass: '#1d2a38', winW: 0.46, winH: 0.5, seed: 11, nrm: 2.4 },
  brick:   { cols: 6, rows: 6, su: 21.6, sv: 22.8, wall: '#6a463a', frame: '#2a1f1b', glass: '#1b2430', winW: 0.4, winH: 0.52, seed: 23, brick: true, nrm: 3.2 },
  curtain: { cols: 8, rows: 6, su: 24, sv: 22.8, wall: '#2b3f55', frame: '#141c26', glass: '#3b5877', winW: 1, winH: 0.74, seed: 37, curtain: true, nrm: 1.6 },
  shop:    { cols: 4, rows: 1, su: 12.8, sv: 4.2, wall: '#3a3d40', frame: '#151618', glass: '#202a33', winW: 0.86, winH: 0.66, seed: 51, shop: true, nrm: 2.0 },
};
const cache = new Map();

function rect(k, cw, ch, cx, cy) { // 窓の矩形
  const ww = cw * k.winW, hh = ch * k.winH;
  if (k.shop) return [cx * cw + cw * 0.07, cy * ch + ch * 0.18, cw * 0.86, ch * 0.66];
  return [cx * cw + (cw - ww) / 2, cy * ch + (ch - hh) / 2 - (k.curtain ? ch * 0.06 : 0), ww, hh];
}
function eachCell(k, W, H, fn) {
  const cw = W / k.cols, ch = H / k.rows;
  for (let cy = 0; cy < k.rows; cy++) for (let cx = 0; cx < k.cols; cx++) fn(...rect(k, cw, ch, cx, cy), cy * k.cols + cx, cx, cy);
}

function colorMap(k, L, W, H, curtains) {
  return makeCanvas(W, H, (c) => {
    c.fillStyle = k.wall; c.fillRect(0, 0, W, H);
    if (k.brick) { c.fillStyle = 'rgba(0,0,0,.16)'; const s = H / 64; for (let y = 0; y < H; y += s) { c.fillRect(0, y, W, 1); for (let x = ((y / s) % 2 ? 0 : s); x < W; x += s * 2) c.fillRect(x, y, 1, s); } }
    addNoise(c, W, H, 0.06, k.seed + 1, Math.max(1, W / 256));
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.22)'); c.fillStyle = g; c.fillRect(0, 0, W, H); // 下ほど汚れる
    eachCell(k, W, H, (x, y, w, h, i) => {
      const f = Math.max(2, W / 170);
      c.fillStyle = k.frame; c.fillRect(x - f, y - f, w + 2 * f, h + 2 * f);
      const gg = c.createLinearGradient(x, y, x + w, y + h); gg.addColorStop(0, k.glass); gg.addColorStop(1, '#10161f'); c.fillStyle = gg; c.fillRect(x, y, w, h);
      c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x, y, w * 0.35, h);
      if (curtains[i] && !k.shop) { c.fillStyle = 'rgba(210,200,180,.5)'; c.fillRect(x, y, w, h * (0.3 + (i % 5) * 0.1)); } // 半分閉じたカーテン
      if (!k.curtain && !k.shop) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x - f, y + h + f, w + 2 * f, f); } // 窓台
      if (k.curtain) { c.fillStyle = '#10161f'; c.fillRect(x - f, y + h, w + 2 * f, (H / k.rows) * 0.2); } // スパンドレル
    });
  });
}
function emissiveMap(k, L, W, H, curtains) {
  return makeCanvas(W, H, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    eachCell(k, W, H, (x, y, w, h, i) => {
      if (!(k.shop ? true : L.lit[i])) return;
      const tone = k.shop ? ['#ffd08a', '#ff7ab8', '#7ad8ff', '#ffe9b0'][i % 4] : TONES[L.tone[i]];
      const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, tone); g.addColorStop(1, 'rgba(0,0,0,.55)');
      c.globalAlpha = 0.55 + ((i * 37) % 45) / 100; c.fillStyle = tone; c.fillRect(x, y, w, h); c.globalAlpha *= 0.6; c.fillStyle = g; c.fillRect(x, y, w, h); c.globalAlpha = 1;
      if (curtains[i] && !k.shop) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(i % 2 ? x : x + w * 0.62, y, w * 0.38, h); } // カーテンで暗い部分
    });
  });
}
function normalMap(k, W, H) {
  const hc = makeCanvas(W, H, (c) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, W, H);
    if (k.brick) { c.fillStyle = '#5a5a5a'; const s = H / 64; for (let y = 0; y < H; y += s) { c.fillRect(0, y, W, 1.5); for (let x = ((y / s) % 2 ? 0 : s); x < W; x += s * 2) c.fillRect(x, y, 1.5, s); } }
    eachCell(k, W, H, (x, y, w, h) => { c.fillStyle = '#b8b8b8'; c.fillRect(x - 3, y - 3, w + 6, h + 6); c.fillStyle = '#202020'; c.fillRect(x, y, w, h); });
  });
  const src = hc.getContext('2d').getImageData(0, 0, W, H), out = new ImageData(normalFromHeight(src.data, W, H, k.nrm), W, H);
  return makeCanvas(W, H, (c) => c.putImageData(out, 0, 0));
}

// tier: { tex: 256|512 }。法線マップは 512（HIGH）のときだけ作る
export function getFacadeSet(kind, tier) {
  const key = `${kind}:${tier.tex}`; if (cache.has(key)) return cache.get(key);
  const k = KINDS[kind], W = tier.tex, H = tier.tex, L = windowLayout(k.seed, k.cols, k.rows);
  const r = mulberry(k.seed + 9), curtains = L.lit.map(() => r() < 0.4);
  const set = { map: canvasTexture(colorMap(k, L, W, H, curtains)), emissive: canvasTexture(emissiveMap(k, L, W, H, curtains)), normal: tier.tex >= 512 ? canvasTexture(normalMap(k, W, H), false) : null, su: k.su, sv: k.sv };
  cache.set(key, set); return set;
}
export function disposeFacadeSets() { for (const s of cache.values()) for (const t of [s.map, s.emissive, s.normal]) t?.dispose(); cache.clear(); }
