import { BoxGeometry, InstancedMesh, MeshBasicMaterial, Object3D } from 'three';
import { BATTERIES } from './layout.js';
import { BATTERY } from '../config/systems.js';
import { bus } from '../core/events.js';
import { game } from '../core/state.js';

// バッテリーパーツ（InstancedMesh 1 本）
export function createPickups(scene) {
  const mesh = new InstancedMesh(new BoxGeometry(0.28, 0.55, 0.28), new MeshBasicMaterial({ color: 0xffd23a }), BATTERIES.length);
  mesh.frustumCulled = false;
  const o = new Object3D(), got = BATTERIES.map(() => false);
  scene.add(mesh);
  function draw(t) {
    BATTERIES.forEach((b, i) => {
      o.position.set(b[0], b[1] + 0.9 + Math.sin(t * 2 + i) * 0.1, b[2]); o.rotation.y = t * 1.5 + i;
      o.scale.setScalar(got[i] ? 0 : 1); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  draw(0);
  return {
    // セーブ復元: 取得済みの番号を消す（イベントは出さない）
    restore(list) { list.forEach((i) => { got[i] = true; }); },
    update(t, p) {
      draw(t);
      BATTERIES.forEach((b, i) => {
        if (got[i] || Math.abs(p.y - b[1]) > 2.5 || Math.hypot(p.x - b[0], p.z - b[2]) > BATTERY.radius) return;
        got[i] = true; game.batteries++;
        bus.emit('pickup', { count: game.batteries, total: BATTERY.total, index: i, item: 'battery' });
      });
    },
  };
}
