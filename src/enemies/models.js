import { BoxGeometry, Color, Float32BufferAttribute, MeshLambertMaterial, MeshBasicMaterial } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ENEMIES } from '../config/enemies.js';

// 人型を 1 ジオメトリ（頂点カラー）に統合 → 敵 1 体 = 1 ドローコール
function part(w, h, d, x, y, z, hex) {
  const g = new BoxGeometry(w, h, d); g.deleteAttribute('uv'); g.translate(x, y, z);
  const c = new Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new Float32BufferAttribute(a, 3));
  return g;
}
export function buildHumanoid(type) {
  const [cloth, pants, skin] = ENEMIES[type].color, s = ENEMIES[type].scale, parts = [];
  parts.push(part(0.2, 0.8, 0.24, -0.13, 0.4, 0, pants), part(0.2, 0.8, 0.24, 0.13, 0.4, 0, pants));
  parts.push(part(0.56, 0.7, 0.3, 0, 1.15, 0, cloth));
  parts.push(part(0.15, 0.15, 0.7, -0.38, 1.3, 0.3, skin), part(0.15, 0.15, 0.7, 0.38, 1.3, 0.3, skin));
  parts.push(part(0.3, 0.3, 0.3, 0, 1.68, 0.04, skin));
  const g = mergeGeometries(parts, false); parts.forEach((q) => q.dispose());
  g.scale(s, s, s);
  return g;
}
export const eyeGeometry = (() => {
  const a = part(0.07, 0.05, 0.03, -0.07, 1.7, 0.2, 0xff2a1a), b = part(0.07, 0.05, 0.03, 0.07, 1.7, 0.2, 0xff2a1a);
  const g = mergeGeometries([a, b], false); g.deleteAttribute('color'); return g;
})();
export const bodyMaterial = new MeshLambertMaterial({ vertexColors: true });
export const eyeMaterial = new MeshBasicMaterial({ color: 0xff2a1a });
eyeMaterial.color.setRGB(3.2, 0.25, 0.12); // HDR: 夜に Bloom で光る
