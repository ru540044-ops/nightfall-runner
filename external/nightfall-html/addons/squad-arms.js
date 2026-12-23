// 兵隊の武器の形。手で持つ所が原点、+y = 先、銃と弓は +z / +y が先になるように、squad-pose.js の向きに合わせる（銃: 構えると +y が前）。
import { P2 } from './weapon-forge.js';

const heater = (k = 1, dy = 0) => [[-0.23, 0.27], [-0.12, 0.3], [0, 0.31], [0.12, 0.3], [0.23, 0.27], [0.235, 0.08], [0.2, -0.12], [0.12, -0.29], [0, -0.42], [-0.12, -0.29], [-0.2, -0.12], [-0.235, 0.08]].map(([x, y]) => [x * k, y * k + dy]);
/** 反った板（盾の面）。z は外側が +、左右へ行くほど後ろへ下がる */
function curved(f, mat, out, z, t, shade = 1) {
  const c = [0, 0], Z = ([x]) => z - x * x * 1.15, n = out.length; for (let i = 0; i < n; i++) { const a = out[i], b = out[(i + 1) % n], h = (p, k) => [p[0] * k, p[1] * k]; for (const [k0, k1] of [[0, 0.5], [0.5, 1]]) { const A = h(a, k0), B = h(b, k0), C = h(b, k1), D = h(a, k1), q = (p, s) => [p[0], p[1], Z(p) + s]; if (k0) { f.quad(mat, q(B, 0), q(A, 0), q(D, 0), q(C, 0), shade); f.quad(mat, q(A, -t), q(B, -t), q(C, -t), q(D, -t), shade * 0.5); } else { f.tri(mat, q(c, 0), q(D, 0), q(C, 0), shade); f.tri(mat, q(c, -t), q(C, -t), q(D, -t), shade * 0.5); } } f.quad(mat, [...b, Z(b) - t], [...a, Z(a) - t], [...a, Z(a)], [...b, Z(b)], shade); }
}
export const ARMS_OF = {
  sword(f, lo, shield) {
    f.at([0, 0, 0], [0, Math.PI / 2, 0], () => {   // 刃は前後を向く
      f.grip('leather|arm', -0.1, 0.06, 0.017, { turns: lo ? 1 : 4, seg: lo ? 4 : 6 }); f.ball('brass|arm', [0, -0.125, 0], 0.027, { seg: lo ? 4 : 8, rows: lo ? 2 : 4 }); f.box('brass|arm', [0, 0.075, 0], [0.2, 0.024, 0.026], { b: lo ? 0.001 : 0.006 }); if (!lo) for (const s of [-1, 1]) f.ball('brass|arm', [s * 0.105, 0.075, 0], 0.017, { seg: 6, rows: 3 });
      f.blade('steel|arm', { y0: 0.085, len: 0.8, w: (u) => 0.058 - u * 0.018, t: () => 0.011, tip: 0.16, n: lo ? 3 : 9, fuller: 0.5 });
    });
    shield((g) => { curved(g, 'steel|foreL', heater(1.05), 0.05, 0.016, 1.05); curved(g, 'cloth|foreL', heater(0.95), 0.056, 0.004); if (lo) { g.box('linen|foreL', [0, 0.02, 0.062], [0.06, 0.5, 0.004], { b: 0.001 }); return; } for (const [w, h, y] of [[0.055, 0.6, -0.04], [0.36, 0.055, 0.08]]) for (const s of [-1, 1]) { const x = w > h ? s * w * 0.25 : s * w * 0.25; g.box('linen|foreL', [x, y, 0.062 - x * x * 1.15], [w / 2, h, 0.005], { b: 0.001, rot: [0, s * Math.atan(Math.abs(x) * 2.3), 0] }); } g.ball('brass|foreL', [0, 0.08, 0.06], 0.05, { k: [1, 1, 0.6], seg: 10, rows: 4 }); for (let i = 0; i < 12; i++) { const [x, y] = heater(0.99)[i]; g.box('brass|foreL', [x, y, 0.056 - x * x * 1.15], [0.014, 0.014, 0.012], { b: 0.001, rot: [0, 0, 0.78] }); } });
  },
  spear(f, lo) {
    const S = lo ? 5 : 9; f.lathe('wood|arm', [[0.012, -0.95, 0.8], [0.0175, -0.93, 1.1], [0.018, 0], [0.0165, 1.5, 1.05], [0.014, 1.52]], { seg: S }); f.lathe('iron|arm', [[0.004, -1.02, 1.2], [0.02, -0.94, 1], [0.0195, -0.88, 1.2]], { seg: S }); if (!lo) f.grip('leather|arm', -0.12, 0.14, 0.0205, { turns: 5, seg: 7, k: 0.08 });
    f.lathe('steel|arm', [[0.0185, 1.44, 1.2], [0.022, 1.46, 1], [0.012, 1.6, 1]], { seg: S }); f.at([0, 0, 0], [0, Math.PI / 2, 0], () => f.blade('steel|arm', { y0: 1.56, len: 0.27, w: (u) => 0.03 + 0.075 * Math.sin(Math.PI * Math.min(1, u * 1.25 + 0.12)) * (1 - u * 0.5), t: () => 0.014, tip: 0.45, n: lo ? 3 : 8, fuller: -0.5 })); f.lathe('cloth|arm', [[0.05, 1.33, 0.7], [0.042, 1.38, 1], [0.028, 1.42, 1.2], [0.02, 1.44, 1]], { seg: lo ? 5 : 11, cap: [1, 0] });
  },
  bow(f, lo) {
    const n = lo ? 4 : 9; for (const s of [-1, 1]) f.tube('wood|arm', Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [0, s * (0.05 + u * 0.6), 0.012 + 0.05 * Math.sin(u * Math.PI * 0.8) - 0.2 * u ** 2.2 + (u > 0.85 ? (u - 0.85) * 0.16 : 0)]; }), (u) => 0.0165 - u * 0.0095, { seg: lo ? 4 : 7, flat: 0.75 }); f.grip('leather|arm', -0.07, 0.07, 0.019, { turns: lo ? 1 : 4, seg: lo ? 4 : 7 });
    for (const s of [-1, 1]) f.tube('string|string', [[0, s * 0.63, -0.17], [0, 0, -0.17]], 0.0022, { seg: 3, cap: [0, 0] }); if (lo) return;
    f.at([0.012, 0.02, 0], [Math.PI / 2, 0, 0], () => { f.rod('wood|arrow', -0.17, 0.5, 0.0042, { seg: 5 }); f.lathe('steel|arrow', [[0.005, 0.49], [0.012, 0.505, 1.2], [0.001, 0.56, 1.3]], { seg: 4 }); for (let i = 0; i < 3; i++) f.at([0, -0.1, 0], [0, (i / 3) * P2, 0], () => f.box('linen|arrow', [0.013, 0, 0], [0.024, 0.1, 0.0015], { b: 0.0004 })); });
  },
  gun(f, lo) {   // 上 = -z（構えると上を向く）
    const S = lo ? 5 : 10; f.slab('wood|arm', [[-0.035, -0.34], [0.075, -0.33], [0.06, -0.2], [0.028, -0.06], [0.03, 0.12], [0.02, 0.62], [-0.012, 0.62], [-0.014, 0.05], [-0.012, -0.05], [-0.03, -0.18]], 0.044, { b: lo ? 0.001 : 0.01, rot: [0, -Math.PI / 2, 0] }); f.lathe('iron|arm', [[0.016, 0.02, 1.2], [0.0155, 0.3], [0.013, 0.98], [0.016, 0.985, 1.3], [0.0155, 1.0, 1.2], [0.008, 0.998, 0.2]], { seg: S, z: -0.024 }); f.box('brass|arm', [0, -0.335, 0.02], [0.046, 0.014, 0.108], { b: lo ? 0.001 : 0.004 }); if (lo) return;
    for (const y of [0.26, 0.45, 0.6]) f.lathe('brass|arm', [[0.022, y - 0.012, 1], [0.025, y - 0.008, 1.2], [0.025, y + 0.008, 1.2], [0.022, y + 0.012, 1]], { seg: 10, sz: 1.35, z: -0.006, cap: [0, 0] }); f.box('steel|arm', [-0.024, 0.02, -0.012], [0.008, 0.13, 0.03], { b: 0.003 }); f.tube('steel|arm', [[-0.03, -0.02, -0.01], [-0.032, -0.045, -0.04], [-0.03, -0.02, -0.062], [-0.028, 0.012, -0.055]], 0.006, { seg: 6 }); f.ring('brass|arm', [0, -0.005, 0.045], 0.026, 0.0035, { rot: [0, Math.PI / 2, 0], seg: 12, tube: 5 }); f.at([0, 1.0, 0.004], [0, Math.PI / 2, 0], () => f.blade('steel|arm', { y0: 0, len: 0.3, w: (u) => 0.024 * (1 - u * 0.4), t: () => 0.009, tip: 0.4, n: 5, fuller: -0.3 }));
  },
};
