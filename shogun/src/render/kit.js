// 形を組む道具。点・向き・質感・色をためて、最後に 1 つの形にする
import * as THREE from 'three';
/** 質感の番号（shogun/tools/assets.py の並び）と、絵 1 枚の大きさ */
export const L = { stone: 0, tile: 1, plaster: 2, dark: 3, wood: 4, thatch: 5, grass: 6, dirt: 7, forest: 8, rock: 9, pebble: 10, plain: 11 };
const SIZE = [0.95, 0.62, 1.4, 0.62, 0.6, 0.62, 2, 2, 2, 2, 1.4, 1];
const tmp = new THREE.Color();
export const rgb = (hex) => { tmp.set(hex); return [tmp.r, tmp.g, tmp.b]; };
const WHITE = [1, 1, 1];
export class Shape {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.l = []; this.m = new THREE.Matrix4(); this.q = new THREE.Vector3(); }
  /** これから足す物の置き場所と向き */
  at(x = 0, y = 0, z = 0, ry = 0) { this.m.makeRotationY(ry).setPosition(x, y, z); return this; }
  vert(p, n, u, v, layer, c) {
    this.q.set(...p).applyMatrix4(this.m); this.p.push(this.q.x, this.q.y, this.q.z);
    this.q.set(...n).transformDirection(this.m); this.n.push(this.q.x, this.q.y, this.q.z);
    this.uv.push(u / SIZE[layer], v / SIZE[layer]); this.c.push(...c); this.l.push(layer);
  }
  /** 4 点の面（反時計回り）。質感は面の長さに合わせて貼る */
  quad(a, b, c, d, layer, tint = WHITE, low = tint) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], e3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e1[1] * e3[2] - e1[2] * e3[1], e1[2] * e3[0] - e1[0] * e3[2], e1[0] * e3[1] - e1[1] * e3[0]];
    const w = Math.hypot(...e1), h = Math.hypot(...e2), o = Math.abs(a[0]) > Math.abs(a[2]) ? a[2] : a[0], k = w > 0 ? (e2[0] * e1[0] + e2[1] * e1[1] + e2[2] * e1[2]) / w : 0;
    const vh = Math.sqrt(Math.max(0, h * h - k * k)), top = k + Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]);
    const V = [[a, o, a[1], low], [b, o + w, a[1], low], [c, o + top, a[1] + vh, tint], [d, o + k, a[1] + vh, tint]];
    for (const i of [0, 1, 2, 0, 2, 3]) this.vert(V[i][0], n, V[i][1], V[i][2], layer, V[i][3]);
    return this;
  }
  tri(a, b, c, layer, tint = WHITE) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], side = Math.abs(n[0]) > Math.abs(n[2]) ? 2 : 0;
    for (const p of [a, b, c]) this.vert(p, n, p[side], p[1], layer, tint);
    return this;
  }
  /** 上がせまい四角の台（w,d = 下、w2,d2 = 上の、まん中からの長さ）。low = 足もとの色 */
  frustum(x, y, z, w, d, w2, d2, h, layer, tint = WHITE, low = tint, cap = true) {
    const a = [[x - w, y, z + d], [x + w, y, z + d], [x + w, y, z - d], [x - w, y, z - d]], b = [[x - w2, y + h, z + d2], [x + w2, y + h, z + d2], [x + w2, y + h, z - d2], [x - w2, y + h, z - d2]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(a[i], a[j], b[j], b[i], layer, tint, low); }
    if (cap) this.quad(b[0], b[1], b[2], b[3], layer, tint);
    return this;
  }
  /** 箱（y = 底、w,h,d = 大きさ） */
  box(x, y, z, w, h, d, layer, tint, low) { return this.frustum(x, y, z, w / 2, d / 2, w / 2, d / 2, h, layer, tint, low); }
  /** なめらかな面。f(u, v) → 点（u, v は 0〜1）。uw, vw = 貼る長さ */
  grid(f, nu, nv, layer, uw, vw, tint = WHITE) {
    const P = [], N = [], e = 1e-3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = f(u, v), u0 = Math.max(0, u - e), u1 = Math.min(1, u + e), v0 = Math.max(0, v - e), v1 = Math.min(1, v + e);
      const a = f(u0, v), b = f(u1, v), c = f(u, v0), d = f(u, v1), s = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      P.push(p); N.push([s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]);
    }
    const W = nu + 1, put = (i, j) => { const k = j * W + i; this.vert(P[k], N[k], (i / nu) * uw, (j / nv) * vw, layer, tint); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { put(i, j); put(i + 1, j); put(i + 1, j + 1); put(i, j); put(i + 1, j + 1); put(i, j + 1); }
    return this;
  }
  /** 円い柱（r = 下、r2 = 上） */
  tube(x, y, z, r, r2, h, seg, layer, tint) {
    return this.grid((u, v) => { const a = u * Math.PI * 2, k = r + (r2 - r) * v; return [x + Math.sin(a) * k, y + h * v, z + Math.cos(a) * k]; }, seg, 1, layer, Math.PI * 2 * r, h, tint);
  }
  /** 2 点をむすぶ細い棒 */
  bar(a, b, r, layer, tint) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, s = Math.hypot(d[0], d[2]) > 1e-4 ? [d[2], 0, -d[0]] : [1, 0, 0], sl = Math.hypot(...s);
    const X = s.map((v) => (v / sl) * r), Y = [(d[1] * X[2] - d[2] * X[1]) / l, (d[2] * X[0] - d[0] * X[2]) / l, (d[0] * X[1] - d[1] * X[0]) / l];
    const at = (o, i) => { const k = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i % 4]; return [0, 1, 2].map((q) => o[q] + X[q] * k[0] + Y[q] * k[1]); };
    for (let i = 0; i < 4; i++) this.quad(at(a, i), at(a, i + 1), at(b, i + 1), at(b, i), layer, tint);
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.uv, 2)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aLayer', f(this.l, 1));
    return g;
  }
}
