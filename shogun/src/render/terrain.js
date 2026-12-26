// 地面（1 枚の板にマスの色）と、森・岩山
import * as THREE from 'three';
import { SIZE, FOREST, ROCK } from '../world/map.js';
import { pool } from './geo.js';
import { treeModel, rockModel } from './models.js';
const COLORS = ['#6d8a45', '#47693a', '#8b8674', '#3f7fa0'];
export function createTerrain(scene) {
  const g = new THREE.PlaneGeometry(SIZE, SIZE, SIZE, SIZE).rotateX(-Math.PI / 2).toNonIndexed();
  g.translate(SIZE / 2 - 0.5, 0, SIZE / 2 - 0.5);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  const ground = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  const under = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#3f5232' }));
  under.position.set(SIZE / 2, -0.05, SIZE / 2);
  scene.add(under, ground);
  const trees = pool(scene, treeModel(), SIZE * SIZE), rocks = pool(scene, rockModel(), 300);
  const color = new THREE.Color();
  let version = -1, map = null;
  return (s) => {
    if (s.map === map && s.map.version === version) return;
    map = s.map; version = s.map.version;
    const pos = g.attributes.position, col = g.attributes.color;
    for (let i = 0; i < pos.count; i += 6) {
      let cx = 0, cz = 0;
      for (let k = 0; k < 6; k++) { cx += pos.getX(i + k) / 6; cz += pos.getZ(i + k) / 6; }
      const x = Math.round(cx), z = Math.round(cz);
      color.set(COLORS[s.map.tiles[z * SIZE + x]]).multiplyScalar((x + z) % 2 ? 1 : 0.94);
      for (let k = 0; k < 6; k++) col.setXYZ(i + k, color.r, color.g, color.b);
    }
    col.needsUpdate = true;
    trees.begin(); rocks.begin();
    for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
      const t = s.map.tiles[z * SIZE + x], v = 0.8 + ((x * 7 + z * 13) % 5) * 0.09;
      if (t === FOREST) trees.add(x, 0, z, x * 3 + z, v, v, v);
      if (t === ROCK) rocks.add(x, 0, z, x + z * 2, v, v, v);
    }
    trees.end(); rocks.end();
  };
}
