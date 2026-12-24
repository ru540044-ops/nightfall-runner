// バスケットのボール 1 個
import { BEND } from '../world/bend.js';
import { pack } from '../world/chunk.js';
import { createMesher } from '../world/jp/mesh.js';
import { layerOf } from '../world/jp/layers.js';

export function createBall(scene, surface) {
  let mesh = null; const make = () => { const M = createMesher(0, 0), R = 0.12, l = layerOf('flat'), p = []; for (let k = 0; k <= 12; k++) { const a = (k / 12) * Math.PI; p.push([Math.max(0.0005, Math.sin(a) * R), -Math.cos(a) * R]); } M.lathe(p, 18, 0xc8622a, l, { flat: false }); const ring = (f) => { const q = []; for (let k = 0; k <= 24; k++) q.push(f((k / 24) * 6.28319)); M.tube(q, 0.0032, 4, 0x2a1a12, l); }, r = R * 1.002; ring((a) => [Math.cos(a) * r, 0, Math.sin(a) * r]); ring((a) => [Math.cos(a) * r, Math.sin(a) * r, 0]); for (const s of [-1, 1]) ring((a) => [s * r * 0.62 , Math.cos(a) * r * 0.784, Math.sin(a) * r * 0.784]); mesh = surface.mesh(pack(M), 0, 0); mesh.matrixAutoUpdate = true; mesh.castShadow = true; mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh); return mesh; };
  return { show(x, y, z, spin) { const m = mesh || make(); m.visible = true; BEND.to(x, y, z, m.position); m.rotation.set(spin, 0.4, 0); }, hide() { if (mesh) mesh.visible = false; }, get mesh() { return mesh; } };
}
