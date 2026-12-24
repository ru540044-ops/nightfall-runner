// 回る大きな物: 観覧車と風車の羽根。海の水面もここで置く
import { BEND } from '../world/bend.js';
import { layerOf } from '../world/jp/layers.js';
import { createMesher } from '../world/jp/mesh.js';
import { pack } from '../world/chunk.js';

const G = { gloss: layerOf('gloss'), neon: layerOf('neon'), glass: layerOf('window'), water: layerOf('water') };
function wheel() {   // 半径 19 m。中心が原点、軸は z
  const M = createMesher(0, 0).at(0, 0, 0), R = 19, n = 24, C = [0xe8301c, 0xf2b01c, 0x18a0a8, 0xf4f0e6], at = (k, r, z) => { const a = (k / n) * 6.28319; return [Math.cos(a) * r, Math.sin(a) * r, z]; };
  for (const z of [-1.5, 1.5]) for (let k = 0; k < n; k++) { M.tube([at(k, R, z), at(k + 1, R, z)], 0.16, 6, 0xf4f0e6, G.gloss, { cap: [0, 0] }).tube([at(k, R * 0.72, z), at(k + 1, R * 0.72, z)], 0.09, 5, 0xf4f0e6, G.gloss, { cap: [0, 0] }); if (k % 2 === 0) M.tube([[0, 0, z], at(k, R, z)], 0.1, 5, 0xe6e2d6, G.gloss, { cap: [0, 0] }); for (const q of [0.25, 0.75]) M.box(...at(k + q, R + 0.02, z * 1.12), 0.34, 0.34, 0.2, C[k % 4], G.neon); if (k % 2 === 0) for (const r of [0.3, 0.5, 0.88]) M.box(...at(k, R * r, z * 1.08), 0.26, 0.26, 0.16, C[(k / 2) % 4], G.neon); }
  for (let k = 0; k < n; k += 2) M.tube([at(k, R, -1.5), at(k, R, 1.5)], 0.08, 5, 0xe6e2d6, G.gloss, { cap: [0, 0] }); return M.tube([[0, 0, -3], [0, 0, 3]], 0.7, 12, 0xe8301c, G.gloss);
}
const cabin = (c) => createMesher(0, 0).at(0, 0, 0).box(0, -1.7, 0, 1.9, 0.9, 2.1, c, G.gloss).box(0, -0.35, 0, 2.1, 0.14, 2.3, c, G.gloss).box(0, -1, 0, 1.76, 1.2, 1.96, 0x9fc0cc, G.glass).tube([[0, -0.3, 0], [0, 0.1, 0]], 0.08, 6, 0xf4f0e6, G.gloss);
function blades() { const M = createMesher(0, 0).at(0, 0, 0).tube([[-0.9, 0, 0], [0.9, 0, 0]], 1.1, 10, 0xeef0f0, G.gloss); for (let k = 0; k < 3; k++) { const a = (k / 3) * 6.28319, s = Math.sin(a), c = Math.cos(a), p = (r, w, x) => [x, c * r - s * w, s * r + c * w]; const f = [p(1, -0.6, 0.2), p(1, 0.6, 0.2), p(21, 0.1, 0.2), p(21, -0.25, 0.2)]; M.quad(f, [[0, 0], [1, 0], [1, 1], [0, 1]], 0xf4f6f6, G.gloss).quad([f[1], f[0], f[3], f[2]], [[0, 0], [1, 0], [1, 1], [0, 1]], 0xf4f6f6, G.gloss); } return M; }
export function createSpins(scene, surface, { spins = [], ocean = null } = {}) {
  const all = [], made = {}, put = (key, make, x, y, z) => { const m = surface.mesh((made[key] ||= pack(make())), 0, 0); m.matrixAutoUpdate = true; BEND.to(x, y, z, m.position); m.rotation.order = 'YXZ'; m.rotation.y = BEND.yaw(x, y, z, 0); scene.add(m); all.push(m); return m; }, turns = [];
  for (const s of spins) if (s.kind === 'wheel') { const w = put('wheel', wheel, s.x, s.y, s.z); w.castShadow = false; const cabs = Array.from({ length: 12 }, (_, k) => put('cab' + (k % 4), () => cabin([0xe8301c, 0xf2b01c, 0x18a0a8, 0x5a7ab8][k % 4]), 0, 0, 0)); turns.push((t) => { const a = t * 0.075; w.rotation.z = a; cabs.forEach((c, k) => { const q = a + (k / 12) * 6.28319; const p = w.position, r = w.rotation.y; c.position.set(p.x + Math.cos(q) * 19 * Math.cos(r), p.y + Math.sin(q) * 19, p.z - Math.cos(q) * 19 * Math.sin(r)); c.rotation.y = r; }); }); } else { const m = put('blades', blades, s.x, s.y, s.z), p = s.x * 0.37 + s.z; turns.push((t) => { m.rotation.x = t * 0.8 + p; }); }
  const wheelCabs = all.slice(1); let sea = null; if (ocean) { sea = put('sea', () => createMesher(0, 0).at(0, 0, 0).box(-3240, -0.1, 0, 7000, 0.2, 12000, 0x2f6a86, G.water, null, null, 0b111011), ocean.x1, ocean.y, 0); sea.castShadow = false; sea.rotation.y = 0; }
  return { /** 乗っているゴンドラをかくす（中から見えるように）。-1 で元にもどす */ ride(k) { wheelCabs.forEach((c, i) => { if (i < 12) c.visible = i !== k; }); }, update(t) { for (const f of turns) f(t); }, sea, dispose() { for (const m of all) { scene.remove(m); m.geometry.dispose(); } } };
}
