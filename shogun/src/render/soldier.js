// 兵の形: 足軽（槍）・弓・馬に乗った武将・村人。部位ごとに「どう動くか」を持たせ、動きは soldier-mat.js が付ける
import * as THREE from 'three';
/** 部位: 0 胴 / 1 左足 / 2 右足 / 3 右腕と槍 / 4 左腕と弓 / 5 旗 / 6 馬の前足 / 7 馬の後ろ足（1・2 も馬の足に使う） */
const C = Object.fromEntries(Object.entries({ skin: '#d9a57e', hair: '#1c1815', lacquer: '#26221f', iron: '#3c3f44', steel: '#d4dade', wood: '#7b5a38', cloth: '#ffffff', straw: '#c2a566', gold: '#e2b03a', white: '#f2eee4', navy: '#2b3346', leather: '#4d3524', horse: '#5a3a24', mane: '#1d1512' }).map(([k, v]) => { const c = new THREE.Color(v); return [k, [c.r, c.g, c.b]]; }));
class Body {
  constructor(q) { this.q = q; this.p = []; this.n = []; this.c = []; this.r = []; this.part = 0; this.py = 0; this.pz = 0; }
  /** これから足す物の部位と、回る軸の場所 */
  limb(part, py = 0, pz = 0) { this.part = part; this.py = py; this.pz = pz; return this; }
  tri(a, b, c, col, tint, n) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...N) || 1;
    [a, b, c].forEach((v, i) => { this.p.push(...v); this.n.push(...(n ? n[i] : N.map((k) => k / l))); this.c.push(...col); this.r.push(this.part, tint, this.py, this.pz); });
  }
  quad(a, b, c, d, col, tint = 0, n) { this.tri(a, b, c, col, tint, n && [n[0], n[1], n[2]]); this.tri(a, c, d, col, tint, n && [n[0], n[2], n[3]]); return this; }
  /** 断面がだ円の筒。rings = [[x, y, z, 横の太さ, 前後の太さ], …]。axis 'z' なら前後にのびる */
  loft(rings, seg, col, tint = 0, cap = true, axis = 'y') {
    const s = Math.max(4, Math.round(seg * this.q)), at = (r, i) => { const a = (i / s) * Math.PI * 2, u = Math.sin(a), v = Math.cos(a); return axis === 'y' ? [r[0] + u * r[3], r[1], r[2] + v * r[4]] : [r[0] + u * r[3], r[1] + v * r[4], r[2]]; };
    const nn = (i) => { const a = (i / s) * Math.PI * 2; return axis === 'y' ? [Math.sin(a), 0.15, Math.cos(a)] : [Math.sin(a), Math.cos(a), 0.05]; };
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < s; i++) {
      const A = at(rings[k], i), B = at(rings[k], i + 1), D = at(rings[k + 1], i + 1), E = at(rings[k + 1], i), n = [nn(i), nn(i + 1), nn(i + 1), nn(i)], cc = Array.isArray(col[0]) ? col[k % col.length] : col, tt = Array.isArray(tint) ? tint[k % tint.length] : tint;
      if (axis === 'y') this.quad(A, B, D, E, cc, tt, n); else this.quad(B, A, E, D, cc, tt, [n[1], n[0], n[3], n[2]]);
    }
    if (cap) { const r = rings.at(-1), m = [r[0], r[1], r[2]], cc = Array.isArray(col[0]) ? col[0] : col, tt = Array.isArray(tint) ? tint[0] : tint; for (let i = 0; i < s; i++) if (axis === 'y') this.tri(at(r, i), at(r, i + 1), m, cc, tt); else this.tri(at(r, i + 1), at(r, i), m, cc, tt); }
    return this;
  }
  box(x, y, z, w, h, d, col, tint = 0) {
    const [a, b, c, e, f, g] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];
    return this.quad([a, c, g], [b, c, g], [b, e, g], [a, e, g], col, tint).quad([b, c, f], [a, c, f], [a, e, f], [b, e, f], col, tint).quad([b, c, g], [b, c, f], [b, e, f], [b, e, g], col, tint).quad([a, c, f], [a, c, g], [a, e, g], [a, e, f], col, tint).quad([a, e, g], [b, e, g], [b, e, f], [a, e, f], col, tint);
  }
  geometry() {
    const g = new THREE.InstancedBufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aRig', f(this.r, 4));
    return g;
  }
}
/** 胴・足・腕・頭。背の高さ 約 0.46（1 = 4 m） */
function man(B, { hat = 'jingasa', armor = true, legs = true, arms = true } = {}) {
  const hi = B.q > 0.75;
  if (legs) for (const [part, x] of [[1, -0.034], [2, 0.034]]) {
    B.limb(part, 0.215);
    if (!hi) { B.loft([[x, 0, 0, 0.022, 0.03], [x, 0.215, 0, 0.034, 0.036]], 4, armor ? C.lacquer : C.skin, 0, false); continue; }
    B.loft([[x, 0.09, 0, 0.024, 0.026], [x, 0.215, 0, 0.036, 0.038]], 6, armor ? C.navy : C.straw, 0, false);
    B.loft([[x, 0.015, 0, 0.018, 0.02], [x, 0.1, 0, 0.022, 0.025]], 6, armor ? C.lacquer : C.skin, 0, false);
    B.box(x, 0, 0.012, 0.032, 0.02, 0.066, C.straw);
  }
  B.limb(0);
  if (armor && !hi) B.loft([[0, 0.165, 0, 0.084, 0.07], [0, 0.225, 0, 0.062, 0.05], [0, 0.29, 0, 0.072, 0.056], [0, 0.35, 0, 0.05, 0.038]], 6, [C.cloth, C.lacquer, C.cloth], [1, 0, 1]);
  else if (armor) {
    B.loft([[0, 0.165, 0, 0.084, 0.07], [0, 0.2, 0, 0.076, 0.062], [0, 0.23, 0, 0.066, 0.052]], 8, [C.lacquer, C.cloth], [0, 1], false); // 草摺
    B.loft([[0, 0.22, 0, 0.062, 0.05], [0, 0.255, 0, 0.068, 0.054], [0, 0.29, 0.002, 0.072, 0.056], [0, 0.325, 0.002, 0.07, 0.052], [0, 0.35, 0, 0.05, 0.038]], 8, [C.lacquer, C.cloth, C.lacquer, C.cloth], [0, 1, 0, 1]); // 胴
    if (hi) B.quad([-0.018, 0.28, 0.06], [0.018, 0.28, 0.06], [0.018, 0.316, 0.058], [-0.018, 0.316, 0.058], C.white);
  } else B.loft([[0, 0.17, 0, 0.066, 0.052], [0, 0.23, 0, 0.055, 0.043], [0, 0.32, 0, 0.066, 0.045], [0, 0.35, 0, 0.045, 0.034]], 7, C.cloth, 1);
  if (!hi) B.box(0, 0.35, 0.004, 0.06, 0.06, 0.062, C.skin);
  else B.loft([[0, 0.345, 0, 0.02, 0.02], [0, 0.365, 0.004, 0.03, 0.032], [0, 0.395, 0.004, 0.034, 0.037], [0, 0.42, 0, 0.026, 0.03]], 7, [C.skin, C.skin, C.hair]);
  if (hat === 'jingasa') { B.loft([[0, 0.398, 0, 0.082, 0.082], [0, 0.418, 0, 0.05, 0.05], [0, 0.442, 0, 0.008, 0.008]], 10, C.lacquer); if (hi) B.quad([-0.012, 0.404, 0.078], [0.012, 0.404, 0.078], [0.009, 0.42, 0.05], [-0.009, 0.42, 0.05], C.gold); }
  if (hat === 'straw') B.loft([[0, 0.392, 0, 0.088, 0.088], [0, 0.412, 0, 0.055, 0.055], [0, 0.45, 0, 0.01, 0.01]], 9, C.straw);
  if (hat === 'kabuto') {
    B.loft([[0, 0.365, -0.008, 0.066, 0.062], [0, 0.4, -0.004, 0.044, 0.046]], 9, C.lacquer, 0, false); B.loft([[0, 0.396, 0, 0.044, 0.048], [0, 0.425, 0, 0.038, 0.042], [0, 0.445, 0, 0.016, 0.018]], 9, C.cloth, 1);
    for (const s of [1, -1]) { let p = [s * 0.008, 0.412, 0.047]; for (const [dx, dy] of [[0.026, 0.02], [0.02, 0.034], [0.006, 0.036]]) { const q = [p[0] + s * dx, p[1] + dy, p[2]], w = 0.011; B.quad([p[0] - w, p[1], p[2]], [p[0] + w, p[1], p[2]], [q[0] + w * 0.6, q[1], q[2]], [q[0] - w * 0.6, q[1], q[2]], C.gold); B.quad([p[0] + w, p[1], p[2] - 0.004], [p[0] - w, p[1], p[2] - 0.004], [q[0] - w * 0.6, q[1], q[2] - 0.004], [q[0] + w * 0.6, q[1], q[2] - 0.004], C.gold); p = q; } }
  }
  if (arms) for (const [part, s] of [[3, 1], [4, -1]]) {
    B.limb(part, 0.325);
    if (!hi) { B.loft([[s * 0.08, 0.19, 0.05, 0.015, 0.015], [s * 0.09, 0.33, 0, 0.028, 0.03]], 4, armor ? C.navy : C.cloth, armor ? 0 : 1); if (armor) B.box(s * 0.096, 0.268, 0, 0.016, 0.07, 0.066, C.cloth, 1); continue; }
    B.loft([[s * 0.092, 0.225, 0.012, 0.017, 0.018], [s * 0.084, 0.33, 0, 0.026, 0.028]], 6, armor ? C.navy : C.cloth, armor ? 0 : 1);
    B.loft([[s * 0.08, 0.2, 0.05, 0.014, 0.015], [s * 0.094, 0.24, 0.01, 0.018, 0.019]], 5, armor ? C.iron : C.skin); B.box(s * 0.08, 0.186, 0.052, 0.026, 0.026, 0.026, C.skin);
    if (armor) B.box(s * 0.096, 0.268, 0, 0.016, 0.07, 0.066, C.cloth, 1);
  }
  B.limb(0);
  if (armor && hi) { B.box(-0.075, 0.2, -0.05, 0.01, 0.012, 0.2, C.lacquer); B.box(-0.075, 0.2, 0.045, 0.024, 0.014, 0.012, C.gold); }
}
/** 背中の旗指物（白い丸の紋） */
function sashimono(B, h = 0.3, w = 0.115) {
  B.limb(0); B.box(0, 0.24, -0.062, 0.009, 0.2 + h + 0.13, 0.009, C.wood);
  B.limb(5, 0, 0); const y = 0.55, z = -0.062;
  for (const s of [1, -1]) { const a = [0.004, y, z + 0.002 * s], b = [w, y, z + 0.002 * s], c = [w, y + h, z + 0.002 * s], d = [0.004, y + h, z + 0.002 * s]; if (s > 0) B.quad(a, b, c, d, C.cloth, 1); else B.quad(b, a, d, c, C.cloth, 1); const k = B.q > 0.75 ? 8 : 4; for (let i = 0; i < k; i++) { const p = (j) => [w / 2 + Math.cos((j / k) * 6.283) * 0.036, y + h * 0.66 + Math.sin((j / k) * 6.283) * 0.036, z + 0.004 * s], m = [w / 2, y + h * 0.66, z + 0.004 * s]; if (s > 0) B.tri(m, p(i), p(i + 1), C.white, 0); else B.tri(m, p(i + 1), p(i), C.white, 0); } }
}
export function spearman(q = 1) {
  const B = new Body(q); man(B); sashimono(B);
  B.limb(3, 0.325); B.loft([[0.08, 0.0, 0.055, 0.0065, 0.0065], [0.08, 0.92, 0.055, 0.006, 0.006]], 4, C.lacquer, 0, false); B.loft([[0.08, 0.92, 0.055, 0.009, 0.004], [0.08, 1.0, 0.055, 0.0095, 0.004], [0.08, 1.06, 0.055, 0.001, 0.001]], 4, C.steel);
  return B.geometry();
}
export function archer(q = 1) {
  const B = new Body(q); man(B); sashimono(B, 0.22, 0.09);
  B.limb(4, 0.325); let p = null; const x = -0.08;
  const N = q > 0.75 ? 8 : 4;
  for (let i = 0; i <= N; i++) { const t = i / N, y = 0.02 + t * 0.56, z = 0.075 + Math.sin(t * Math.PI) * 0.05, c = [x, y, z]; if (p) for (const s of [1, -1]) { const a = [p[0] - 0.006 * s, p[1], p[2]], b = [p[0] + 0.006 * s, p[1], p[2]], d = [c[0] + 0.006 * s, c[1], c[2]], e = [c[0] - 0.006 * s, c[1], c[2]]; B.quad(a, b, d, e, C.wood); B.quad([p[0], p[1], p[2] - 0.006], [p[0], p[1], p[2] + 0.006], [c[0], c[1], c[2] + 0.006], [c[0], c[1], c[2] - 0.006], C.wood); } p = c; }
  B.box(x, 0.02, 0.074, 0.002, 0.56, 0.002, C.white);
  B.limb(0); B.loft([[0.05, 0.2, -0.075, 0.026, 0.02], [0.02, 0.37, -0.08, 0.03, 0.022]], 5, C.leather); if (q > 0.75) for (let i = 0; i < 4; i++) B.box(0.005 + i * 0.011, 0.36, -0.08, 0.004, 0.075, 0.012, C.white);
  return B.geometry();
}
export function villager(q = 1) {
  const B = new Body(q); man(B, { hat: 'straw', armor: false });
  B.limb(0); B.loft([[0, 0.2, -0.08, 0.04, 0.03], [0, 0.34, -0.085, 0.055, 0.04]], 6, C.straw); B.limb(3, 0.325); B.box(0.08, 0.1, 0.06, 0.01, 0.26, 0.01, C.wood); B.box(0.08, 0.34, 0.075, 0.012, 0.03, 0.06, C.iron);
  return B.geometry();
}
export function rider(q = 1) {
  const B = new Body(q), y = 0.36, H = C.horse;
  // 馬: 足 → 胴 → 首と頭 → たてがみと尾 → 馬具
  for (const [part, x, z] of [[1, -0.05, 0.15], [2, 0.05, 0.15], [2, -0.055, -0.17], [1, 0.055, -0.17]]) { B.limb(part, 0.3, z); B.loft([[x, 0, z + 0.01, 0.022, 0.026], [x, 0.03, z, 0.014, 0.016], [x, 0.15, z, 0.017, 0.02], [x, 0.18, z, 0.02, 0.024], [x, 0.32, z, 0.036, 0.05]], 6, [C.mane, H, H, H], 0, false); }
  B.limb(0);
  B.loft([[0, y + 0.01, -0.27, 0.03, 0.035], [0, y + 0.012, -0.23, 0.075, 0.08], [0, y, -0.14, 0.09, 0.092], [0, y - 0.012, 0, 0.088, 0.09], [0, y, 0.13, 0.086, 0.096], [0, y + 0.02, 0.21, 0.06, 0.08], [0, y + 0.03, 0.25, 0.03, 0.04]], 8, H, 0, true, 'z');
  B.loft([[0, y + 0.02, 0.18, 0.046, 0.075], [0, y + 0.11, 0.245, 0.036, 0.058], [0, y + 0.2, 0.3, 0.028, 0.044]], 7, H); B.loft([[0, y + 0.2, 0.26, 0.022, 0.026], [0, y + 0.205, 0.31, 0.032, 0.038], [0, y + 0.165, 0.38, 0.022, 0.026], [0, y + 0.135, 0.43, 0.02, 0.022]], 7, H, 0, true, 'z');
  for (const s of [1, -1]) B.box(s * 0.018, y + 0.235, 0.275, 0.012, 0.035, 0.01, H);
  for (let i = 0; i < 6; i++) B.box(0, y + 0.085 + i * 0.027, 0.165 + i * 0.021, 0.016, 0.05, 0.036, C.mane);
  B.loft([[0, y - 0.2, -0.32, 0.012, 0.014], [0, y - 0.06, -0.31, 0.03, 0.03], [0, y + 0.04, -0.27, 0.016, 0.02]], 5, C.mane);
  B.loft([[0, y - 0.004, -0.1, 0.096, 0.1], [0, y - 0.01, 0.07, 0.095, 0.098]], 8, C.cloth, 1, false, 'z'); B.loft([[0, y + 0.012, 0.19, 0.083, 0.1], [0, y + 0.01, 0.215, 0.08, 0.098]], 8, C.gold, 0, false, 'z'); B.box(0, y + 0.08, -0.02, 0.09, 0.03, 0.13, C.lacquer);
  // 武将: 馬の背に乗せる
  const R = new Body(q); man(R, { hat: 'kabuto', legs: false }); sashimono(R, 0.34, 0.14);
  R.limb(3, 0.325); R.loft([[0.08, -0.12, 0.055, 0.0075, 0.0075], [0.08, 0.78, 0.055, 0.007, 0.007]], 4, C.gold, 0, false); R.loft([[0.08, 0.78, 0.055, 0.012, 0.005], [0.08, 0.92, 0.055, 0.013, 0.005], [0.08, 0.98, 0.055, 0.001, 0.001]], 4, C.steel);
  R.limb(0); for (const s of [1, -1]) { R.loft([[s * 0.1, 0.1, 0.045, 0.026, 0.028], [s * 0.05, 0.215, -0.01, 0.036, 0.04]], 6, C.navy, 0, false); R.loft([[s * 0.108, -0.02, 0.02, 0.018, 0.02], [s * 0.102, 0.12, 0.045, 0.023, 0.026]], 6, C.lacquer, 0, false); R.box(s * 0.108, -0.035, 0.035, 0.032, 0.022, 0.075, C.leather); }
  const up = y - 0.075;
  for (let i = 0; i < R.p.length; i += 3) { B.p.push(R.p[i], R.p[i + 1] + up, R.p[i + 2] - 0.02); B.n.push(R.n[i], R.n[i + 1], R.n[i + 2]); B.c.push(R.c[i], R.c[i + 1], R.c[i + 2]); }
  for (let i = 0; i < R.r.length; i += 4) B.r.push(R.r[i], R.r[i + 1], R.r[i + 2] + up, R.r[i + 3] - 0.02);
  return B.geometry();
}
/** 部隊ののぼり旗 */
export function nobori() {
  const B = new Body(1); B.box(0, 0, 0, 0.018, 1.5, 0.018, C.lacquer); B.box(0.13, 1.44, 0, 0.28, 0.014, 0.014, C.lacquer); B.limb(5);
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) { const y = 0.62 + i * 0.137, z = 0.003 * s, a = [0.014, y, z], b = [0.27, y, z], c = [0.27, y + 0.137, z], d = [0.014, y + 0.137, z], col = i === 0 || i === 5 ? C.white : C.cloth, t = i === 0 || i === 5 ? 0 : 1; if (s > 0) B.quad(a, b, c, d, col, t); else B.quad(b, a, d, c, col, t); }
  for (const s of [1, -1]) for (let i = 0; i < 12; i++) { const p = (j) => [0.142 + Math.cos((j / 12) * 6.283) * 0.085, 1.12 + Math.sin((j / 12) * 6.283) * 0.085, 0.006 * s], m = [0.142, 1.12, 0.006 * s]; if (s > 0) B.tri(m, p(i), p(i + 1), C.white, 0); else B.tri(m, p(i + 1), p(i), C.white, 0); }
  return B.geometry();
}
