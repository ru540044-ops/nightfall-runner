// 箱や円すいを、色つきの 1 つの形にまとめる道具
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const color = new THREE.Color();
export function part(geometry, hex, x = 0, y = 0, z = 0, ry = 0) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  color.set(hex);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set([color.r, color.g, color.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.deleteAttribute('uv');
  return g;
}
export const box = (w, h, d, hex, x, y, z, ry) => part(new THREE.BoxGeometry(w, h, d), hex, x, y, z, ry);
export const cone = (r, h, n, hex, x, y, z, ry) => part(new THREE.ConeGeometry(r, h, n), hex, x, y, z, ry);
export const merge = (parts) => mergeGeometries(parts);
export const material = new THREE.MeshLambertMaterial({ vertexColors: true });
const dummy = new THREE.Object3D();
/** 使い回すインスタンスの入れ物。begin → add … → end */
export function pool(scene, geometry, max, mat = material) {
  const mesh = new THREE.InstancedMesh(geometry, mat, max);
  mesh.frustumCulled = false; mesh.count = 0;
  scene.add(mesh);
  let n = 0;
  return {
    mesh,
    begin() { n = 0; },
    add(x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, tint) {
      if (n >= max) return;
      dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
      mesh.setMatrixAt(n, dummy.matrix);
      if (tint) mesh.setColorAt(n, tint);
      n++;
    },
    end() { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; },
  };
}
