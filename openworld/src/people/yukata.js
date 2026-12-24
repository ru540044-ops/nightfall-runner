// ゆかたと着物の形（純ロジック）: えり・そで・帯・すそ。階級の服（admin/dress.js）と同じ道具と骨を使う。すその下半分は最後に並べて、座る時は消す
import { ARML, ARMR, CHEST, FOREL, FORER, HIPS, LEGL, LEGR, builder } from '../admin/dress.js';

/** main 布・pat 柄の色・obi 帯・line 帯の線・in えりの中・kind 5 七宝 / 6 しま・knot 後ろの結び 0 平たい / 1 お太鼓 / 2 ちょう結び */
export const ROBES = {
  yuA: { main: 0xe9e6db, pat: 0x24406a, obi: 0x24406a, line: 0xd8d2c0, in: 0xf4f1e8, kind: 5, knot: 0 },
  yuB: { main: 0x223a5e, pat: 0xd8dce4, obi: 0xa2382c, line: 0xe8c860, in: 0xe4e2da, kind: 5, knot: 2 },
  yuC: { main: 0x4a5a48, pat: 0xc8cdb4, obi: 0x2a2620, line: 0x8a8468, in: 0xe4e2da, kind: 6, knot: 0 },
  yuD: { main: 0xe8dce0, pat: 0xb0506a, obi: 0x7a2a4a, line: 0xf0d8a0, in: 0xf8f4f0, kind: 5, knot: 2 },
  okami: { main: 0x4a2c50, pat: 0x7d5a86, obi: 0xc8a04a, line: 0x7a2a2a, in: 0xf8f6f2, kind: 6, knot: 1 },
  staff: { main: 0x8a3f38, pat: 0xb87468, obi: 0xe0d6bc, line: 0x8a3f38, in: 0xf8f6f2, kind: 6, knot: 1 },
};
export const isRobe = (t) => !!ROBES[t];
const hex = (c) => [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => +(v ** 2.2).toFixed(4)), ease = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
/** 下に着ている服の色も、ゆかたの色にそろえる（すき間から見えても、布に見える） */
export const tintOf = (t) => hex(ROBES[t].main);
export function robeOf(id, B) {
  const D = ROBES[id], S = builder(), k = B.H / 1.76, pv = B.piv, neck = pv[3][1], yW = pv[1][1] - 0.02 * k, hip = pv[13][1], arm = pv[6], elbow = pv[7], hand = pv[8], CL = [D.main, 0.86, 0, 0, D.kind], PLAIN = [D.main, 0.86, 0], yT = neck - 0.035 * k;
  { // 胴: えりの合わせ目だけ、少し開ける
    const y1 = hip - 0.05 * k; S.sheet(36, 14, (u, v) => { const y = lerp(yT, y1, v), g = 0.42 * (1 - ease((yT - y) / (0.17 * k))), a = lerp(g, TAU - g, 1 - u), r = B.r(a, y) + 0.013 + 0.006 * Math.sin(a * 2 + 1) ** 2, low = ease((yW - y) / 0.1); return [Math.sin(a) * r, y, B.zc + Math.cos(a) * r, CHEST, HIPS, ease((neck - 0.2 * k - y) / (neck - 0.2 * k - yW)), 0, 9, 9, a * 0.16 + low * 0]; }, CL);
  }
  // えり: 白い半えりと、布のえり。左を上に重ねる
  for (const [s, up] of [[-1, 0], [1, 0.005]]) for (const [w, off, lift, m] of [[0.052, 0, 0.006, PLAIN], [0.02, 0.031, 0.0085, [D.in, 0.8, 0]]]) S.sheet(3, 26, (u, v) => { const y = lerp(neck - 0.012 * k, yW + 0.06, v), c = s * lerp(0.07, -0.028, ease(v * 1.05)) * k, x = c + s * ((u - 0.5) * w - off * (1 - v * 0.6)) * k; return [x, y, Math.max(B.front(x, Math.min(y, neck - 0.05 * k)), 0.02) + 0.013 + lift + up, CHEST, HIPS, ease((neck - 0.2 * k - y) / (neck - 0.2 * k - yW)), 0, 9, 9, u * w]; }, m);
  for (const [r0, h, m] of [[0.02, 0.036, PLAIN], [0.012, 0.044, [D.in, 0.8, 0]]]) S.sheet(18, 3, (u, v) => { const a = lerp(0.85, TAU - 0.85, 1 - u), y = neck - 0.028 * k + h * k * (1 - v) * (0.4 + 0.6 * Math.sin(((a - 0.85) / (TAU - 1.7)) * Math.PI)), r = 0.066 * k + r0; return [Math.sin(a) * r * 1.04, y, pv[3][2] - 0.012 + Math.cos(a) * r, CHEST]; }, m);
  { // 帯と結び
    const h = (D.knot === 1 ? 0.15 : D.knot === 2 ? 0.13 : 0.085) * k, y0 = yW - h * 0.35, R = (a) => B.r(a, yW) + 0.026, hoop = (a0, a1, o, m) => S.sheet(32, 4, (u, v) => { const a = u * TAU, r = R(a) + o + Math.sin(v * Math.PI) * 0.005; return [Math.sin(a) * r, lerp(a1, a0, v), B.zc + Math.cos(a) * r, HIPS]; }, m, true); hoop(y0, y0 + h, 0, [D.obi, 0.6, 0]); hoop(y0 + h * 0.42, y0 + h * 0.58, 0.004, [D.line, 0.5, 0]);
    const zb = B.zc - R(Math.PI), pad = (w, hh, y, d) => S.sheet(8, 8, (u, v) => { const x = u * 2 - 1, q = 1 - v * 2, e = Math.max(Math.abs(x), Math.abs(q)); return [x * w, y + q * hh, zb - d * (1 - e ** 4) + 0.004, HIPS]; }, [D.obi, 0.6, 0]); if (D.knot === 1) { pad(0.13 * k, 0.12 * k, yW + 0.05, 0.07); pad(0.1 * k, 0.035 * k, yW - 0.1, 0.05); } else if (D.knot === 2) { for (const s of [-1, 1]) S.sheet(8, 6, (u, v) => { const x = u, q = 1 - v * 2, w = 0.02 + 0.055 * Math.sin(x * 2.1); return [s * x * 0.15 * k * (s > 0 ? 1 : 1), yW + 0.055 + q * w * k, zb - 0.02 - 0.045 * Math.sin(x * 2.6) * (1 - q * q * 0.6), HIPS]; }, [D.obi, 0.6, 0]); pad(0.024 * k, 0.04 * k, yW + 0.055, 0.065); } else pad(0.05 * k, 0.035 * k, yW + 0.01, 0.04);
  }
  for (const s of [1, -1]) { // そで: ひじの先まで。後ろがわを長くたらす
    const A = s > 0 ? ARML : ARMR, F = s > 0 ? FOREL : FORER, y0 = arm[1] + 0.045 * k, yE = elbow[1], y1 = lerp(yE, hand[1], 0.5); S.sheet(20, 12, (u, v) => { const y = lerp(y0, y1, v), t = y > yE ? (arm[1] - y) / (arm[1] - yE) : 1 + (yE - y) / (yE - hand[1]), cx = t < 1 ? lerp(arm[0], elbow[0], Math.max(0, t)) : lerp(elbow[0], hand[0], t - 1), cz = t < 1 ? lerp(arm[2], elbow[2], Math.max(0, t)) : lerp(elbow[2], hand[2], t - 1), a = u * TAU * s, w = ease(v * 1.3), c = Math.cos(a), rx = lerp(0.05, 0.072, w) * k * (v < 0.08 ? 0.75 + v * 3 : 1), rz = (c > 0 ? lerp(0.06, 0.075, w) : lerp(0.068, 0.15, w * w)) * k * (v < 0.08 ? 0.8 + v * 2.5 : 1); return [s * cx + Math.sin(a) * rx, y, cz + c * rz, A, F, ease((yE + 0.05 - y) / 0.1), 0, 9, 9, a * 0.09]; }, CL, true);
  }
  // すそ: 足の付け根から。座る時は、ひざまで（hard の中）
  const yK = pv[14][1], yF = 0.075 * k, skirt = (a0, a1, nv) => S.sheet(40, nv, (u, v) => { const a = (1 - u) * TAU, y = lerp(a0, a1, v), d = (hip + 0.03 - y) / (hip - yF), base = Math.max(B.r(a, hip - 0.02), B.r(a, hip - 0.09), B.r(a, hip + 0.04)), rx = lerp(base + 0.024, 0.18 * k, ease(d * 1.1)), rz = lerp(base + (Math.cos(a) > 0 ? 0.04 : 0.028), 0.15 * k, ease(d * 1.1)), x = Math.sin(a) * rx, q = Math.max(-1, Math.min(1, x / 0.085)); return [x, y, B.zc * (1 - d) + Math.cos(a) * rz + (a > 0.2 && a < 0.9 ? 0.006 : 0), LEGL, LEGR, 0.5 - 0.5 * q, 0, 9, 9, a * 0.16]; }, CL, true);
  skirt(hip + 0.03, yK - 0.03, 10); const hard = S.tris(); skirt(yK - 0.03, yF, 9);
  return { ...S.done(), hard, back: hex(D.main).map((v) => v * 0.6), trim: hex(D.pat), hang: [0, neck - 0.03 * k, pv[3][2]], len: 0 };
}
