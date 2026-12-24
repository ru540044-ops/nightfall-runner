// 車の形（純ロジック）。輪切りの線を前から後ろへなめらかにつないで車体を作り、ライト・窓・線は車体の面に沿って貼る。
// 正面 = +z、地面 = 0。頂点の「質感の番号」に、下の KIND を入れる（色はゲームが 1 台ごとに変える）
import { createMesher } from '../world/jp/mesh.js';

export const KIND = { paint: 100, matte: 101, glass: 102, chrome: 103, head: 104, tail: 105, left: 106, right: 107, rubber: 108, rim: 109, dark: 110, sign: 111, second: 112, cabin: 113 };
const lerp = (a, b, t) => a + (b - a) * t, sat = (v) => Math.max(0, Math.min(1, v)), smooth = (t) => t * t * (3 - 2 * t);
/** 点 [[z, 値], …] をなめらかにつないだ値 */
export const curve = (list, z) => { if (z >= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (z >= list[i][0]) { const [a, p] = list[i - 1], [b, q] = list[i]; return lerp(p, q, smooth((a - z) / (a - b))); } return list[list.length - 1][1]; };
const SECT = [[0.9, 0, 0], [0.975, 0.1, 0], [1, 0.34, 0], [1, 0.6, 0], [0.975, 0.82, 0], [0.93, 0.955, 0], [0.84, 1, 0], [0.45, 1, 0.75], [0, 1, 1]], ROWS = SECT.length - 1;

/** open: [前, 後ろ, 床の高さ] = 屋根の無い車。室内の分だけ上の面を床まで下げ、窓は前の枠だけにする */
/** o: { L 長さ, W 半分の幅, H 屋根, belt 肩の高さの線, front/rear 前後の車軸 z, R 車輪の半径, sill 床下, cab: [前窓の下, 屋根の前, 屋根の後ろ, 後ろ窓の下], tumble 窓の傾き, box 四角さ } fine = 細かく作るか */
export function carBody(o, fine = true) {
  const M = createMesher(0, 0), { L, W, H, belt, front, rear, R, sill = 0.2 } = o, nose = o.nose || 0.62, tail = o.tail || 0.42, nf = o.nf || 3, nr = o.nr || 4, lean = o.lean || [0.14, 0.1], rings = [];
  const arch = (z) => { let y = sill; for (const a of [front, rear]) { const d = Math.abs(z - a), r = R * 1.17; if (d < r) y = Math.max(y, R + Math.sqrt(r * r - d * d)); } return y; }, flare = (z) => { let f = 0; for (const a of [front, rear]) f = Math.max(f, 1 - sat((Math.abs(z - a) - R * 0.9) / (R * 0.8))); return 0.022 * smooth(f); };
  const na = fine ? 9 : 4; for (let i = 0; i <= na; i++) { const t = (i / na) * 1.5708; rings.push([L / 2 - nose * (1 - Math.max(0, Math.cos(t)) ** (2 / nf)), Math.sin(t) ** (2 / nf), 1 - i / na]); }
  const zs = new Set(), z0 = L / 2 - nose, z1 = -L / 2 + tail, n = fine ? 22 : 6; for (let i = 1; i < n; i++) zs.add(lerp(z0, z1, i / n)); for (const a of [front, rear]) for (let i = 0; i <= (fine ? 12 : 4); i++) { const z = a - Math.cos((i / (fine ? 12 : 4)) * Math.PI) * R * 1.17; if (z < z0 - 0.01 && z > z1 + 0.01) zs.add(z); } if (o.open) for (const z of [o.open[0] + 0.012, o.open[0], o.open[1], o.open[1] - 0.012]) zs.add(z);
  for (const z of [...zs].sort((a, b) => b - a)) rings.push([z, 1, 0]); for (let i = na; i >= 0; i--) { const t = (i / na) * 1.5708; rings.push([-L / 2 + tail * (1 - Math.max(0, Math.cos(t)) ** (2 / nr)), Math.sin(t) ** (2 / nr), -(1 - i / na)]); }
  /** 車体の表面の点。q = 輪切りの番号（小数）、v = 下から上の段（0..ROWS）、s = 右 1・左 -1 */
  const at = (q, v, s = 1, out = 0) => {
    const i = Math.min(rings.length - 2, Math.max(0, Math.floor(q))), f = q - i, z = lerp(rings[i][0], rings[i + 1][0], f), w = lerp(rings[i][1], rings[i + 1][1], f), e = lerp(rings[i][2], rings[i + 1][2], f), y1 = curve(belt, z), y0 = Math.min(y1 - 0.08, arch(z) + Math.abs(e) * 0.04), a = Math.min(ROWS - 1, Math.floor(v)), g = v - a, p = SECT[a], r = SECT[a + 1];
    const kx = lerp(p[0], r[0], g), ky = lerp(p[1], r[1], g), crown = lerp(p[2], r[2], g) * (o.crown ?? 0.045) * (1 - Math.abs(e)), x = W * w * kx + (v < 4 ? flare(z) * w : 0), y = y0 + (y1 - y0) * ky + crown, back = e > 0 ? -lean[0] * ky ** 2 * e : e < 0 ? lean[1] * ky ** 2 * -e : 0; if (o.open && v > 6 && z <= o.open[0] && z >= o.open[1]) { const t = Math.min(1, v - 6), w2 = v > 7 ? 8 - v : 1; return [s * W * w * (v > 7 ? 0.8 * w2 : lerp(0.84, 0.8, t)), lerp(y1, o.open[2], t), z]; } return [s * (x + out * (e === 0 ? 1 : w)), y + (v > 6 ? out : 0), z + back + (e > 0 ? out : e < 0 ? -out : 0)];
  };
  /** 面を 1 枚貼る。g(a, b) → [x, y, z]（a, b は 0..1）。表の向きは自分で判断する */
  const skin = (na2, nb, g, c, l, k = 1) => { const p = g(0.5, 0.5), a = g(0.52, 0.5), b = g(0.5, 0.52), u = a.map((v, i) => v - p[i]), w = b.map((v, i) => v - p[i]), nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], c0 = [0, 0.75, p[2] * 0.72], d = nn.reduce((s, v, i) => s + v * (p[i] - c0[i]), 0); M.sheet(na2, nb, (i, j) => { const q = g(i / na2, j / nb); return [q[0], q[1], q[2], 0, 0, typeof k === 'function' ? k(q) : k]; }, c, l, d < 0); };
  const N = rings.length - 1, ringOf = (z) => { for (let i = 0; i < N; i++) if (rings[i][0] >= z && rings[i + 1][0] <= z) return i + (rings[i][0] - z) / Math.max(1e-6, rings[i][0] - rings[i + 1][0]); return z > 0 ? 0 : N; };
  // 車体の皮（右の下 → 上 → 左の下）
  M.sheet(ROWS * 2, N, (i, j) => { const v = i <= ROWS ? i : ROWS * 2 - i, p = at(j, v, i <= ROWS ? 1 : -1); return [...p, 0, 0, 0.72 + 0.3 * sat((p[1] - 0.15) / 0.5)]; }, 0xffffff, KIND.paint, true);
  const patch = (q0, q1, v0, v1, c, l, out = 0.006, na2 = 6, nb = 3, both = true) => { for (const s of both ? [1, -1] : [1]) skin(na2, nb, (a, b) => at(lerp(q0, q1, a), lerp(v0, v1, b), s, out), c, l); };
  // 車輪の入る穴の中と、床下
  for (const a of [front, rear]) for (const s of [1, -1]) { const r = R * 1.17; M.sheet(10, 1, (i, j) => { const t = (i / 10) * Math.PI; return [s * (j ? W * 0.52 : W * 0.93), R + Math.sin(t) * r, a - Math.cos(t) * r, 0, 0, 0.5]; }, 0x0b0c0d, KIND.dark, s < 0); if (fine) M.sheet(10, 1, (i, j) => { const t = (i / 10) * Math.PI; return [s * W * 0.52, j ? R * 0.72 : R + Math.sin(t) * r, a - Math.cos(t) * r, 0, 0, 0.5]; }, 0x0b0c0d, KIND.dark, s < 0); }
  M.box(0, sill + 0.06, 0, W * 1.7, 0.1, L - Math.max(0.5, nose * 1.5), 0x0a0b0c, KIND.dark);
  // 窓と屋根
  const [cz0, cz1, cz2, cz3] = o.cab, tum = o.tumble || 0.16, gw = (z) => W * (o.glassW || 0.9) * (1 - 0.1 * sat((z - cz1) / Math.max(0.1, cz0 - cz1)) ** 2 - 0.05 * sat((cz2 - z) / Math.max(0.1, cz2 - cz3)) ** 2), base = (z) => curve(belt, z) + 0.01, top = (z) => { const b = base(z), f = z > cz1 ? 1 - sat((z - cz1) / (cz0 - cz1)) ** (o.fw || 1.25) : z < cz2 ? 1 - sat((cz2 - z) / (cz2 - cz3)) ** (o.rw || 1.4) : 1 + (0.02 * (z - cz2) * (cz1 - z)) / ((cz1 - cz2) ** 2 / 4); return b + (H - b) * f; };
  const G = [[0, 0], [0.5, 0.52], [1, 0.9], [1.35, 0.99], [2.6, 1], [9, 1.02]], cab = (z, v, s = 1, out = 0) => { const b = base(z), y = top(z), h = Math.max(0.001, y - b), w0 = gw(z), w1 = w0 - tum * h * 0.95, a = Math.min(4, Math.floor(v)), g = v - a, X = [w0, lerp(w0, w1, 0.45), w1, w1 * 0.93, w1 * 0.55, 0], ky = lerp(G[a][1], G[a + 1][1], g); return [s * (lerp(X[a], X[a + 1], g) + (v < 3 ? out : 0)), b + h * ky + (v >= 2 ? out : 0), z + (z > cz1 && v > 2 ? out * 0.6 : z < cz2 && v > 2 ? -out * 0.6 : 0)]; };
  const strip = (za, zb, va, vb, c, l, out = 0.006, na2 = 8, nb = 2) => { for (const s of [1, -1]) skin(na2, nb, (a, b) => cab(lerp(za, zb, a), lerp(va, vb, b), s, out), c, l); };
  if (!o.open) {
    const cn = fine ? 20 : 7, czs = Array.from({ length: cn + 1 }, (_, i) => lerp(cz0, cz3, i / cn)); M.sheet(10, cn, (i, j) => [...cab(czs[j], i <= 5 ? i : 10 - i, i <= 5 ? 1 : -1), 0, 0, 1], 0x10161a, KIND.glass, true);
    strip(cz1 + 0.02, cz2 - 0.02, 1.9, 5, 0xffffff, KIND.paint, 0.012, fine ? 10 : 3, 4); strip(cz0 - 0.02, cz1, 1.72, 2.6, 0xffffff, KIND.paint, 0.007, 6, 2); strip(cz2, cz3 + 0.02, o.cp || 1.2, 2.7, 0xffffff, KIND.paint, 0.007, 6, 2);
  }
  if (fine) {
    const mid = o.pillar ?? (cz1 + cz2) / 2; if (!o.open) { strip(mid + 0.05, mid - 0.06, 0, 2, 0x0a0b0c, KIND.dark, 0.005, 1, 3); if (o.quarter !== 0) { const zq = o.qz || cz2 + 0.02; strip(zq, zq - (o.quarter || 0.1), 0, 2, 0xffffff, KIND.paint, 0.007, 1, 3); }
    strip(cz0 - 0.1, cz3 + 0.1, -0.0, 0.09, 0x15181a, KIND.chrome, 0.01, 16, 1); }
    // ドアの線・取っ手・下のふち
    for (const z of [cz0 - 0.22, mid, ...(o.doors2 === 0 ? [] : [cz2 + (o.dz || 0.02)])]) { const q = ringOf(z); patch(q - 0.02, q + 0.05, 0.6, 5.4, 0x050606, KIND.dark, 0.003, 1, 6); }
    for (const z of [mid + 0.28, ...(o.doors2 === 0 ? [] : [cz2 + 0.3])]) for (const s of [1, -1]) { const p = at(ringOf(z), 4.35, s, 0.018); M.box(p[0], p[1], p[2], 0.03, 0.026, 0.17, 0xffffff, KIND.paint); }
    patch(ringOf(front - R * 1.2), ringOf(rear + R * 1.2), 0.0, 0.55, 0x101214, KIND.matte, 0.008, 8, 1);
    // ミラー
    for (const s of [1, -1]) { const z = cz0 - 0.36, x = s * (W + 0.1), y = curve(belt, z) + 0.1; M.tube([[s * W * 0.9, y - 0.07, z + 0.02], [x, y - 0.03, z + 0.02]], 0.022, 5, 0x15181a, KIND.dark); M.at2(x + s * 0.02, y, z, () => { M.sheet(8, 4, (i, j) => { const a = (i / 8) * 6.28319, b = (j / 4) * 1.5708; return [Math.cos(a) * 0.115 * Math.cos(b * 0.98), Math.sin(a) * 0.075 * Math.cos(b * 0.98), Math.sin(b) * 0.1, 0, 0, 1]; }, 0xffffff, KIND.paint, false); M.box(0, 0, -0.004, 0.2, 0.125, 0.01, 0x9fb4c0, KIND.chrome); }); }
  }
  // 前の顔と後ろの顔
  const F = o.face, na1 = na; patch(0, na1 * F.grille[0], F.grille[1], F.grille[2], 0x0a0b0c, KIND.dark, 0.008, 5, 3); if (F.intake) patch(0, na1 * F.intake[0], F.intake[1], F.intake[2], 0x0a0b0c, KIND.dark, 0.008, 5, 2);
  const e = N; if (!F.own) { patch(na1 * F.head[0], na1 * F.head[1], F.head[2] - 0.12, F.head[3] + 0.12, 0x101314, KIND.glass, 0.013, 10, 3); patch(na1 * (F.head[0] + 0.05), na1 * (F.head[1] - 0.12), F.head[2], F.head[3], 0xf4f8ff, KIND.head, 0.024, 10, 2); } patch(e - na1 * F.tail[0], e - na1 * F.tail[1], F.tail[2], F.tail[3], 0xff1c12, KIND.tail, 0.01, 7, 3);
  for (const s of [1, -1]) { const l = s > 0 ? KIND.left : KIND.right; if (!F.own) skin(3, 1, (a, b) => at(lerp(na1 * (F.head[1] - 0.12), na1 * F.head[1], a), lerp(F.head[2], F.head[3], b), s, 0.024), 0xff9a20, l); skin(3, 1, (a, b) => at(e - lerp(na1 * F.tail[0], na1 * (F.tail[0] + 0.22), a), lerp(F.tail[2], F.tail[2] + (F.tail[3] - F.tail[2]) * 0.4, b), s, 0.013), 0xff9a20, l); }
  if (F.bar) patch(0, na1 * F.bar[0], F.bar[1], F.bar[2], 0xc8ccd0, KIND.chrome, 0.013, 5, 1); if (F.wing) patch(e, e - na1 * 0.92, 5.2, 5.55, 0x15181a, KIND.matte, 0.02, 5, 1); if (fine) patch(e, e - na1 * 0.8, 0.2, 1, 0x141618, KIND.matte, 0.007, 4, 1);
  const zf = at(0, 1.5)[2] + 0.018, zr = at(N, F.plate || 2.6)[2] - 0.018; M.box(0, at(0, 1.5)[1], zf, 0.33, 0.165, 0.012, 0xf2f2ec, KIND.matte).box(0, at(N, F.plate || 2.6)[1], zr, 0.33, 0.165, 0.012, 0xf2f2ec, KIND.matte); if (fine) { for (let k = -1; k <= 1; k++) for (const [z, y, s] of [[zf, at(0, 1.5)[1], 1], [zr, at(N, F.plate || 2.6)[1], -1]]) M.box(k * 0.075 + 0.02, y - 0.02, z + s * 0.007, 0.045, 0.07, 0.004, 0x1f5a3a, KIND.matte); }
  if (o.extra) o.extra(M, { fine, at, ringOf, cab, curve: (z) => curve(belt, z), KIND, patch, strip, skin, end: N, nose: na, o, across: (w) => { let i = 0; while (i < na - 1 && rings[i + 1][1] < w) i++; return Math.min(na, i + (w - rings[i][1]) / (rings[i + 1][1] - rings[i][1])); } });
  const body = M.verts; for (const [a, st] of [[front, 1], [rear, 0]]) for (const s of [1, -1]) wheel(M, s * (W - (o.in ?? 0.1)), R, a, R, o.tw || 0.2, s, fine, o.rim || 0, o.tone);
  const g = M.done(); g.uv.fill(0); const per = (g.verts - body) / 4; for (let k = 0; k < 4; k++) for (let i = 0; i < per; i++) { const v = body + k * per + i; g.uv[v * 2] = k < 2 ? front : rear; g.uv[v * 2 + 1] = k < 2 ? 2 : 1; } return { ...g, R };
}
/** 車輪 1 つ。x = 外側の面の位置 */
export function wheel(M, x, y, z, R, w, s, fine, style, tone = 0) {
  const n = fine ? 22 : 10, r = R * 0.68, P = [[-0.5, r], [-0.5, R * 0.93], [-0.36, R], [0.36, R], [0.5, R * 0.93], [0.5, r * 1.02], [0.42, r]]; M.sheet(n, P.length - 1, (i, j) => { const a = (i / n) * 6.28319; return [x + s * P[j][0] * w, y + Math.sin(a) * P[j][1], z + Math.cos(a) * P[j][1], 0, 0, 1]; }, 0x111213, KIND.rubber, s > 0);
  const Q = [[0.42, r], [0.34, r * 0.95], [-0.1, r * 0.9]]; M.sheet(n, 2, (i, j) => { const a = (i / n) * 6.28319; return [x + s * Q[j][0] * w, y + Math.sin(a) * Q[j][1], z + Math.cos(a) * Q[j][1], 0, 0, 1 - j * 0.35]; }, tone || 0xb4b8bc, KIND.rim, s > 0); M.sheet(n, 1, (i, j) => { const a = (i / n) * 6.28319; return [x - s * 0.08 * w, y + Math.sin(a) * r * (1 - j), z + Math.cos(a) * r * (1 - j), 0, 0, 0.5]; }, 0x2a2c2e, KIND.rim, s > 0);
  if (!fine) return; const k = style === 1 ? 10 : 5; for (let i = 0; i < k; i++) { const a = (i / k) * 6.28319, C = Math.cos(a), S = Math.sin(a), hw = style === 1 ? 0.018 : 0.026, q = (rr, t, dx) => [x + s * dx * w, y + S * rr + C * t, z + C * rr - S * t]; for (const o of style === 1 ? [0] : [-0.24, 0.24]) { const f = (rr, t, dx) => q(rr, t + o * rr, dx), a0 = f(r * 0.12, -hw, 0.36), a1 = f(r * 0.12, hw, 0.36), b0 = f(r * 0.96, -hw * 0.72, 0.3), b1 = f(r * 0.96, hw * 0.72, 0.3), U = [[0, 0], [0, 0], [0, 0], [0, 0]]; M.quad(s > 0 ? [a0, a1, b1, b0] : [a1, a0, b0, b1], U, tone || 0xd2d6da, KIND.rim); for (const h of [0, 1]) { const p0 = h ? a1 : a0, p1 = h ? b1 : b0, d0 = [p0[0] - s * 0.05, p0[1], p0[2]], d1 = [p1[0] - s * 0.05, p1[1], p1[2]]; M.quad((h ? s > 0 : s < 0) ? [p0, d0, d1, p1] : [p1, d1, d0, p0], U, tone || 0x8a8e92, KIND.rim); } } }
  M.sheet(8, 1, (i, j) => { const a = (i / 8) * 6.28319; return [x + s * 0.38 * w, y + Math.sin(a) * r * 0.2 * (1 - j), z + Math.cos(a) * r * 0.2 * (1 - j), 0, 0, 1]; }, tone || 0xb0b4b8, KIND.rim, s > 0);
}
