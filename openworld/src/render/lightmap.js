// 街の灯りの地図: 近くの街灯・店・看板・自販機の光を、上から見た 1 枚の絵に重ねておく。地面・壁・人・車は、この絵を読むだけで照らされる。
import * as THREE from 'three';
import { BEND } from '../world/bend.js';
import { U } from './shared.js';

export function createLightmap({ size = 512, span = 384 } = {}) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d', { alpha: false }), tex = new THREE.CanvasTexture(cv); tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; U.uLm.value = tex;
  const blobs = new Map(), blob = (rgb) => { const k = rgb.map((v) => Math.round(v * 7)).join(); if (!blobs.has(k)) { const b = document.createElement('canvas'); b.width = b.height = 64; const g = b.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32), col = k.split(',').map((v) => Math.round((v / 7) * 255)); for (let i = 0; i <= 10; i++) { const t = i / 10, a = Math.sqrt(Math.max(0, 1 / (1 + 9 * t * t) - 0.1) / 0.9); q.addColorStop(t, `rgba(${col[0]},${col[1]},${col[2]},${a.toFixed(3)})`); } g.fillStyle = q; g.fillRect(0, 0, 64, 64); blobs.set(k, b); } return blobs.get(k); };
  const W = {}; let ox = 1e9, oz = 1e9, dirty = true, lift = 0;
  return {
    texture: tex, touch() { dirty = true; },
    /** 看板の色がつきすぎないように、4 割は白に寄せる。lists = 区画ごとの灯り Float32Array [x, z, r, g, b, 半径]… */
    /** up = 高架のホームにいる時、灯りの高さの元を上げる m */
    update(x, z, lists, at = null, up = 0) {
      const g = 48, nx = Math.round(x / g) * g - span / 2, nz = Math.round(z / g) * g - span / 2; if (!dirty && nx === ox && nz === oz && Math.abs(up - lift) < 2) return false; lift = up; ox = nx; oz = nz; dirty = false; const s = size / span;
      c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, size, size); c.globalCompositeOperation = 'lighter';
      for (const a of lists) for (let i = 0; i < a.length; i += 6) { const r = a[i + 5]; BEND.to(a[i], 0, a[i + 1], W); const px = W.x - ox, pz = W.z - oz; if (px < -r || pz < -r || px > span + r || pz > span + r) continue; const m = (a[i + 2] + a[i + 3] + a[i + 4]) / 3; c.drawImage(blob([a[i + 2] * 0.6 + m * 0.4, a[i + 3] * 0.6 + m * 0.4, a[i + 4] * 0.6 + m * 0.4]), (px - r) * s, (pz - r) * s, 2 * r * s, 2 * r * s); }
      tex.needsUpdate = true; U.uLmR.value.set(ox, oz, 1 / span, 0); if (at) { const e = 60, h = BEND.high(at.x, at.z); BEND.to(at.x, 0, at.z, W); const x0 = W.x, z0 = W.z; BEND.to(at.x + e, 0, at.z, W); const sx = (W.y - h) / e; BEND.to(at.x, 0, at.z + e, W); U.uLmH.value.set(x0, z0, sx, (W.y - h) / e); U.uLmR.value.w = h + up; } return true;
    },
  };
}
