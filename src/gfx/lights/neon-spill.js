import { BufferGeometry, Float32BufferAttribute, CanvasTexture, Mesh, MeshBasicMaterial, AdditiveBlending, Color } from 'three';
import { makeCanvas } from '../tex/canvas-tex.js';

// 看板の前の路面に落ちる光だまり（加算の平たい四角形）。壁際が最も強く、距離と横方向に柔らかく消える。
// 参考実装はシェーダで看板の平均色を引いていたが、ここでは頂点カラーに看板色を持たせて単純化（onBeforeCompile 不要）
export const SPILL_MAX_LEN = 13;

// sign: { x, y, z, nx, nz, w, color }。高い位置の看板は地面を照らさないので null。戻り値は 4 頂点（壁際→先端）
export function spillQuad(sign, len = 9) {
  if (sign.y > 14) return null;
  const L = Math.min(SPILL_MAX_LEN, len), hw = sign.w * 0.9, tx = -sign.nz, tz = sign.nx; // 壁に沿う向き
  const ex = sign.x + sign.nx * L, ez = sign.z + sign.nz * L;
  return {
    len: L, nx: sign.nx, nz: sign.nz,
    v: [[sign.x - tx * hw, sign.z - tz * hw], [sign.x + tx * hw, sign.z + tz * hw], [ex + tx * hw * 0.6, ez + tz * hw * 0.6], [ex - tx * hw * 0.6, ez - tz * hw * 0.6]],
  };
}

// 縦: 0=壁際 → 1=先端、横: 中央が強い。ピクセルごとに計算（64×64 を 1 回だけ）
function spillTexture() {
  const cv = makeCanvas(64, 64, (c, w, h) => {
    const id = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = y / (h - 1), e = Math.abs(x / (w - 1) - 0.5) * 2, f = Math.pow(1 - v, 1.7) * Math.min(1, v * 8 + 0.35) * (1 - e * e) * (1 - e * e);
      const k = (y * w + x) * 4; id.data[k] = id.data[k + 1] = id.data[k + 2] = 255; id.data[k + 3] = Math.max(0, Math.min(255, f * 255));
    }
    c.putImageData(id, 0, 0);
  });
  return new CanvasTexture(cv);
}

// signs: spillQuad を持つ看板配列。HDR 係数 k を頂点カラーに乗せ、夜に opacity を上げる
export function createSpills(scene, signs, k = 1.6) {
  const pos = [], uv = [], col = [], idx = [], c = new Color();
  for (const s of signs) {
    const q = spillQuad(s, s.spill); if (!q) continue;
    const base = pos.length / 3; c.set(s.color);
    q.v.forEach(([x, z], i) => { pos.push(x, 0.06, z); uv.push(i === 0 || i === 3 ? 0 : 1, i < 2 ? 0 : 1); col.push(c.r * k, c.g * k, c.b * k); });
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const tex = spillTexture();
  const mat = new MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh);
  return { mesh, setGlow(nf) { mat.opacity = Math.min(1, nf * 1.1); mesh.visible = nf > 0.02; }, dispose() { g.dispose(); mat.dispose(); tex.dispose(); scene.remove(mesh); } };
}
