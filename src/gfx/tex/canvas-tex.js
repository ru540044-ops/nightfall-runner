import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { mulberry } from './window-layout.js';

// Canvas テクスチャ生成の共通部（ブラウザ専用の関数のみ。import 時に DOM は触らない）
export { mulberry };
export function makeCanvas(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h); return cv;
}
export function canvasTexture(cv, srgb = true) {
  const t = new CanvasTexture(cv); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = SRGBColorSpace; t.needsUpdate = true; return t;
}
export function addNoise(c, w, h, amt, seed, size = 2) {
  const r = mulberry(seed);
  for (let i = 0; i < (w * h) / (size * size) / 3; i++) { const v = Math.floor(r() * 255); c.fillStyle = `rgba(${v},${v},${v},${amt})`; c.fillRect(r() * w, r() * h, size, size); }
}
