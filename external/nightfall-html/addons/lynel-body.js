// ライネルの体の形（three に依存しない計算だけ）。管（loft）をつないで、腐って肋骨が見える馬の胴体・脚・角・弓を作る。
// 向きは +z がプレイヤー側。色は頂点ごと。返すのは { pos, col, uv, idx }。
const BP = Math.PI * 2, HIDE = [0.075, 0.042, 0.03], HAIR = [0.018, 0.012, 0.011], FLESH = [0.23, 0.022, 0.018], ROT = [0.10, 0.095, 0.045], BONE = [0.56, 0.47, 0.33], HOOF = [0.03, 0.026, 0.026], WOOD = [0.11, 0.055, 0.024];
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }, fade = (t) => t * t * (3 - 2 * t), blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), clip = (v) => Math.max(0, Math.min(1, v));
/** なめらかな 3D の乱数 0〜1 */
export function grain(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = fade(x - X), v = fade(y - Y), w = fade(z - Z), l = (a, b, t) => a + (b - a) * t, h = (i, j, k) => hash(X + i, Y + j, Z + k); return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w); }
const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** 部品をためる箱。keys = [x, y, z, 横の太さ, 縦の太さ] の列をなめらかにつないだ管を足す。shape(角度, 進み, 点) = ふくらみ（m）、paint(…, ふくらみ) = 色 */
export function mold() {
  const pos = [], col = [], uv = [], idx = [];
  return {
    pos, col, uv, idx,
    tube(keys, { rings = 10, seg = 10, side = [1, 0, 0], shape = () => 0, paint = () => HIDE } = {}) {
      const at = (i) => keys[Math.max(0, Math.min(keys.length - 1, i))], start = pos.length / 3, P = []; let far = 0, last = [0, 0, 1];
      for (let r = 0; r <= rings; r++) { const q = (r / rings) * (keys.length - 1), i = Math.min(keys.length - 2, Math.floor(q)); P.push(at(i).map((_, k) => (k > 2 ? Math.max(0.003, cat(at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k], q - i)) : cat(at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k], q - i)))); }
      P.forEach((p, r) => {
        const a = P[Math.max(0, r - 1)], b = P[Math.min(rings, r + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...t); for (let k = 0; k < 3; k++) t[k] = L > 1e-4 ? t[k] / L : last[k]; last = t; if (r) far += Math.hypot(p[0] - P[r - 1][0], p[1] - P[r - 1][1], p[2] - P[r - 1][2]); const dot = side[0] * t[0] + side[1] * t[1] + side[2] * t[2], s = side.map((v, k) => v - t[k] * dot), M = Math.hypot(...s) || 1; for (let k = 0; k < 3; k++) s[k] /= M; const n = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
        for (let j = 0; j <= seg; j++) { const g = (j / seg) * BP, c = Math.cos(g), d = Math.sin(g), base = [0, 1, 2].map((k) => p[k] + s[k] * c * p[3] + n[k] * d * p[4]), e = shape(g, r / rings, base), o = base.map((v, k) => v + (s[k] * c + n[k] * d) * e); pos.push(...o); col.push(...paint(g, r / rings, o, e)); uv.push(far * 0.5, (j / seg) * BP * p[3] * 0.9); }
      });
      const w = seg + 1; for (let r = 0; r < rings; r++) for (let j = 0; j < seg; j++) { const a = start + r * w + j, b = a + w; idx.push(a, a + 1, b, a + 1, b + 1, b); } return this;
    },
  };
}
const rough = (p, k = 6) => grain(p[0] * k + 9, p[1] * k, p[2] * k);
const hide = (p) => { const n = rough(p, 3.2), m = rough(p, 9); return blend(blend(HIDE, HAIR, clip(m * 1.3 - 0.2)), ROT, clip((n - 0.62) * 5)); };
const spike = (m, x, y, z, l, lean, w, color) => m.tube([[x, y, z, w, w], [x, y + l * 0.55, z - lean * 0.45, w * 0.7, w * 0.7], [x, y + l, z - lean, 0.004, 0.004]], { rings: 4, seg: 5, paint: () => color });

/** 胴体＋人の腰につながる首もと。脇腹は裂けて、肋骨と肉が見える。胸には牙の並んだ縦の口 */
export function trunk() {
  const m = mold(), maw = (p) => (p[2] > 0.4 ? Math.hypot(p[0] / 0.2, (p[1] - 1.5) / 0.34) : 9), open = (p) => clip(1.25 - Math.hypot((p[2] + 0.72) / 0.62, (p[1] - 1.42) / 0.34)) * (p[0] > 0 ? 1 : 0.55), rib = (z) => Math.max(0, Math.cos(((z + 0.02) / 0.2) * BP)) ** 2;
  m.tube([[0, 1.5, 0.78, 0.06, 0.08], [0, 1.47, 0.66, 0.4, 0.44], [0, 1.5, 0.3, 0.57, 0.58], [0, 1.48, -0.25, 0.56, 0.56], [0, 1.42, -0.85, 0.52, 0.52], [0, 1.47, -1.45, 0.42, 0.4], [0, 1.53, -1.95, 0.52, 0.5], [0, 1.52, -2.35, 0.47, 0.46], [0, 1.5, -2.62, 0.2, 0.22], [0, 1.5, -2.68, 0.02, 0.02]], { rings: 46, seg: 26,
    shape: (g, t, p) => { const o = open(p), sideways = Math.abs(Math.cos(g)), rz = p[2] < 0.2 && p[2] > -1.5 ? sideways * clip((p[2] + 1.5) * 3) : 0; const h = maw(p); return (h < 1 ? -0.16 * (1 - h * h) : h < 1.5 ? 0.05 * (1.5 - h) * 2 : 0) + (rough(p, 3) - 0.5) * 0.07 + (rough(p, 11) - 0.5) * 0.02 + rib(p[2]) * 0.032 * rz - o * 0.10 * (1 - rib(p[2]) * 0.9); },
    paint: (g, t, p) => { const o = open(p), r = rib(p[2]), h = maw(p); if (h < 1.6) return blend(blend([0.03, 0.002, 0.003], FLESH, clip(h * 1.5 - 0.5)), hide(p), clip((h - 1.05) * 2)); return o > 0.12 ? blend(blend(hide(p), FLESH, clip(o * 3)), BONE, clip(o * 2.4) * clip(r * 1.7 - 0.5) * (0.55 + 0.45 * rough(p, 14))) : blend(hide(p), FLESH, clip((rough(p, 2.4) - 0.7) * 5)); } });
  m.tube([[0, 1.35, 0.2, 0.5, 0.42], [0, 1.85, 0.24, 0.46, 0.4], [0, 2.2, 0.12, 0.38, 0.32], [0, 2.52, 0.04, 0.33, 0.26], [0, 2.62, 0.03, 0.1, 0.08]], { rings: 12, seg: 18, shape: (g, t, p) => (rough(p, 5) - 0.5) * 0.09, paint: (g, t, p) => blend(blend(hide(p), HAIR, 0.35), FLESH, clip((t - 0.55) * 3 + (rough(p, 7) - 0.5) * 1.6)) });
  for (let i = 0; i < 18; i++) { const a = (i / 18) * BP + 0.1, l = 0.13 + 0.09 * hash(i, 6, 6), c = Math.cos(a), d = Math.sin(a), z = 0.72 - Math.abs(d) * 0.13; m.tube([[c * 0.21, 1.5 + d * 0.36, z, 0.026, 0.026], [c * (0.2 - l * 0.35), 1.5 + d * (0.34 - l * 0.35), z + 0.09, 0.019, 0.019], [c * (0.2 - l), 1.5 + d * (0.34 - l), z + 0.11, 0.004, 0.004]], { rings: 4, seg: 5, side: [-d, c, 0], paint: (g, t) => blend(blend(BONE, FLESH, 0.45), BONE, clip(t * 2)) }); }   // 胸の口の牙
  for (let i = 0; i < 13; i++) { const z = -0.12 - i * 0.185, h = 0.16 + 0.12 * Math.sin((i / 12) * Math.PI) + 0.04 * hash(i, 1, 2); spike(m, (hash(i, 3, 1) - 0.5) * 0.03, 1.93 - Math.max(0, i - 9) * 0.01 - (i > 3 && i < 9 ? 0.06 : 0), z, h, 0.1, 0.035, blend(BONE, FLESH, 0.18 + 0.2 * hash(i, 5, 5))); }   // 背骨のとげ
  for (let i = 0; i < 22; i++) { const a = (i / 22) * BP, x = Math.cos(a) * 0.42, z = 0.16 + Math.sin(a) * 0.36, l = 0.3 + 0.26 * hash(i, 8, 1); m.tube([[x, 2.12, z, 0.05, 0.05], [x * 1.22, 2.12 - l * 0.5, z + Math.sin(a) * 0.09, 0.05, 0.04], [x * 1.26, 2.12 - l, z + Math.sin(a) * 0.08, 0.004, 0.004]], { rings: 4, seg: 5, paint: () => HAIR }); }   // たてがみ
  return m;
}
/** 脚。front = 前脚か、bare = すねの骨が見える脚か。上（付け根が原点）と下（ひざが原点）を分けて返す */
export function leg(front, bare) {
  const up = mold(), low = mold(), skin = (g, t, p) => blend(hide(p), FLESH, clip((rough(p, 4) - 0.66) * 5)), lump = (g, t, p) => (rough(p, 6) - 0.5) * 0.035, knee = front ? [0, -0.68, 0.06] : [0, -0.72, -0.26];
  up.tube(front ? [[0, 0.2, -0.02, 0.1, 0.12], [0, 0, 0, 0.2, 0.25], [0, -0.32, 0.03, 0.14, 0.17], [0, -0.6, 0.06, 0.09, 0.1], [0, -0.74, 0.06, 0.07, 0.08]] : [[0, 0.22, 0, 0.1, 0.14], [0, 0, 0.02, 0.23, 0.33], [0, -0.32, 0.08, 0.17, 0.21], [0, -0.58, -0.14, 0.09, 0.1], [0, -0.76, -0.28, 0.07, 0.08]], { rings: 11, seg: 12, shape: lump, paint: skin });
  const e = front ? 0.62 : 0.6, z = front ? -0.02 : 0.1; low.tube([[0, 0.04, 0, 0.08, 0.09], [0, -0.1, 0.005, bare ? 0.04 : 0.065, bare ? 0.045 : 0.075], [0, -e * 0.55, z * 0.5, bare ? 0.034 : 0.05, bare ? 0.038 : 0.058], [0, -e * 0.86, z, 0.07, 0.075], [0, -e, z + 0.05, 0.06, 0.07]], { rings: 11, seg: 10, shape: (g, t, p) => (bare ? 0.2 : 0.6) * lump(g, t, p), paint: bare ? (g, t, p) => (t > 0.12 && t < 0.75 ? blend(BONE, FLESH, clip((rough(p, 12) - 0.45) * 2)) : FLESH) : skin });
  const bottom = front ? 0.77 : 0.76; low.tube([[0, -e + 0.03, z + 0.07, 0.075, 0.085], [0, -bottom + 0.03, z + 0.07, 0.115, 0.14], [0, -bottom + 0.004, z + 0.07, 0.11, 0.135], [0, -bottom, z + 0.07, 0.01, 0.01]], { rings: 6, seg: 10, paint: () => HOOF });
  return { up, low, knee };
}
export function tail() { const m = mold(); for (let i = 0; i < 7; i++) { const x = (hash(i, 2, 9) - 0.5) * 0.24, l = 0.85 + hash(i, 4, 4) * 0.45; m.tube([[x * 0.2, 0, 0, 0.05, 0.05], [x * 0.7, -0.12, -0.28, 0.055, 0.05], [x * 1.3, -l * 0.6, -0.42, 0.045, 0.04], [x * 1.6, -l, -0.36, 0.004, 0.004]], { rings: 8, seg: 5, paint: () => HAIR }); } return m; }
/** 角 2 本（枝つき）。原点は頭の中心 */
export function horns() {
  const m = mold(), bone = (g, t, p) => blend(blend(BONE, HIDE, clip(0.75 - t * 1.1)), HIDE, clip((rough(p, 16) - 0.55) * 1.6)), knob = (g, t, p) => (rough(p, 18) - 0.5) * 0.02;
  for (const s of [-1, 1]) {
    m.tube([[s * 0.08, 0, 0, 0.055, 0.055], [s * 0.26, 0.16, -0.05, 0.052, 0.052], [s * 0.47, 0.42, -0.08, 0.042, 0.042], [s * 0.45, 0.78, 0.02, 0.028, 0.028], [s * 0.34, 1.0, 0.12, 0.004, 0.004]], { rings: 14, seg: 7, side: [0, 0, 1], shape: knob, paint: bone });
    for (const [x, y, z, X, Y, Z] of [[0.3, 0.2, -0.05, 0.4, 0.32, 0.3], [0.46, 0.42, -0.08, 0.78, 0.6, 0.02], [0.47, 0.62, -0.03, 0.68, 0.9, -0.06]]) m.tube([[s * x, y, z, 0.036, 0.036], [s * (x + X) * 0.52, (y + Y) * 0.48, (z + Z) * 0.55, 0.027, 0.027], [s * X, Y, Z, 0.004, 0.004]], { rings: 6, seg: 6, side: [0, 0, 1], paint: bone });
  }
  return m;
}
export function bow() { const m = mold(); m.tube([[0, 1.0, -0.12, 0.012, 0.012], [0, 0.82, 0.06, 0.028, 0.034], [0, 0.4, 0.26, 0.036, 0.045], [0, 0, 0.2, 0.042, 0.05], [0, -0.4, 0.26, 0.036, 0.045], [0, -0.82, 0.06, 0.028, 0.034], [0, -1.0, -0.12, 0.012, 0.012]], { rings: 20, seg: 7, shape: (g, t, p) => (rough(p, 9) - 0.5) * 0.02, paint: (g, t, p) => blend(WOOD, BONE, clip(Math.abs(t - 0.5) * 5 - 1.8)) }); m.tube([[0, 0.98, -0.12, 0.006, 0.006], [0, -0.98, -0.12, 0.006, 0.006]], { rings: 1, seg: 4, paint: () => BONE }); return m; }
