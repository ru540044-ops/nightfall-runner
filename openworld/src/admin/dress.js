// 階級の服の形（純ロジック）。頂点は「骨 2 つと、その混ぜ具合」を持つ。布（マントとコート）は最後に並べて、座る時に消せるようにする
import { DRESS, partsOf } from './tiers.js';

/** 使う骨。7 番目 = 首の下から、まっすぐ下がる向き（布の重さ）。8・9 = 両方のひじから先（ゆかたのそで） */
export const JOINTS = [2, 0, 4, 6, 10, 13, 17, -1, 7, 11]; export const CHEST = 0, HIPS = 1, HEAD = 2, ARML = 3, ARMR = 4, LEGL = 5, LEGR = 6, HANG = 7, FOREL = 8, FORER = 9;
const sat = (v) => Math.max(0, Math.min(1, v)), ease = (v) => { v = sat(v); return v * v * (3 - 2 * v); }, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, rgb = (c) => [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => v ** 2.2);
export function builder() {
  const P = [], N = [], C = [], B = [], M = [], E = [], I = [];
  /** 面を 1 枚。f(u, v) → [x, y, z, 骨 0, 骨 1, 混ぜ, ゆれ, ふちまで横, ふちまで縦, 横の長さ]。m = [色, 荒さ, 金属, 光, 布] */
  const sheet = (nu, nv, f, m, wrap = false) => {
    const o = P.length / 3, col = rgb(m[0]), g = [], nr = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) g.push(f(i / nu, j / nv)); const at = (i, j) => g[j * (nu + 1) + (wrap ? (i + nu) % nu : Math.max(0, Math.min(nu, i)))];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = g[j * (nu + 1) + i], a = at(i - 1, j), b = at(i + 1, j), c = at(i, Math.max(0, j - 1)), d = at(i, Math.min(nv, j + 1)), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); nr.push(l > 1e-12 ? [x / l, y / l, z / l] : null); P.push(q[0], q[1], q[2]); C.push(...col); B.push(q[3], q[4] ?? q[3], q[5] || 0, q[6] || 0); M.push(m[1], m[2], m[3] || 0, m[4] || 0); E.push(q[7] ?? 9, q[8] ?? 9, q[9] || 0); }
    // 玉の先のように 1 点に集まる所は、向きが決まらない。近い列の向きを使う（長さ 0 の向きは、iPhone で画面全体を黒くする）
    const near = (i, j) => { for (let k = 1; k <= nv; k++) for (const r of [j - k, j + k]) if (r >= 0 && r <= nv && nr[r * (nu + 1) + i]) return nr[r * (nu + 1) + i]; return nr.find(Boolean) || [0, 0, 1]; }; nr.forEach((v, n) => N.push(...(v || near(n % (nu + 1), Math.floor(n / (nu + 1))))));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, b, c, b, d, c); }
  };
  return { sheet, tris: () => I.length, done: () => ({ pos: new Float32Array(P), nor: new Float32Array(N), col: new Float32Array(C), bone: new Float32Array(B), mat: new Float32Array(M), edge: new Float32Array(E), idx: new Uint16Array(I) }) };
}
/** B = 体の寸法（admin/body.js）。戻り値に hard = 布ではない所の三角の数 */
export function dressOf(tier, B) {
  const D = DRESS[tier], has = new Set(partsOf(tier)), S = builder(), k = B.H / 1.76, pv = B.piv, GOLD = [D.trim, 0.26, 1], CLOTH = [D.main, 0.8, 0, 0, 0], glow = (c, v) => [c, 0.4, 0, v], big = tier === 'creator', neck = pv[3][1], arm = pv[6], yW = pv[1][1] - 0.05 * k;
  /** 丸い棒を、点の列にそって */
  const rod = (pts, r, m, bone, n = 8, close = false) => S.sheet(n, pts.length - 1, (u, v) => { const i = Math.round(v * (pts.length - 1)), L = pts.length - 1, p = pts[i], a = pts[close ? (i + L - 1) % L : Math.max(0, i - 1)], b = pts[close ? (i + 1) % L : Math.min(L, i + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...t) || 1; t = t.map((q) => q / l); const up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]; const sl = Math.hypot(...s) || 1; s = s.map((q) => q / sl); const w = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]], c = Math.cos(-u * TAU) * r, d = Math.sin(-u * TAU) * r; return [p[0] + s[0] * c + w[0] * d, p[1] + s[1] * c + w[1] * d, p[2] + s[2] * c + w[2] * d, bone]; }, m, true);
  const ring = (n, f) => Array.from({ length: n + 1 }, (_, i) => f((i / n) * TAU)), ball = (x, y, z, r, m, bone, sq = 1) => S.sheet(10, 7, (u, v) => { const a = u * TAU, t = v * Math.PI; return [x + Math.sin(t) * Math.sin(a) * r, y + Math.cos(t) * r, z + Math.sin(t) * Math.cos(a) * r * sq, bone]; }, m, true);
  /** 腕輪・腰帯のような、輪の帯。R(a, v) = 半径 */
  const hoop = (n, y0, y1, R, x, z, m, bone, nv = 3) => S.sheet(n, nv, (u, v) => { const a = u * TAU, r = R(a) + Math.sin(v * Math.PI) * 0.003; return [x + Math.sin(a) * r, lerp(y1, y0, v), z + Math.cos(a) * r, bone]; }, m, true);
  { // 腕章と、胸の勲章
    const [x, z0, rx, rz, y] = B.band, at = (a, yy, o) => [x + Math.sin(a) * (rx + o), yy, z0 + Math.cos(a) * (rz + o), ARML]; S.sheet(20, 2, (u, v) => at(-u * TAU, y + 0.034 - v * 0.068, 0.0055), CLOTH, true); for (const e of [-0.036, 0.036]) rod(ring(20, (a) => at(a, y + e, 0.0065)), 0.0036, GOLD, ARML, 6, true); ball(x + rx + 0.008, y, z0, 0.013, GOLD, ARML);
    const rows = has.has('gem') ? 3 : has.has('collar') ? 2 : 1; for (let i = 0; i < rows; i++) { const mx = 0.105 * k - i * 0.036, my = neck - 0.165 * k, z = B.front(mx, my) + 0.004; S.sheet(2, 2, (u, v) => [mx + 0.012 - u * 0.024, my + 0.03 - v * 0.034, z + 0.004, CHEST], [i % 2 ? 0xe8e8ec : D.main, 0.8, 0]); ball(mx, my - 0.016, z + 0.004, 0.0135, GOLD, CHEST, 0.35); }
  }
  if (has.has('shoulder')) for (const s of [1, -1]) { // 肩章（上の階級は、房と 2 枚目の板）
    const w = (big ? 0.072 : 0.06) * k, x0 = 0.075 * k, x1 = arm[0] + (big ? 0.052 : 0.036) * k, plate = (lift, a, b, ww, m) => S.sheet(10, 8, (u, v) => { const x = lerp(a, b, u), q = v * 2 - 1, y = B.shoulder(Math.min(x, arm[0])) + lift - Math.max(0, x - arm[0]) ** 1.5 * 2.4 - q * q * 0.016, e = u * (b - a); return [s * x, y, arm[2] - q * ww * s * (0.82 + 0.18 * Math.sin(u * 2.4)), CHEST, s > 0 ? ARML : ARMR, 0.35 * ease(u * 1.3), 0, Math.min(e, b - a - e), (1 - Math.abs(q)) * ww, x]; }, m);
    plate(0.016, x0, x1, w, [D.main, 0.75, 0, 0, 1]); if (has.has('collar')) { plate(0.03, x0 + 0.03 * k, x1 + 0.004, w * 0.72, big ? GOLD : [D.main, 0.75, 0, 0, 1]); for (let i = 0; i < 11; i++) { const q = (i / 10) * 2 - 1, z = arm[2] + q * w * 0.94, y = B.shoulder(arm[0]) + 0.012 - q * q * 0.016 - (x1 - arm[0]) ** 1.5 * 2.4; rod([[s * x1, y, z], [s * (x1 + 0.012), y - 0.018, z], [s * (x1 + 0.013), y - (big ? 0.075 : 0.055), z]], 0.0045, GOLD, s > 0 ? ARML : ARMR, 5); } }
  }
  if (has.has('belt')) { // 腰帯と、肩からななめの飾り帯
    const R = (a) => B.r(a, yW) + 0.013; hoop(32, yW - 0.028, yW + 0.028, R, 0, B.zc, [0x0a0a0c, 0.45, 0], HIPS); for (const e of [-0.03, 0.03]) rod(ring(32, (a) => [Math.sin(a) * (R(a) + 0.001), yW + e, B.zc + Math.cos(a) * (R(a) + 0.001)]), 0.0034, GOLD, HIPS, 6, true);
    const zf = B.zc + R(0); S.sheet(8, 8, (u, v) => { const x = u * 2 - 1, y = 1 - v * 2, e = Math.max(Math.abs(x), Math.abs(y)); return [-x * 0.036, yW + y * 0.032, zf + 0.012 - e ** 4 * 0.012, HIPS]; }, GOLD); ball(0, yW, zf + 0.012, 0.012, glow(D.back, 0.5), HIPS, 0.5);
    const a = [-0.115 * k, neck - 0.055 * k], b = [0.15 * k, yW + 0.03], len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (a[1] - b[1]) / len, ny = (b[0] - a[0]) / len; S.sheet(4, 22, (u, v) => { const o = (u * 2 - 1) * 0.036 * k, x = lerp(a[0], b[0], v) - nx * o * -1, y = lerp(a[1], b[1], v) + ny * o; return [x, y, Math.max(B.front(x, y), B.front(x, y + 0.03) - 0.006) + 0.009, CHEST, HIPS, ease((neck - 0.2 * k - y) / (neck - 0.2 * k - yW)), 0, (1 - Math.abs(u * 2 - 1)) * 0.036 * k + 0.004, 9, v * len]; }, [D.back, 0.6, 0, 0, 2]);
  }
  if (has.has('collar')) { // 立ちえり
    const y0 = neck - 0.012 * k, h = (big ? 0.125 : 0.095) * k; for (const out of [0, 0.007]) S.sheet(22, 5, (u, v) => { const a = lerp(0.95, TAU - 0.95, out ? 1 - u : u), up = Math.sin(((a - 0.95) / (TAU - 1.9)) * Math.PI) ** 0.6, f = 1 - v, r = 0.082 * k + f * 0.05 * k * (0.6 + 0.4 * up) + out; return [Math.sin(a) * r * 0.98, y0 + f * h * (0.35 + 0.65 * up), pv[3][2] - 0.008 + Math.cos(a) * r, CHEST, CHEST, 0, 0, 9, f > 0.999 ? 0 : (1 - f) * h, a * 0.1]; }, [out ? D.main : D.back, 0.75, 0, 0, out ? 1 : 3]);
  }
  if (has.has('gem') || has.has('cape')) { // 首元の留め具と、鎖
    const y = neck - 0.075 * k, z = B.front(0, y) + 0.012, r = has.has('gem') ? 0.021 : 0.014; rod(ring(16, (a) => [Math.sin(a) * r, y + Math.cos(a) * r, z]), 0.0046, GOLD, CHEST, 6, true); ball(0, y, z, r * 0.82, has.has('gem') ? glow(tier === 'creator' ? 0xffb020 : tier === 'grand' ? 0xff3050 : 0x40e0ff, 2.6) : GOLD, CHEST, 0.6);
    for (const s of [1, -1]) rod(Array.from({ length: 13 }, (_, i) => { const t = i / 12, x = s * lerp(r, 0.13 * k, t), yy = lerp(y, B.shoulder(0.13 * k) - 0.012, t) - Math.sin(t * Math.PI) * 0.022; return [x, yy, B.front(x, Math.min(yy, neck - 0.05 * k)) * (1 - t * 0.35) + 0.012]; }), 0.0042, GOLD, CHEST, 6);
  }
  if (big) for (const s of [1, -1]) S.sheet(3, 24, (u, v) => { const y = lerp(neck - 0.09 * k, yW + 0.032, v), x = s * (lerp(0.075, 0.034, ease(v * 1.2)) * k + (u - 0.5) * 0.026 * s), z = B.front(x, y) + 0.008; return [x, y, z, CHEST, HIPS, ease((v - 0.45) * 2)]; }, GOLD);
  if (has.has('crown')) { // 冠
    const h = B.head, rx = h.x + 0.007, rz = (h.z1 - h.z0) / 2 + 0.007, cz = (h.z1 + h.z0) / 2, y0 = h.line - 0.006, n = 8, tall = (big ? 0.075 : 0.058) * k, p = (a, y, o = 0) => [Math.sin(a) * (rx + o), y - Math.cos(a) * 0.004, cz + Math.cos(a) * (rz + o), HEAD]; for (const o of [0, -0.005]) S.sheet(64, 5, (u, v) => { const a = (o ? 1 - u : u) * TAU, t = Math.abs(((a / TAU) * n) % 1 - 0.5) * 2, tip = 0.022 + (tall - 0.022) * t ** 1.7, f = 1 - v; return p(a, y0 + f * tip, o + f * tip * 0.2); }, GOLD, true);
    rod(ring(40, (a) => p(a, y0 + 0.003, 0.002)), 0.0042, GOLD, HEAD, 6, true); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = p(a, y0 + tall + 0.004, tall * 0.2), g = p(a + TAU / n / 2, y0 + 0.013, 0.003), c = p(a, y0 + 0.024, 0.006); ball(q[0], q[1], q[2], 0.0062, GOLD, HEAD); ball(g[0], g[1], g[2], 0.0052, [0xf0f0ff, 0.12, 0.1, 0.25], HEAD); ball(c[0], c[1], c[2], 0.0078, glow(i % 2 ? 0x2060ff : 0xff2040, 0.7), HEAD); }
  }
  if (has.has('halo')) { const h = B.head, y = h.top + (big ? 0.12 : 0.1) * k, r = (big ? 0.17 : 0.135) * k, m = glow(big ? 0xffc040 : 0xfff0c0, 3.2); rod(ring(48, (a) => [Math.sin(a) * r, y + Math.cos(a) * -0.02, -0.01 + Math.cos(a) * r]), 0.0062, m, HEAD, 8, true); if (big) { rod(ring(48, (a) => [Math.sin(a) * r * 1.22, y + Math.cos(a) * -0.024, -0.01 + Math.cos(a) * r * 1.22]), 0.0028, m, HEAD, 6, true); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, q = (t) => [Math.sin(a) * r * t, y - Math.cos(a) * 0.022, -0.01 + Math.cos(a) * r * t]; rod([q(1.04), q(1.2), q(i % 3 ? 1.3 : 1.48)], 0.003, m, HEAD, 5); } } }
  const hard = S.tris();
  if (has.has('coat')) { // 長いコートのすそ: 腰から、ひざの下まで。前は開く
    const y1 = B.H * 0.21, L = yW - y1; for (const out of [0.006, 0]) S.sheet(44, 14, (u0, v) => { const u = out ? 1 - u0 : u0, gap = lerp(0.2, 0.42, v), a = lerp(gap, TAU - gap, u), y = yW - 0.012 - v * L, base = B.r(a, Math.max(y, B.H * 0.5)), r = base + 0.02 + out + v * (0.066 + 0.04 * Math.cos(a)) * k + Math.sin(a * 11) * 0.011 * v, x = Math.sin(a) * r, w = lerp(0, TAU - gap * 2, 0.5) * r, e = Math.min(u, 1 - u) * w * 2; return [x, y, B.zc + Math.cos(a) * r, HIPS, x > 0 ? LEGL : LEGR, 0.72 * ease(v * 1.5) * ease(Math.abs(x) / 0.13), 0.35 * v * v, e, (1 - v) * L, a * 0.3]; }, [out ? D.main : D.back, 0.72, 0, 0, out ? 1 : 3]);
  }
  if (D.cape) { // マント
    const L = Math.min(D.cape * k, neck - B.H * 0.075), nv = 26, half = 0.172 * k, zs = []; let z = 9; for (let j = 0; j <= 60; j++) { z = Math.min(z, B.back(0.05, neck - 0.09 * k - (j / 60) * L * 0.62)); zs.push(z); } S.sheet(30, nv, (u, v) => {
      const q = u * 2 - 1, s = v * L, W = half + (0.105 + 0.06 * L) * ease(v * 1.1) * k, x = q * W, x0 = q * half, y0 = B.shoulder(Math.max(0.05, Math.abs(x0))) + 0.014, turn = 0.15 * k, t = sat(s / turn), zb = zs[Math.min(60, Math.round(sat((s - turn) / (L * 0.62)) * 60))] - 0.024 - 0.012 * (1 - q * q), a = (t * Math.PI) / 2; let y = y0 - (1 - Math.cos(a)) * turn * 0.62, zz = lerp(0.012 + 0.03 * Math.abs(q) ** 3, zb, Math.sin(a)); if (s > turn) { y -= s - turn; zz = zb - (s - turn) * (big ? 0.12 : 0.075); }
      const fold = Math.sin(q * 15 + Math.sin(q * 5) * 1.2) * 0.02 * ease((v - 0.08) * 1.5) * k; zz += fold + q * q * 0.05 * ease(v * 1.6); return [x, y, zz, CHEST, HANG, ease((v - 0.05) * 2.2), v, (1 - Math.abs(q)) * W, (1 - v) * L, x]; }, [D.main, 0.82, 0, 0, 1]);
  }
  return { ...S.done(), hard, back: rgb(D.back), trim: rgb(D.trim), hang: [0, neck - 0.03 * k, pv[3][2]], len: D.cape * k };
}
