// 兵隊の装備の形（かぶと・鎧・盾・武器）。体の採寸（squad-fit.js）に合わせて組み立て、1 つの形にまとめる。
// 部品の名前は「材質|付く所」。付く所ごとに、体のどこと一緒に動くかの重みを付ける。lo = 遠くの人用の軽い形。
import { Forge, HP } from './weapon-forge.js';
import { torsoRings, TURN } from './squad-fit.js';
import { POSES, limbs, blendPose, unbendArm } from './squad-pose.js';
import { ARMS_OF } from './squad-arms.js';

/** 材質: [赤, 緑, 青（光の強さ）, 金属, ざらつき, 隊の色で染める] */
export const STUFF = {
  steel: [0.4, 0.4, 0.405, 1, 0.47, 0], iron: [0.17, 0.165, 0.165, 0.95, 0.5, 0], brass: [0.7, 0.46, 0.16, 1, 0.34, 0], leather: [0.12, 0.062, 0.03, 0, 0.66, 0], dark: [0.022, 0.021, 0.024, 0, 0.78, 0], wood: [0.17, 0.085, 0.036, 0, 0.6, 0],
  cloth: [1, 1, 1, 0, 0.92, 1], linen: [0.62, 0.56, 0.44, 0, 0.9, 0], string: [0.6, 0.56, 0.46, 0, 0.8, 0], skin: [0.5, 0.29, 0.19, 0, 0.62, 0], hair: [0.03, 0.02, 0.014, 0, 0.7, 0], pants: [0.035, 0.03, 0.026, 0, 0.92, 0],
};
const mixP = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** 頭のまわりを包む輪。prof = [[高さ（まゆ = 0、頭のてっぺん = 1）, 広がり]…] */
function around(f, mat, m, prof, { seg = 16, off = 0.014, z = 0, from = 0, to = 1, shade = 1, cap = [0, 1] } = {}) {
  const { c, r, brow, top } = m.head, full = to - from >= 1; f.loft(mat, prof.map(([u, k]) => Array.from({ length: seg + (full ? 0 : 1) }, (_, j) => { const a = (from + (j / seg) * (to - from)) * TURN; return [c[0] + Math.sin(a) * (r[0] + off) * k, brow + (top + 0.012 - brow) * u, c[2] + z + Math.cos(a) * (r[2] + off) * k]; })), { open: !full, cap: full ? cap : [0, 0], shade });
}
const dome = [[0.0, 1.02], [0.35, 1.02], [0.65, 0.9], [0.88, 0.62], [1.06, 0.12]];
const helms = {
  sword(f, m, lo) {
    around(f, 'steel|head', m, lo ? [[-0.1, 1.05], [0.6, 0.94], [1.1, 0.12]] : [[-0.12, 1.06], ...dome], { seg: lo ? 8 : 18, off: 0.018 }); const { c, r, brow, top } = m.head, z = c[2] + r[2] + 0.018;
    f.loft('steel|head', [[0, 1], [-0.07, 1.06], [-0.15, 1.24]].map(([y, k]) => Array.from({ length: lo ? 6 : 13 }, (_, j) => { const a = (0.2 + (j / (lo ? 5 : 12)) * 0.6) * TURN; return [Math.sin(a) * (r[0] + 0.02) * k, brow + y, c[2] + Math.cos(a) * (r[2] + 0.02) * k]; })), { open: true, cap: [0, 0], shade: 0.85 });
    f.box('steel|head', [0, brow - 0.045, z], [0.017, 0.11, 0.014], { b: lo ? 0.001 : 0.004 }); if (!lo) around(f, 'brass|head', m, [[-0.12, 1.09], [-0.1, 1.12], [0.1, 1.12], [0.12, 1.06]], { seg: 18, off: 0.019, cap: [0, 0] });
    const n = lo ? 4 : 9; f.loft('cloth|head', Array.from({ length: n }, (_, i) => { const a = -0.55 + (i / (n - 1)) * 2.5, R = r[2] + 0.02, y = brow + 0.01 + Math.cos(a) * (top - brow + 0.012), zz = c[2] - Math.sin(a) * R, h = 0.035 + 0.05 * Math.sin((i / (n - 1)) * Math.PI), N = [Math.cos(a) * 0.9, -Math.sin(a)]; return [[0.013, y, zz], [0.02, y + N[0] * h, zz + N[1] * h], [-0.02, y + N[0] * h, zz + N[1] * h], [-0.013, y, zz]]; }), { shade: (i, j) => (j === 1 ? 1.25 : 0.8) });
  },
  spear(f, m, lo) {
    around(f, 'iron|head', m, lo ? [[0.02, 1.78], [0.06, 1.08], [0.7, 0.9], [1.12, 0.1]] : [[-0.1, 1.86], [-0.05, 1.88], [0.12, 1.1], [0.2, 1.06], [0.62, 0.95], [0.9, 0.62], [1.12, 0.12]], { seg: lo ? 8 : 20, shade: (i) => [1.3, 0.8, 1.15, 1, 1.05, 1.1][i] ?? 1 });
    if (lo) return; around(f, 'leather|head', m, [[0.1, 1.12], [0.16, 1.14], [0.28, 1.12], [0.3, 1.07]], { seg: 20, cap: [0, 0] }); const { c, r, brow } = m.head; for (const s of [-1, 1]) f.tube('leather|head', [[s * (r[0] + 0.012), brow, c[2] - 0.01], [s * (r[0] + 0.004), brow - 0.08, c[2]], [s * 0.05, brow - 0.15, c[2] + 0.04]], 0.007, { seg: 5, flat: 0.4 });
  },
  bow(f, m, lo) {   // 頭巾: 顔の所だけ開いている
    const { c, r, brow, top } = m.head, n = lo ? 7 : 15, rows = [[-0.25, 1.42, 0], [-0.17, 1.24, 0.012], [-0.1, 1.14, 0.03], [-0.02, 1.16, 0.035], [0.05, 1.12, 0.03], [top - brow - 0.01, 0.86, 0], [top - brow + 0.03, 0.4, -0.03], [top - brow + 0.036, 0.02, -0.05]].filter((_, i) => !lo || i % 2 === 0);
    for (const [k, sh] of lo ? [[1, 1]] : [[1, 1], [0.93, 0.35]]) f.loft('cloth|head', rows.map(([y, w, z], i) => Array.from({ length: n }, (_, j) => { const open = i > rows.length - 3 ? 0.02 : 0.15, a = (open + (j / (n - 1)) * (1 - open * 2)) * TURN; return [Math.sin(a) * (r[0] + 0.024) * w * k, brow + y, c[2] - 0.006 + z + Math.cos(a) * (r[2] + 0.022) * w * k]; })), { open: true, cap: [0, 0], shade: (i, j) => sh * (j === 0 || j === n - 2 ? 1.3 : 0.95) });
  },
  gun(f, m, lo) {   // つばの広い帽子と羽根
    const brim = (k) => [[0.16, 1.05], [0.1, 1.9 * k], [0.16, 1.95 * k], [0.22, 1.1], [0.85, 0.98], [1.2, 0.86], [1.24, 0.6], [1.2, 0.05]]; around(f, 'dark|head', m, lo ? [[0.1, 1.9], [0.24, 1.05], [1.2, 0.8], [1.2, 0.05]] : brim(1), { seg: lo ? 8 : 20, shade: (i) => [0.7, 1.8, 1.2, 1.1, 1.2, 1.5, 1][i] ?? 1 }); if (lo) return;
    around(f, 'linen|head', m, [[0.24, 1.1], [0.27, 1.13], [0.46, 1.1], [0.48, 1.05]], { seg: 20, cap: [0, 0] }); const { r, brow, c } = m.head; f.tube('cloth|feather', [[r[0] + 0.02, brow + 0.05, c[2] + 0.04], [r[0] + 0.05, brow + 0.14, c[2] - 0.03], [r[0] + 0.04, brow + 0.19, c[2] - 0.13], [r[0], brow + 0.15, c[2] - 0.24]], (u) => 0.006 + 0.026 * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.08)), { seg: 6, flat: 0.35 });
  },
};
const chest = (d, m, o) => torsoRings(d, { y0: m.hip[1] + 0.13, y1: m.neck[1] - 0.05, maxX: m.arms.L.S[0] * 0.93, ...o });
const skirt = (f, mat, d, m, lo, len, k, off = 0.016) => f.loft(`${mat}|skirt`, torsoRings(d, { y0: m.hip[1] - len, y1: m.hip[1] + 0.15, rows: lo ? 3 : 6, seg: lo ? 8 : 18, off, flare: (u) => 1 + (1 - u) * k }), { cap: [0, 0], shade: (i, j) => (j % 3 === 0 ? 0.78 : 1.02) * (i === 0 ? 0.9 : 1) });
function belt(f, d, m, lo) { const y = m.hip[1] + 0.115; f.loft('leather|torso', torsoRings(d, { y0: y, y1: y + 0.05, rows: 2, seg: lo ? 8 : 18, off: 0.026 }), { cap: [0, 0], shade: 1.1 }); if (!lo) { const z = torsoRings(d, { y0: y, y1: y + 0.05, rows: 2, seg: 18, off: 0.03 })[0][0][2]; f.box('brass|torso', [0, y + 0.025, z], [0.055, 0.052, 0.012], { b: 0.004 }); f.box('leather|torso', [0.15, y - 0.05, z - 0.075], [0.09, 0.11, 0.05], { b: 0.012, rot: [0, 0.7, 0] }); } }
function bracer(f, mat, m, lo, r = 0.047) { for (const [g, a] of [['foreR', m.arms.R], ['foreL', m.arms.L]]) { const q = (t) => mixP(a.E, a.H, t); f.tube(`${mat}|${g}`, lo ? [q(0.2), q(0.8)] : [q(0.18), q(0.22), q(0.5), q(0.74), q(0.8)], (u) => (lo ? r : r * (1.18 - u * 0.34) + (u < 0.08 || u > 0.92 ? 0.004 : 0)), { seg: lo ? 5 : 10, shade: (i) => (i % 3 ? 1 : 1.3), cap: [0, 0] }); } }
function pads(f, mat, m, lo, k = 1) { for (const s of [-1, 1]) { const S = m.arms.L.S, g = s < 0 ? 'padR' : 'padL'; for (let i = 0; i < (lo ? 1 : 2); i++) f.at([s * (S[0] + 0.012 + i * 0.012), S[1] + 0.005 - i * 0.045, S[2]], [0, 0, -s * (0.45 + i * 0.22)], () => f.lathe(`${mat}|${g}`, [[0.094 * k - i * 0.006, -0.03, 1.25], [0.096 * k - i * 0.006, -0.02, 1], [0.08 * k, 0.03, 1], [0.045 * k, 0.062, 1.05], [0.002, 0.074, 1.1]], { seg: lo ? 5 : 10, sz: 1.05, cap: [0, 0] })); } }
const strap = (f, d, m, side, lo) => { const R = torsoRings(d, { y0: m.hip[1] + 0.14, y1: m.neck[1] - 0.07, rows: 7, seg: 24, off: 0.024, maxX: m.arms.L.S[0] * 0.8 }), n = 6; for (const back of [0, 1]) f.tube('leather|torso', Array.from({ length: n + 1 }, (_, i) => { const a = Math.round((side * (0.75 - (i / n) * 1.35) * (back ? -1 : 1) / TURN) * 24) + (back ? 12 : 0), r = R[i][((a % 24) + 24) % 24]; return r; }), 0.022, { seg: lo ? 4 : 6, flat: 0.35, shade: 1.1 }); return R; };

const bodies = {
  sword(f, d, m, lo) {
    const R = chest(d, m, { rows: lo ? 4 : 8, seg: lo ? 8 : 20, off: 0.02 }); R.forEach((row, j) => { const u = j / (R.length - 1), k = Math.sin(Math.PI * (0.15 + u * 0.6)) * 0.016; row[0][2] += k * 1.4; row[1][2] += k * 0.7; row.at(-1)[2] += k * 0.7; }); f.loft('steel|torso', R, { cap: [0, 0], shade: (i, j) => (i === 0 || i === R.length - 2 ? 1.2 : j === 0 || j === R[0].length - 1 ? 1.12 : 0.95) });
    if (!lo) { for (const [s, off] of [[1, 0.012], [-1, 0.012]]) { const z = (i) => (s > 0 ? R[i][0][2] : R[i][10][2]) + s * off; f.loft('cloth|torso', [0, 2, 4, 6, 7].map((i) => { const y = R[i][0][1], w = i === 7 ? 0.05 : 0.085; return [[-w, y, z(i) - s * 0.012], [0, y, z(i)], [w, y, z(i) - s * 0.012]].map((p) => (s > 0 ? p : [-p[0], p[1], p[2]])); }), { open: true, cap: [0, 0] }); } const e = R[5][0]; f.slab('linen|torso', Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TURN, r = i % 2 ? 0.016 : 0.048; return [Math.sin(a) * r, Math.cos(a) * r]; }), 0.006, { at: [0, e[1] - 0.02, R[4][0][2] + 0.016], rot: [-0.06, 0, 0] }); }
    f.loft('steel|torso', [[-0.06, 1.35], [-0.01, 1.05], [0.045, 0.98], [0.05, 1.04]].map(([y, k]) => Array.from({ length: lo ? 7 : 16 }, (_, j) => { const a = (j / (lo ? 7 : 16)) * TURN; return [Math.sin(a) * 0.078 * k, m.neck[1] + y, 0.004 + m.neck[2] + Math.cos(a) * 0.084 * k]; })), { cap: [0, 0] });
    skirt(f, 'cloth', d, m, lo, 0.3, 0.34); belt(f, d, m, lo); pads(f, 'steel', m, lo); bracer(f, 'steel', m, lo); if (lo) return;
    for (const s of [-1, 1]) { const k = m.knee, g = s < 0 ? 'shinR' : 'shinL'; f.at([s * k[0], k[1] + 0.005, k[2] + 0.045], [HP, 0, 0], () => f.lathe(`iron|${g}`, [[0.066, -0.012, 1.2], [0.06, 0.01], [0.03, 0.032], [0.002, 0.038]], { seg: 10, cap: [0, 0] })); f.loft(`iron|${g}`, [[0.11, 0.084], [0.22, 0.09], [0.36, 0.096], [k[1] - 0.045, 0.094]].map(([y, r]) => Array.from({ length: 9 }, (_, j) => { const a = ((j / 8 - 0.5) * 0.56) * TURN; return [s * (k[0] + 0.003) + Math.sin(a) * r, y, k[2] - 0.028 + Math.cos(a) * r * 1.15]; })), { open: true, cap: [0, 0] }); }
  },
  spear(f, d, m, lo) {
    const R = chest(d, m, { rows: lo ? 4 : 7, seg: lo ? 8 : 18, off: 0.018 }); f.loft('cloth|torso', R, { cap: [0, 0], shade: (i, j) => (j % 2 ? 0.86 : 1) }); skirt(f, 'cloth', d, m, lo, 0.16, 0.2); belt(f, d, m, lo); pads(f, 'leather', m, lo, 0.96); bracer(f, 'leather', m, lo); if (lo) return;
    for (let i = 1; i < 6; i++) for (const j of [1, 3, 15, 17]) { const p = R[i][j], n = Math.hypot(p[0], p[2]) || 1; f.box('brass|torso', [p[0] * (1 + 0.004 / n), p[1], p[2] * (1 + 0.004 / n)], [0.012, 0.012, 0.012], { b: 0.001 }); }
    f.loft('leather|torso', [[0.0, 1.0], [0.03, 1.12]].map(([y, k]) => Array.from({ length: 14 }, (_, j) => { const a = (j / 14) * TURN; return [Math.sin(a) * 0.085 * k, m.neck[1] - 0.045 + y, m.neck[2] + Math.cos(a) * 0.09 * k]; })), { cap: [0, 0] });
  },
  bow(f, d, m, lo) {
    f.loft('leather|torso', chest(d, m, { rows: lo ? 3 : 6, seg: lo ? 8 : 18, off: 0.016 }), { cap: [0, 0], shade: (i, j) => (j === 0 ? 0.85 : 1.15) }); skirt(f, 'cloth', d, m, lo, 0.2, 0.26); belt(f, d, m, lo); bracer(f, 'leather', m, lo, 0.044);
    const S = m.arms.L.S; f.loft('cloth|cape', [[-0.2, 1.24, 1.25], [-0.13, 1.2, 1.15], [-0.03, 1.02, 0.98], [0.03, 0.52, 0.72], [0.075, 0.42, 0.62]].map(([y, kx, kz]) => Array.from({ length: lo ? 8 : 18 }, (_, j) => { const a = (j / (lo ? 8 : 18)) * TURN; return [Math.sin(a) * (S[0] + 0.045) * kx, m.neck[1] + y - 0.03, m.neck[2] + 0.012 + Math.cos(a) * 0.155 * kz]; })), { cap: [0, 0], shade: (i, j) => (j % 3 ? 1 : 0.8) });
    f.at([-0.1, m.neck[1] - 0.24, -0.2], [0.12, 0, -0.42], () => { f.lathe('leather|torso', [[0.04, -0.25, 0.8], [0.046, -0.24, 1.2], [0.052, 0.2, 1], [0.057, 0.21, 1.3], [0.057, 0.235, 1.3], [0.05, 0.236, 0.4]], { seg: lo ? 6 : 12 }); for (let i = 0; i < (lo ? 1 : 5); i++) { const a = i * 1.26, x = Math.sin(a) * 0.026, z = Math.cos(a) * 0.026; f.rod('wood|torso', 0.1, 0.36, 0.0045, { x, z, seg: 4 }); for (const r of [0, HP]) f.at([x, 0.34, z], [0, r + a, 0], () => f.box('linen|torso', [0, 0, 0], [0.03, 0.075, 0.002], { b: 0.0005 })); } }); if (!lo) strap(f, d, m, 1, lo);
  },
  gun(f, d, m, lo) {
    const R = chest(d, m, { rows: lo ? 3 : 7, seg: lo ? 8 : 18, off: 0.018 }); f.loft('cloth|torso', R, { cap: [0, 0], shade: (i, j) => (j === 0 || j === 17 ? 1.5 : 1.1) }); skirt(f, 'cloth', d, m, lo, 0.42, 0.42); belt(f, d, m, lo); pads(f, 'cloth', m, lo, 0.88); bracer(f, 'linen', m, true, 0.05); if (lo) return;
    for (let i = 1; i < 7; i++) for (const s of [-1, 1]) f.box('brass|torso', [s * 0.045, R[i][0][1] - 0.02, R[i][0][2] + 0.002], [0.016, 0.016, 0.01], { b: 0.001, edge: 1.2 }); const B = strap(f, d, m, -1, lo); for (let i = 1; i < 6; i++) { const p = B[i][((Math.round((-(0.75 - (i / 6) * 1.35) / TURN) * 24)) + 24) % 24]; f.at([p[0], p[1] - 0.03, p[2] + 0.014], [], () => f.lathe('wood|torso', [[0.012, -0.03, 0.9], [0.012, 0.02, 1.1], [0.007, 0.032]], { seg: 5 })); }
    f.loft('linen|torso', [[-0.02, 1.1], [0.035, 1.0], [0.045, 1.12]].map(([y, k]) => Array.from({ length: 14 }, (_, j) => { const a = (j / 14) * TURN; return [Math.sin(a) * 0.078 * k, m.neck[1] - 0.02 + y, m.neck[2] + Math.cos(a) * 0.084 * k]; })), { cap: [0, 0] });
  },
};
/** 付く所 → 重み [脚, すね, 腕, 前腕, 頭, 種類（1 = 武器、2 = 弦、3 = 矢）] */
function weigh(group, p, m) {
  const side = p[0] < 0 ? -1 : 1, low = Math.max(0, Math.min(1, (m.hip[1] + 0.1 - p[1]) / 0.34)); switch (group) {
    case 'head': case 'feather': return [0, 0, 0, 0, 1, 0]; case 'skirt': return [side * 0.62 * low * Math.min(1, Math.abs(p[0]) / 0.07), 0, 0, 0, 0, 0]; case 'shinR': return [-1, 1, 0, 0, 0, 0]; case 'shinL': return [1, 1, 0, 0, 0, 0];
    case 'padR': return [0, 0, -0.5, 0, 0, 0]; case 'padL': return [0, 0, 0.5, 0, 0, 0]; case 'foreR': return [0, 0, -1, 1, 0, 0]; case 'foreL': return [0, 0, 1, 1, 0, 0]; case 'cape': return [0, 0, side * 0.25 * Math.min(1, Math.abs(p[0]) / 0.12), 0, 0, 0];
    case 'arm': return [0, 0, 0, 0, 0, 1]; case 'string': return [0, 0, 0, 0, 0, Math.abs(p[1]) < 0.05 ? 2 : 1]; case 'arrow': return [0, 0, 0, 0, 0, 3]; default: return [0, 0, 0, 0, 0, 0];
  }
}
/** 遠くの人用: 体の軽い形も、装備と同じ描き方に混ぜる（絵は貼らず、部分ごとの色だけ） */
function plainBody(d) {
  const n = d.far.length, o = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), uv: new Float32Array(n * 2), c: new Float32Array(n * 4), w: new Float32Array(n * 4), k: new Float32Array(n * 4) };
  d.far.forEach((v, i) => { for (let a = 0; a < 3; a++) { o.pos[i * 3 + a] = d.pos[v * 3 + a]; o.nor[i * 3 + a] = d.nor[v * 3 + a]; } o.uv.set([d.pos[v * 3] * 3, d.pos[v * 3 + 1] * 3], i * 2); o.w.set(d.w.subarray(v * 4, v * 4 + 4), i * 4); const t = d.k[v * 2 + 1] * 255, s = STUFF[t < 30 ? 'skin' : t < 90 ? 'hair' : t < 150 ? 'cloth' : t < 210 ? 'pants' : 'dark']; o.c.set(s.slice(0, 4), i * 4); o.k.set([d.k[v * 2], 0, s[4], s[5]], i * 4); });
  return o;
}
/** 1 つの隊の装備をまとめた形。d = 体の形、m = measure の結果 → { pos, nor, uv, c: 色+金属, w: 重み, k: 頭・種類・ざらつき・染め } */
export function buildGear(kind, d, m, { lo = false } = {}) {
  const f = new Forge(); bodies[kind](f, d, m, lo); helms[kind](f, m, lo); ARMS_OF[kind](f, lo, (x) => shieldAt(f, m, x)); const P = f.finish(lo ? 0.6 : 0.75), L = lo ? [plainBody(d)] : [];
  for (const [name, p] of Object.entries(P)) { const [mat, group] = name.split('|'), s = STUFF[mat], n = p.pos.length / 3, c = new Float32Array(n * 4), w = new Float32Array(n * 4), k = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const sh = p.col[i * 3], g = weigh(group, [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]], m); c.set([s[0] * sh, s[1] * sh, s[2] * sh, s[3]], i * 4); w.set(g.slice(0, 4), i * 4); k.set([g[4], g[5], s[4], s[5]], i * 4); } L.push({ pos: p.pos, nor: p.nor, uv: p.uv, c, w, k }); }
  const out = {}; for (const n of ['pos', 'nor', 'uv', 'c', 'w', 'k']) { const a = new Float32Array(L.reduce((q, x) => q + x[n].length, 0)); let o = 0; for (const x of L) { a.set(x[n], o); o += x[n].length; } out[n] = a; } out.tris = out.pos.length / 9; return out;
}
/** 盾を左の前腕に付ける。構えた時に、まっすぐ立って前を向くように、曲げる前の向きへ戻しておく */
function shieldAt(f, m, make) {
  const g = new Forge(); make(g); const q = limbs('sword', blendPose(null, POSES.sword.ready, 1), m.arms), h = mixP(m.arms.L.E, m.arms.L.H, 1.04), T = f.mats; for (const [k, tris] of Object.entries(g.mats)) (T[k] ||= []).push(...tris.map((t) => ({ ...t, q: t.q.map((p) => { const c = unbendArm(m.arms.L, q.L, [0, 0, -0.045]), e = unbendArm(m.arms.L, q.L, p); return e.map((v, i) => v - c[i] + h[i]); }) })));
}
