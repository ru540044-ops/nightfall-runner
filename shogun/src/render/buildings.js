// 建物を置く。塀と石垣は、となりとつながる形を選ぶ
import * as THREE from 'three';
import { SIZE, CENTER } from '../world/map.js';
import { wallParts, gate, tower } from './castle.js';
import { barracks, farm, camp, cart } from './homes.js';
import { keepModel } from './keep.js';
const DIRS = [[1, 0], [0, -1], [-1, 0], [0, 1]]; // 向き k × 90°
export function createBuildings(scene, material, ground) {
  const o = new THREE.Object3D(), pools = {};
  const pool = (name, geometry, max) => {
    const m = new THREE.InstancedMesh(geometry, material, max);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m);
    pools[name] = m;
  };
  for (const [name, base] of [['wall', true], ['fence', false]]) for (const [k, g] of Object.entries(wallParts(base))) pool(name + k, g, k === 'arm' ? 500 : 300);
  pool('gate', gate(), 40); pool('tower', tower(), 60); pool('barracks', barracks(), 40); pool('farm', farm(), 80); pool('camp', camp(), 1); pool('cart', cart(), 6);
  const keeps = [0, 1, 2].map((l) => { const m = new THREE.Mesh(keepModel(l), material); m.position.set(CENTER, 0, CENTER); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); return m; });
  const put = (name, x, y, z, turn = 0) => { const m = pools[name]; if (m.count >= m.instanceMatrix.count) return; o.position.set(x, y, z); o.rotation.set(0, (turn * Math.PI) / 2, 0); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix); };
  let key = '', last = null;
  return {
    pools, keeps,
    update(s) {
      // 荷車は動くので毎回
      pools.cart.count = 0;
      for (const f of s.foes) if (f.kind === 'nidatai') put('cart', f.x + 0.2, ground.y(f.x, f.z), f.z, 1);
      pools.cart.instanceMatrix.needsUpdate = true;
      const k = `${s.version}|${s.level}|${s.camp ? s.camp.x * 99 + s.camp.z : ''}`;
      if (last === s && k === key) return;
      last = s; key = k;
      for (const [n, m] of Object.entries(pools)) if (n !== 'cart') m.count = 0;
      const at = new Map(s.buildings.map((b) => [b.z * SIZE + b.x, b.type])), solid = (t) => t === 'wall' || t === 'fence' || t === 'gate' || t === 'tower';
      for (const b of s.buildings) {
        if (b.type === 'honjin' || b.type === 'moat') continue;
        const y = Math.max(-0.05, ground.y(b.x, b.z)), links = DIRS.map(([dx, dz]) => solid(at.get((b.z + dz) * SIZE + b.x + dx)));
        if (b.type === 'wall' || b.type === 'fence') {
          if (links[0] && links[2] && !links[1] && !links[3]) put(`${b.type}I`, b.x, y, b.z, 0);
          else if (links[1] && links[3] && !links[0] && !links[2]) put(`${b.type}I`, b.x, y, b.z, 1);
          else { put(`${b.type}post`, b.x, y, b.z); links.forEach((l, i) => { if (l) put(`${b.type}arm`, b.x, y, b.z, i); }); }
        } else if (b.type === 'gate') put('gate', b.x, y, b.z, (links[1] || links[3]) && !(links[0] || links[2]) ? 1 : 0);
        else if (b.type === 'barracks') put(b.type, b.x, y, b.z, b.x > CENTER + 3 ? 3 : b.x < CENTER - 3 ? 1 : 0);
        else put(b.type, b.x, y, b.z);
      }
      if (s.camp) put('camp', s.camp.x, ground.y(s.camp.x, s.camp.z), s.camp.z, Math.abs(CENTER - s.camp.x) > Math.abs(CENTER - s.camp.z) ? (s.camp.x > CENTER ? 3 : 1) : s.camp.z > CENTER ? 2 : 0);
      for (const m of Object.values(pools)) m.instanceMatrix.needsUpdate = true;
      keeps.forEach((m, l) => { m.visible = l === s.level; });
    },
  };
}
