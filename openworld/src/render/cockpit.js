// 運転席の景色を置く係: 自分の目で運転している時だけ、車の中とハンドルを車に合わせて動かす
import { BEND } from '../world/bend.js';
import { cockpit, steering, wheelOf } from '../cars/cockpit.js';
import { pack } from '../world/chunk.js';
import { createKit } from '../world/home/kit.js';
import { createMesher } from '../world/jp/mesh.js';

export function createCockpit(scene, surface) {
  let now = '', room = null, wheel = null, at = null; const make = (f) => { const M = createMesher(0, 0); M.at(0, 0, 0); f(createKit(M, M, { wood: 0x6a4830, dark: 0x1c1f24 }, () => 0.5)); const m = surface.mesh(pack(M), 0, 0); m.matrixAutoUpdate = true; m.castShadow = false; m.frustumCulled = false; scene.add(m); return m; };
  const drop = () => { for (const m of [room, wheel]) if (m) { scene.remove(m); m.geometry.dispose(); } room = wheel = null; now = ''; };
  return {
    /** r = 乗っている車（null = しまう）。side = 運転席の側 */
    update(r, side) {
      if (!r || r.model.bike || !r.model.cab) { if (now) drop(); return; } const key = r.kind + side; if (key !== now) { drop(); now = key; room = make((K) => cockpit(K, r.model, r.kind, side)); wheel = make(steering); room.add(wheel); at = wheelOf(r.model, side); wheel.position.set(at[0], at[1], at[2]); wheel.rotation.order = 'YXZ'; }
      const y = r.y || 0, t = BEND.tilt(r.x, y, r.z, r.yaw), tp = t[0], tr = t[1]; BEND.to(r.x, y, r.z, room.position); room.rotation.set((r.pitch || 0) + tp, BEND.yaw(r.x, y, r.z, r.yaw), tr, 'YXZ'); wheel.rotation.set(-at[3], 0, -(r.steer || 0) * 5.5);
    }, get on() { return !!now; },
  };
}
