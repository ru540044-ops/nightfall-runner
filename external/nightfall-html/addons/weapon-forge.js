// 武器を組み立てる道具。丸い棒・板・刃・箱（角を落とす）・管・球を足していくと、材質ごとに 1 つの形にまとまる（描画回数が少ない）。
// 長さは m。手で持つ所が原点、先が +y、銃は上が +z。色名は元のゲームの表（wood grip steel rust red alloy stone …）。
// shade = 明るさ（1 = そのまま。角や刃先は明るく、くぼみは暗くして、使いこんだ感じを出す）
export const HP = Math.PI / 2, P2 = Math.PI * 2;   // 90° と 360°
const TAU = P2, sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit3 = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp1 = (a, b, t) => a + (b - a) * t;
const spinner = ([x = 0, y = 0, z = 0]) => { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z), m = [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c]; return (p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]]; };   // three.js の XYZ の順と同じ

export class Forge {
  constructor() { this.mats = {}; this.stack = []; }
  /** 中の物をまとめて動かす・回す・拡大する */
  at(pos, rot, make, s = 1) { const k = Array.isArray(s) ? s : [s, s, s]; this.stack.push({ pos, spin: spinner(rot || []), k, flip: k[0] * k[1] * k[2] < 0 }); make(this); this.stack.pop(); return this; }
  tri(mat, a, b, c, shade = 1) { let q = [a, b, c]; for (let i = this.stack.length - 1; i >= 0; i--) { const t = this.stack[i]; q = q.map((p) => { const r = t.spin([p[0] * t.k[0], p[1] * t.k[1], p[2] * t.k[2]]); return [r[0] + t.pos[0], r[1] + t.pos[1], r[2] + t.pos[2]]; }); if (t.flip) q = [q[0], q[2], q[1]]; } (this.mats[mat] ||= []).push({ q, s: shade }); }
  quad(mat, a, b, c, d, shade) { this.tri(mat, a, b, c, shade); this.tri(mat, a, c, d, shade); }
  /** 輪切り（rings[i] = 同じ数の点の輪、下から上へ反時計回り）をつなぐ。cap = ふた */
  loft(mat, rings, { cap = [1, 1], shade = 1, open = false } = {}) {
    const n = rings[0].length, S = typeof shade === 'function' ? shade : () => shade; for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < (open ? n - 1 : n); j++) { const k = (j + 1) % n; this.quad(mat, rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j], S(i, j)); }
    const lid = (r, up) => { const c = [0, 1, 2].map((k) => r.reduce((a, p) => a + p[k], 0) / n); for (let j = 0; j < n; j++) { const k = (j + 1) % n; up ? this.tri(mat, c, r[j], r[k], S(rings.length, j)) : this.tri(mat, c, r[k], r[j], S(-1, j)); } }; if (cap[0]) lid(rings[0], false); if (cap[1]) lid(rings.at(-1), true); return this;
  }
  /** ろくろ: prof = [[半径, y, 明るさ?]…]（下から上）。sx/sz でだ円 */
  lathe(mat, prof, { seg = 12, sx = 1, sz = 1, x = 0, z = 0, cap, shade } = {}) { return this.loft(mat, prof.map(([r, y]) => Array.from({ length: seg }, (_, j) => { const a = (j / seg) * TAU; return [x + Math.sin(a) * r * sx, y, z + Math.cos(a) * r * sz]; })), { cap, shade: shade ?? ((i) => prof[Math.max(0, Math.min(prof.length - 1, i))][2] ?? 1) }); }
  rod(mat, y0, y1, r, o = {}) { const b = Math.min(r * 0.3, (y1 - y0) / 3); return this.lathe(mat, [[r - b, y0, 1.15], [r, y0 + b], [o.r1 ?? r, y1 - b, 1.15], [(o.r1 ?? r) - b, y1]], o); }
  /** 点の列にそった管。r = 太さ（数か u→太さ） */
  tube(mat, pts, r, { seg = 8, flat = 1, shade, cap } = {}) {
    let up = [0, 0, 1]; const R = typeof r === 'function' ? r : () => r, rings = pts.map((p, i) => { const d = unit3(sub3(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])); if (Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.95) up = [1, 0, 0]; const x = unit3(cross3(d, up)), y = cross3(x, d); up = y; const k = R(i / (pts.length - 1)); return Array.from({ length: seg }, (_, j) => { const a = (-j / seg) * TAU, c = Math.cos(a) * k, s = Math.sin(a) * k * flat; return [p[0] + x[0] * c + y[0] * s, p[1] + x[1] * c + y[1] * s, p[2] + x[2] * c + y[2] * s]; }); }); return this.loft(mat, rings, { shade, cap });
  }
  /** 輪（穴のある輪・鎖・引き金の枠） */
  ring(mat, c, r, t, { rot = [], seg = 16, tube = 6, sy = 1, from = 0, to = 1 } = {}) { return this.at(c, rot, () => { const full = to - from >= 1, n = Math.max(3, Math.round(seg * (to - from))), S = Array.from({ length: n + (full ? 0 : 1) }, (_, i) => { const a = (from + (i / n) * (to - from)) * TAU; return Array.from({ length: tube }, (_, j) => { const b = (-j / tube) * TAU, q = r + Math.cos(b) * t; return [Math.cos(a) * q, Math.sin(a) * q * sy, Math.sin(b) * t]; }); }); if (full) S.push(S[0]); this.loft(mat, S, { cap: full ? [0, 0] : [1, 1] }); }); }
  ball(mat, c, r, { k = [1, 1, 1], seg = 10, rows = 6, shade } = {}) { return this.at(c, [], () => this.lathe(mat, Array.from({ length: rows + 1 }, (_, i) => { const a = (i / rows - 0.5) * Math.PI; return [Math.max(0.0001, Math.cos(a)) * r, Math.sin(a) * r]; }), { seg, cap: [0, 0], shade: shade ?? 1 }), k); }
  /** 角を落とした箱。c = 中心, s = [幅, 高さ, 奥行], b = 角の落とし, taper = 上の面の縮み */
  box(mat, c, s, { b = 0.003, rot = [], shade = 1, taper = [1, 1], edge = 1.3 } = {}) {
    const h = s.map((v) => v / 2), q = Math.min(b, ...h.map((v) => v * 0.8)); return this.at(c, rot, () => {
      if (b <= 0.0015) { const V = (x, y, z) => [x * h[0] * (y > 0 ? taper[0] : 1), y * h[1], z * h[2] * (y > 0 ? taper[1] : 1)], Q = (...k) => this.quad(mat, ...k.map((e) => V(...e)), shade); Q([-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]); Q([1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]); Q([1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]); Q([-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]); Q([-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]); Q([-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]); return; }
      const P = (y, inset) => { const t = (y + h[1]) / s[1], X = h[0] * lerp1(1, taper[0], t) - inset, Z = h[2] * lerp1(1, taper[1], t) - inset; return [[X - q, Z], [-X + q, Z], [-X, Z - q], [-X, -Z + q], [-X + q, -Z], [X - q, -Z], [X, -Z + q], [X, Z - q]].reverse().map(([x, z]) => [x, y, z]); };
      this.loft(mat, [P(-h[1], q), P(-h[1] + q, 0), P(h[1] - q, 0), P(h[1], q)], { shade: (i, j) => (i === 0 || i === 2 ? edge * shade : i === 1 && (j % 2 === 0) ? edge * shade : shade) });
    });
  }
  /** 輪郭（XY 平面、反時計回り）を厚さ d に押し出した板。b = ふちの落とし */
  slab(mat, out, d, { at = [0, 0, 0], rot = [], b = 0.002, shade = 1, edge = 1.3 } = {}) {
    const area = out.reduce((a, p, i) => { const q = out[(i + 1) % out.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0); if (area < 0) out = [...out].reverse(); const n = out.length, inn = out.map((p, i) => { const a = out[(i + n - 1) % n], c = out[(i + 1) % n], u = unit3([p[1] - a[1], a[0] - p[0], 0]), v = unit3([c[1] - p[1], p[0] - c[0], 0]), m = unit3([u[0] + v[0], u[1] + v[1], 0]), k = b / Math.max(0.35, m[0] * u[0] + m[1] * u[1]); return [p[0] - m[0] * k, p[1] - m[1] * k]; }), T = ears(inn), z = d / 2;
    return this.at(at, rot, () => { for (const [i, j, k] of T) { this.tri(mat, [...inn[i], z], [...inn[j], z], [...inn[k], z], shade); this.tri(mat, [...inn[i], -z], [...inn[k], -z], [...inn[j], -z], shade); } for (let i = 0; i < n; i++) { const j = (i + 1) % n, e = z - Math.min(b, z * 0.9); this.quad(mat, [...inn[j], z], [...inn[i], z], [...out[i], e], [...out[j], e], edge * shade); this.quad(mat, [...out[j], e], [...out[i], e], [...out[i], -e], [...out[j], -e], shade); this.quad(mat, [...out[j], -e], [...out[i], -e], [...inn[i], -z], [...inn[j], -z], edge * shade); } });
  }
  /** 刃。w(u) = 幅、t(u) = 厚さ、bend(u) = 横へのそり、edge: 2 = 両刃 / 1 = 片刃（+x 側が刃）、fuller = 中央の溝 */
  blade(mat, { y0 = 0.15, len = 0.7, w = () => 0.045, t = () => 0.008, bend = () => 0, edge = 2, n = 10, tip = 0.12, fuller = 0, sharp = null } = {}) {
    const rows = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, e = u > 1 - tip ? Math.sqrt(Math.max(0, (1 - u) / tip)) : 1, W = Math.max(0.0006, w(u) * (edge === 2 ? (1 - u) / tip < 1 ? (1 - u) / tip : 1 : e)), T = Math.max(0.0004, t(u) * Math.min(1, e + 0.15)) / 2, x = bend(u), y = y0 + u * len, f = fuller * T;
      return edge === 2 ? [[x + W / 2, y, 0], [x + W * 0.3, y, T], [x, y, T - f], [x - W * 0.3, y, T], [x - W / 2, y, 0], [x - W * 0.3, y, -T], [x, y, -T + f], [x + W * 0.3, y, -T]] : ((L) => [[L + W, y, 0], [L + W * 0.66, y, T * 0.8], [L + W * 0.2, y, T], [L, y, T * 0.75], [L, y, -T * 0.75], [L + W * 0.2, y, -T], [L + W * 0.66, y, -T * 0.8]])(x - w(u) / 2 + (w(u) - W) * (edge === 1 ? 0.25 : 0)); });
    const m = rows[0].length, hot = edge === 2 ? [0, 3, 4, 7] : [0, m - 1]; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m, isE = hot.includes(j); this.quad(isE && sharp ? sharp : mat, rows[i][k], rows[i][j], rows[i + 1][j], rows[i + 1][k], isE ? 1.45 : 0.92); } const c = [0, 1, 2].map((k) => rows[0].reduce((a, p) => a + p[k], 0) / m); for (let j = 0; j < m; j++) this.tri(mat, c, rows[0][j], rows[0][(j + 1) % m]); return this;
  }
  /** 巻いた持ち手（革・テープ） */
  grip(mat, y0, y1, r, { turns = 9, k = 0.12, seg = 10, sx = 1, sz = 1 } = {}) { const L = (y1 - y0) / turns, p = [[r * 0.8, y0, 0.8]]; for (let i = 0; i < turns; i++) p.push([r, y0 + L * (i + 0.12), 0.75], [r * (1 + k), y0 + L * (i + 0.5), 1.15]); p.push([r, y1, 0.8]); return this.lathe(mat, p, { seg, sx, sz }); }
  screw(mat, c, r, rot = []) { return this.at(c, rot, () => this.lathe(mat, [[r, 0, 0.7], [r, r * 0.4, 1.2], [r * 0.7, r * 0.7, 1.2]], { seg: 6 })); }
  /** 仕上げ: 材質 → { pos, nor, uv, col }。35° より急な角は折れ目として残す */
  finish(crease = 0.8, tile = 3.2) {
    const out = {}; for (const [mat, T] of Object.entries(this.mats)) {
      const key = (p) => Math.round(p[0] * 2e4) + ',' + Math.round(p[1] * 2e4) + ',' + Math.round(p[2] * 2e4), H = new Map(), F = []; for (const { q, s } of T) { const n = cross3(sub3(q[1], q[0]), sub3(q[2], q[0])), l = Math.hypot(...n); if (l < 1e-10) continue; const f = { q, s, n: n.map((v) => v / l), l }; F.push(f); for (const p of q) { const k = key(p); H.has(k) ? H.get(k).push(f) : H.set(k, [f]); } }
      const pos = new Float32Array(F.length * 9), nor = new Float32Array(F.length * 9), uv = new Float32Array(F.length * 6), col = new Float32Array(F.length * 9); F.forEach((f, i) => { const a = f.n.map(Math.abs), ax = a[0] > a[2] ? (a[0] > a[1] ? 0 : 1) : a[2] > a[1] ? 2 : 1; f.q.forEach((p, j) => { const n = [0, 0, 0]; for (const g of H.get(key(p))) if (g.n[0] * f.n[0] + g.n[1] * f.n[1] + g.n[2] * f.n[2] > crease) for (let k = 0; k < 3; k++) n[k] += g.n[k] * g.l; const u = unit3(n), o = i * 9 + j * 3; pos.set(p, o); nor.set(u, o); uv.set(ax === 0 ? [p[2] * tile, p[1] * tile] : ax === 1 ? [p[0] * tile, p[2] * tile] : [p[0] * tile, p[1] * tile], i * 6 + j * 2); col.set([f.s, f.s, f.s], o); }); }); out[mat] = { pos, nor, uv, col, tris: F.length };
    } return out;
  }
}
/** 輪郭を三角形に分ける（耳を切る） */
export function ears(P) {
  const I = P.map((_, i) => i), T = [], cr = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); let guard = 999; while (I.length > 3 && guard--) { let cut = false; for (let i = 0; i < I.length; i++) { const a = I[(i + I.length - 1) % I.length], b = I[i], c = I[(i + 1) % I.length]; if (cr(a, b, c) <= 1e-12) continue; if (I.some((p) => p !== a && p !== b && p !== c && cr(a, b, p) >= 0 && cr(b, c, p) >= 0 && cr(c, a, p) >= 0)) continue; T.push([a, b, c]); I.splice(i, 1); cut = true; break; } if (!cut) { T.push([I[0], I[1], I[2]]); I.splice(1, 1); } } T.push([...I]); return T;
}
