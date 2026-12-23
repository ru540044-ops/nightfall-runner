// 未来の街の空: 見回りドローン・敵の頭の上の印・空を走る車と電車・街の真ん中に浮かぶ AI の核。当たり判定は無い（ぶつからない・乗れない）。
import { carAt, clearSky, droneAt } from './future-plan.js';
import { boxGeo, glowMat, markGeo, putYaw } from './future-geo.js';

export const FLY = { drones: 4, cars: { many: 34, few: 14, off: 0 }, train: 7, marks: 8, core: [0, 88, 0] };
const DARK = [0.1, 0.12, 0.15], PALE = [0.62, 0.68, 0.74], CYAN = [0.3, 2.6, 3.4], RED = [4, 0.5, 0.3], WHITE = [3.2, 3.3, 3.6], AMBER = [3.6, 1.7, 0.3];
/** ドローン: 丸みのある胴・4 本の腕と羽の輪・前の目・下の灯り */
export const droneBoxes = () => {
  const l = [[0, 0, 0, 0.42, 0.16, 0.56, PALE], [0, 0.09, -0.04, 0.3, 0.06, 0.36, DARK], [0, -0.09, 0, 0.26, 0.05, 0.34, DARK], [0, 0.01, 0.285, 0.2, 0.07, 0.03, CYAN], [0, -0.12, 0.06, 0.1, 0.03, 0.1, WHITE], [0, 0.05, -0.29, 0.14, 0.03, 0.02, RED]];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * 0.42, z = sz * 0.42; l.push([sx * 0.27, 0.02, sz * 0.31, 0.34, 0.035, 0.05, DARK, -sx * sz * 0.72]); for (let k = 0; k < 8; k++) { const a = k * 0.7854; l.push([x + Math.cos(a) * 0.2, 0.05, z + Math.sin(a) * 0.2, 0.03, 0.045, 0.165, k % 4 === 1 ? CYAN : DARK, -a]); } l.push([x, 0.06, z, 0.36, 0.008, 0.035, PALE, 0.6 * sx], [x, 0.06, z, 0.36, 0.008, 0.035, PALE, 0.6 * sx + 1.57]); }
  return l;
};
/** 空の車（長さ 5.7 m・+z が前）。色は 1 台ごとに後から掛ける */
export const carBoxes = () => {
  const B = [0.9, 0.92, 0.95], K = [0.06, 0.07, 0.09];
  return [[0, 0, 0, 1.9, 0.42, 4.2, B], [0, 0.04, 2.2, 1.5, 0.3, 0.6, B, 0, 0.1], [0, 0.42, -0.2, 1.5, 0.46, 2.1, K], [0, 0.4, 0.98, 1.44, 0.34, 0.6, K, 0, 0.62], [0, 0.66, -0.25, 1.3, 0.05, 1.7, B], [-0.72, 0.02, 2.5, 0.4, 0.08, 0.06, WHITE], [0.72, 0.02, 2.5, 0.4, 0.08, 0.06, WHITE], [0, 0.1, -2.12, 1.6, 0.08, 0.05, RED],
    ...[-1, 1].flatMap((s) => [[s * 1.02, -0.12, 1.3, 0.34, 0.2, 0.95, K], [s * 1.02, -0.12, -1.4, 0.34, 0.2, 0.95, K], [s * 1.02, -0.24, 1.3, 0.24, 0.05, 0.8, CYAN], [s * 1.02, -0.24, -1.4, 0.24, 0.05, 0.8, CYAN], [s * 0.965, 0.04, 0, 0.02, 0.05, 2.9, CYAN]]), [0, 0.3, -2.0, 1.7, 0.05, 0.34, K], [-0.62, 0.1, -4.6, 0.1, 0.05, 4.8, RED], [0.62, 0.1, -4.6, 0.1, 0.05, 4.8, RED], [0, -0.2, 0, 1.1, 0.05, 3.2, CYAN]];   // うしろへ伸びる赤い光
};
/** 空の電車 1 両（長さ 7 m） */
export const trainBoxes = () => {
  const l = [[0, 0, 0, 2.5, 2.2, 6.9, [0.8, 0.84, 0.88]], [0, 1.16, 0, 2.0, 0.16, 6.7, [0.5, 0.55, 0.6]], [0, -1.2, 0, 1.4, 0.24, 6.6, DARK], [0, -1.35, 0, 0.7, 0.08, 6.5, CYAN]];
  for (const s of [-1, 1]) { l.push([s * 1.262, 0.25, 0, 0.02, 0.95, 6.3, [0.08, 0.1, 0.13]], [s * 1.27, -0.55, 0, 0.02, 0.1, 6.8, CYAN]); for (let k = 0; k < 6; k++) if (k !== 3) l.push([s * 1.275, 0.25, -2.6 + k * 1.05, 0.02, 0.66, 0.78, [2.2, 1.9, 1.35]]); } return l;
};
/** AI の核: 面の多い玉と、その下へ落ちる細い光。輪は別に回す */
const ringBoxes = (r, w, n, col) => Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2; return [Math.cos(a) * r, 0, Math.sin(a) * r, w, w * 0.5, (6.3 * r / n) * (k % 6 ? 1.02 : 0.5), k % 6 ? col : [0.3, 0.34, 0.4], -a]; });
const CARS = [[0.75, 0.12, 0.1], [0.12, 0.35, 0.7], [0.85, 0.85, 0.88], [0.9, 0.62, 0.1], [0.1, 0.12, 0.15], [0.1, 0.5, 0.42]];

export function createFutureFly({ three, scene, camera }) {
  const group = new three.Group(), glow = { value: 1 }, mat = glowMat(three, glow); scene.add(group); const at = {}, parts = {};
  const inst = (key, geo, m, cap, col) => { if (parts[key]) return parts[key]; const i = new three.Inst(geo(), m, cap); i.frustumCulled = false; i.castShadow = i.receiveShadow = false; i.count = 0; if (col) i.instanceColor = new three.InstAttr(new Float32Array(cap * 3), 3); group.add(i); return parts[key] = i; };
  const done = (m, n) => { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  let core = null;
  const makeCore = () => {
    const g = new three.Group(), ball = new three.Mesh(new three.Sphere(7, 20, 12), new three.Basic({ color: 0x8fe8ff, fog: false })), rings = [[12, 0.9, 48, CYAN], [17, 0.8, 60, [2.6, 1, 3.6]], [23, 0.7, 72, CYAN]].map(([r, w, n, c]) => { const m = new three.Mesh(boxGeo(three, ringBoxes(r, w, n, c)), glowMat(three, glow, { fog: false })); g.add(m); return m; });
    const beam = new three.Mesh(new three.Cyl(0.9, 3.4, 60, 12, 1, true), new three.Basic({ color: 0x3fc8ff, transparent: true, opacity: 0.14, depthWrite: false, fog: false, blending: 2, side: 2 })); beam.position.y = -34; g.add(ball, beam); for (const m of [ball, beam, ...rings]) m.frustumCulled = false; group.add(g); return core = { g, ball, rings, beam };
  };
  return {
    group, counts: () => Object.fromEntries(Object.entries(parts).map(([k, m]) => [k, m.count])),
    /** s: { t 時刻, night, stage, show, p プレイヤー, marked 印を付ける敵, size(敵) = 背の高さの倍率, boxes 高い建物のある所 } */
    update(s) {
      const { t, night, stage, show, p } = s; glow.value = 0.6 + 1.3 * night;
      if (stage >= 2) {
        const d = inst('drone', () => boxGeo(three, droneBoxes()), mat, FLY.drones), M = d.instanceMatrix.array; for (let k = 0; k < FLY.drones; k++) { const [x, y, z] = droneAt(k, t), [a, , b] = droneAt(k, t + 0.1); putYaw(M, k, p.x + x, p.y + y, p.z + z, Math.atan2(a - x, b - z), 1.15, 1.15, 1.15); } done(d, FLY.drones);
        const m = inst('mark', () => markGeo(three), new three.Basic({ color: 0xff4a2a, transparent: true, opacity: 0.92, depthTest: false, depthWrite: false, fog: false }), FLY.marks), l = s.marked || []; m.renderOrder = 6; let n = 0; for (const a of l) { if (a.dead || a.gone || n >= FLY.marks) continue; const h = s.size(a) * 2.25 + 0.3 + Math.sin(t * 5 + n) * 0.07, far = Math.min(2.4, Math.max(1, Math.hypot(a.p.x - p.x, a.p.z - p.z) / 14)); putYaw(m.instanceMatrix.array, n++, a.p.x, a.p.y + h, a.p.z, t * 2.4, 0.26 * far, 0.3 * far, 0.26 * far); } done(m, n);
      } else for (const k of ['drone', 'mark']) if (parts[k]) parts[k].count = 0;
      const cars = stage >= 4 ? FLY.cars[show] || 0 : 0;
      if (cars) {
        const c = inst('car', () => boxGeo(three, carBoxes()), mat, FLY.cars.many, 1), r = inst('train', () => boxGeo(three, trainBoxes()), mat, FLY.train); let a = 0, b = 0;
        for (let n = 0; n < FLY.train + cars; n++) { carAt(n, t, p.x, p.z, at); const k = Math.min(at.edge, clearSky(s.boxes, at.x, at.z)); if (k <= 0.02) continue; if (at.kind) putYaw(r.instanceMatrix.array, b++, at.x, at.y, at.z, at.yaw, k, k, k); else { c.instanceColor.array.set(CARS[n % CARS.length], a * 3); putYaw(c.instanceMatrix.array, a++, at.x, at.y, at.z, at.yaw, k * 1.25, k * 1.25, k * 1.25); } }
        done(c, a); done(r, b);
      } else for (const k of ['car', 'train']) if (parts[k]) parts[k].count = 0;
      if (stage >= 5 && show !== 'off') {   // 遠くても見えるように、描ける距離まで近づけて小さく描く
        const c = core || makeCore(), e = camera().matrixWorld.elements, dx = FLY.core[0] - e[12], dy = FLY.core[1] - e[13], dz = FLY.core[2] - e[14], d = Math.hypot(dx, dy, dz), k = Math.min(1, 150 / d); c.g.visible = true; c.g.position.set(e[12] + dx * k, e[13] + dy * k, e[14] + dz * k); c.g.scale.setScalar(k * 1.7);
        c.rings.forEach((r, i) => { r.rotation.set(0.5 + i * 0.7 + Math.sin(t * 0.1 + i) * 0.2, t * (0.22 - i * 0.05), i * 0.9); }); c.ball.material.color.setRGB(0.4 + 0.5 * night, 0.95 + 1.2 * night, 1.15 + 1.5 * night); c.ball.rotation.y = t * 0.3; c.beam.material.opacity = 0.05 + 0.15 * night;
      } else if (core) core.g.visible = false;
    },
    dispose() { scene.remove(group); for (const m of Object.values(parts)) { m.geometry.dispose(); m.material.dispose(); m.dispose(); } if (core) for (const m of [core.ball, core.beam, ...core.rings]) { m.geometry.dispose(); m.material.dispose(); } },
  };
}
