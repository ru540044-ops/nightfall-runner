// 動かない大きな飾り（お祭りの屋台など）を、1 つの形にまとめて置く。道の曲がりと坂にも合わせる（1 回の描画）
import { pack } from '../world/chunk.js';
import { bendPack } from '../world/bend-mesh.js';
import { createKit } from '../world/home/kit.js';
import { createMesher } from '../world/jp/mesh.js';

export function createStill(scene, surface) {
  let mesh = null; const S = {
    /** list = [[形の関数, x, y, z, 向き, 大きさ [横, たて, 奥]（省ける）]…]。(cx, cz) = まん中 */
    show(list, cx, cz) { S.hide(); const M = createMesher(cx, cz), K = createKit(M, M, { wood: 0x6a4830, dark: 0x1c1f24 }, () => 0.5); for (const [f, x, y, z, yaw = 0] of list) { M.at(x, y, z, yaw); f(K); } mesh = surface.mesh(bendPack(pack(M), cx, cz), cx, cz); mesh.layers.enable(1); scene.add(mesh); },
    hide() { if (!mesh) return; scene.remove(mesh); mesh.geometry.dispose(); mesh = null; }, get on() { return !!mesh; }, set visible(v) { if (mesh) mesh.visible = v; },
  }; return S;
}
