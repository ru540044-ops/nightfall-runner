// 部屋の中に、あとから 1 つだけ置く小物（機内食など）
import { pack } from '../world/chunk.js';
import { createKit } from '../world/home/kit.js';
import { createMesher } from '../world/jp/mesh.js';

export function createProp(scene, surface) {
  let mesh = null; const P = {
    /** make(K) で形を作り、(x, y, z) に置く */
    show(make, x, y, z, yaw = 0) { P.hide(); const M = createMesher(x, z); M.at(x, y, z, yaw); make(createKit(M, M, { wood: 0x6a4830, dark: 0x1c1f24 }, () => 0.5)); mesh = surface.mesh(pack(M), x, z); mesh.layers.set(1); scene.add(mesh); },
    hide() { if (!mesh) return; scene.remove(mesh); mesh.geometry.dispose(); mesh = null; }, get on() { return !!mesh; },
  }; return P;
}
