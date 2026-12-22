// 敵の色。素材（肌・肉・骨・内臓・布・金属…）ごとに、場所から 色・つや・種類（α）を決める。色は sRGB の 0〜1。
//   α: 1 = そのまま（肌の色を掛ける） / 0.5 = 布（服の色を掛ける） / 0.1 = 光る所
import { cl, ss, mix, add, noise, fbm, veins, cells } from './sdf.mjs'
import { surfaceUV } from './zombie_sculpt.mjs'
export const hex = (h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255], lerp = (a, b, t) => [0, 1, 2].map((k) => mix(a[k], b[k], t)), mul = (a, k) => a.map((v) => v * k), lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11
const pick = (im, u, v) => { const x = cl(u) * (im.w - 1.001), y = cl(v) * (im.h - 1.001), i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = (j * im.w + i) * 3, D = im.d, r = im.w * 3; return [0, 1, 2].map((k) => mix(mix(D[a + k], D[a + 3 + k], f), mix(D[a + r + k], D[a + r + 3 + k], f), g) / 255) }
const BLOOD = hex(0x4a0a08), DRY = hex(0x26080a)

export const MATS = {
  skin(p, n, S, z) {   // 死んだ肌: 写真の肌の細かい明暗 × 死体の色 + まだら・血管・あざ
    const q = surfaceUV(S.G, p), im = z.skin, c = q ? pick(im, ...q.uv) : im.mean, L = cl(lum(c) / im.lum, 0.25, 1.7), sat = c.map((v) => v / (lum(c) || 1)), P = z.pal
    const m = ss(0.38, 0.66, fbm(p, 7)), rot = ss(0.52, 0.7, fbm(add(p, [5, 1, 8]), 11)), far = ss(0.55, 0.9, S.limb ? S.limb(p) : 0)
    let k = lerp(P.a, P.b, m); k = lerp(k, P.rot, rot * (P.rotK ?? 0.7)); k = lerp(k, P.dead || mul(P.rot, 0.55), far * 0.75); k = k.map((v, i) => v * mix(1, sat[i], P.sat ?? 0.35) * mix(0.42, 1, L ** 0.9 * 0.75 + 0.1))
    const v = veins(p, P.vf ?? 26, 0.05) * ss(0.42, 0.6, fbm(add(p, [2, 2, 9]), 6)) * (P.vk ?? 0.7); k = lerp(k, P.vein, v); const pore = fbm(p, 160, 2)
    return { c: mul(k, 0.86 + pore * 0.28), g: (P.wet ?? 0.3) + 0.2 * noise(p[0] * 30, p[1] * 30, p[2] * 30) + v * 0.1, h: pore * 0.25 + v * 0.6 + L * 0.35 }
  },
  flesh(p, n, S, z, o) {   // むき出しの肉: 筋の向きの線と脂の粒
    const d = o && o.dir, s = d ? Math.sin((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) * 420 + fbm(p, 30, 2) * 9) * 0.5 + 0.5 : fbm([p[0] * 2.4, p[1] * 0.55, p[2] * 2.4], 46, 3), f = ss(0.6, 0.72, fbm(p, 38, 2)), deep = fbm(p, 16, 2)
    let c = lerp(hex(0x5a0d0c), hex(0xa83226), s * 0.8); c = lerp(c, hex(0x2c0508), ss(0.45, 0.7, deep)); c = lerp(c, hex(0xc9a070), f * 0.55); if (z.pal.gore) c = lerp(c, z.pal.gore, 0.6); return { c, g: 0.8 + 0.15 * s, h: s * 0.9 }
  },
  muscle(p, n, S, z, o) { const d = (o && o.dir) || [0.25, 1, 0.1], u = p[0] * d[2] * 3 + p[2] * 2.4 + p[0] * 2.1, s = Math.sin(u * 150 + fbm(p, 14, 2) * 14) * 0.5 + 0.5, t = ss(0.63, 0.7, fbm([p[0], p[1] * 0.4, p[2]], 17, 2)); let c = lerp(hex(0x4b0b0d), hex(0x9c2a22), s); c = lerp(c, hex(0xd8c3a8), t * 0.65); return { c, g: 0.78, h: s } },
  bone(p) { const f = fbm(p, 50), k = ss(0.48, 0.64, fbm(p, 24, 3)); return { c: lerp(lerp(hex(0xd9c8a0), hex(0xa88a5c), f), hex(0x4a2416), k * 0.75), g: 0.42, h: f * 0.5 } },
  tooth(p, n, S, z, o) { const k = o && o.root ? ss(0.0, 1, cl(Math.hypot(p[0] - o.root[0], p[1] - o.root[1], p[2] - o.root[2]) / (o.len || 0.015))) : 0.6; return { c: lerp(hex(0x5c1a12), lerp(hex(0xd8c78f), hex(0x8f7437), fbm(p, 90, 2)), 0.25 + 0.75 * k), g: 0.75, h: 0.3 } },
  gut(p, n, S, z) { const v = veins(p, 48, 0.1), f = fbm(p, 24, 2); let c = lerp(hex(0xb0584c), hex(0x7a2c34), f); c = lerp(c, hex(0xd9a37c), ss(0.6, 0.75, fbm(p, 15, 2)) * 0.5); c = lerp(c, hex(0x3c0a1c), v * 0.7); if (z.pal.gut) c = lerp(c, z.pal.gut, 0.55); return { c, g: 0.95, h: v * 0.5 + f * 0.4 } },
  tongue(p) { const f = fbm(p, 70, 2); return { c: lerp(hex(0x7a2030), hex(0xb0505a), f), g: 0.95, h: f * 0.7 } },
  mouth() { return { c: hex(0x1d0406), g: 0.9, h: 0 } },
  pus(p, n) { const f = fbm(p, 60, 2), t = ss(0.2, 0.95, n[2] * 0.4 + n[1] * 0.5 + 0.5); return { c: lerp(lerp(hex(0x8f5a2a), hex(0xd8c25a), f), hex(0xe9e3a6), t * 0.45), g: 0.97, h: f * 0.2 } },
  eye(p, n, S, z, o) { const e = o.eye, d = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], r = Math.hypot(d[0] - (o.gx || 0), d[1] - (o.gy || 0)), glow = z.pal.glow, v = veins(p, 150, 0.12); if (glow) return { c: hex(0xffffff), g: 1, h: 0, a: r < o.r * 0.62 ? 0.1 : 1, ...(r < o.r * 0.62 ? {} : { c: hex(0x2a0606) }) }; let c = lerp(hex(0xcfc9b4), hex(0x8a1c18), v * 0.75); c = lerp(c, hex(0x9fa8a4), 1 - ss(o.r * 0.42, o.r * 0.5, r)); c = lerp(c, hex(0x5b6864), 1 - ss(o.r * 0.12, o.r * 0.24, r)); return { c, g: 1, h: 0, a: r < o.r * 0.34 ? 0.1 : 1 } },   // ひとみは夜に光る
  cloth(p, n, S, z, o, ci) {   // 服: 写真の布を灰色にして、泥・汗・血で汚す
    const C = S.C[ci], q = C && surfaceUV(C.g, p), im = C && C.im, c = q ? pick(im, ...q.uv) : [0.4, 0.4, 0.4], L = cl(lum(c) / (im ? im.lum : 0.4), 0.2, 1.9), dirt = ss(0.42, 0.68, fbm(p, 9)) * 0.55 + (1 - ss(0.0, 0.45, p[1])) * 0.35, sat = c.map((v) => v / (lum(c) || 1)), w = noise(p[0] * 700, p[1] * 700, p[2] * 700)
    let k = [0, 1, 2].map((i) => 0.5 * L ** 0.85 * mix(1, sat[i], C?.sat ?? 0.25)); k = lerp(k, mul([0.23, 0.17, 0.11], 0.5 + L * 0.5), cl(dirt)); return { c: mul(k, 0.9 + w * 0.2), g: 0.08, a: 0.5, h: L * 0.8 + w * 0.12 }
  },
  metal(p) { const r = ss(0.45, 0.62, fbm(p, 13)), s = noise(p[0] * 260, p[1] * 16, p[2] * 260); return { c: lerp(mul(hex(0x7c8084), 0.75 + s * 0.4), lerp(hex(0x5a2c14), hex(0x8a4a1e), fbm(p, 60, 2)), r), g: mix(0.72, 0.15, r), h: s * 0.3 + r * 0.6 } },
  leather(p) { const [a, b] = cells(p, 85), f = fbm(p, 9); return { c: mul(lerp(hex(0x3a261a), hex(0x1c130f), f), 0.8 + a * 0.4), g: 0.35, h: ss(0, 0.2, b) } },
  strap(p) { const w = noise(p[0] * 300, p[1] * 300, p[2] * 300); return { c: mul(hex(0x23211d), 0.8 + w * 0.5), g: 0.12, h: w } },
  hair(p, n, S, z) { const s = noise(p[0] * 330, p[1] * 9, p[2] * 330), t = noise(p[0] * 120, p[1] * 5, p[2] * 120); return { c: mul(z.pal.hair || hex(0x1d1512), 0.45 + s * 0.8 + t * 0.4), g: 0.75, h: s * 0.8 + t * 0.7 } },
  claw(p, n, S, z, o) { const f = fbm([p[0], p[1] * 0.3, p[2]], 120, 2); return { c: lerp(hex(0x1c1410), hex(0x7d6a4a), f), g: 0.72, h: f * 0.6 } },
  glow() { return { c: hex(0xffffff), g: 1, h: 0, a: 0.1 } },
}
/** 1 点の色。血をかぶせ、くぼみを暗くする */
export function shade(S, z, p, n, info, ao) {
  const mc = S.mouthC; if (mc && info.mat === 'skin' && p[2] < mc[2] - 0.013 && p[2] > mc[2] - 0.09 && Math.abs(p[0]) < 0.036 && Math.abs(p[1] - mc[1]) < 0.034 && ao < 0.75) info.mat = 'mouth'   // 口の中の裏側は肌色にしない
  const o = info.op, m = (o && o.paint) || MATS[info.mat] || MATS.skin; let r = m(p, n, S, z, o, info.ci); let { c, g, h = 0 } = r, a = r.a ?? 1; if (a < 0.3) return { c, g, a, h }
  if (z.over) { const q = z.over(p, n, S, info, { c, g, a, h }); if (q) ({ c, g, a = a, h = h } = q) } if (a < 0.3) return { c, g, a, h }
  const B = info.mat === 'eye' || info.mat === 'mouth' ? 0 : cl(S.blood(p) * (info.mat === 'skin' || info.mat === 'cloth' ? 1 : 0.3) + (z.smear ? z.smear(p, S) * (info.mat === 'tooth' || info.mat === 'bone' ? 0.35 : 1) : 0)); if (B > 0.02) { const t = B * ss(0.25, 0.6, fbm(p, 34, 3) + B * 0.45), bc = lerp(DRY, z.pal.blood || BLOOD, ss(0.4, 1, B)); c = lerp(c, bc, t * 0.9); g = mix(g, 0.85, t * 0.8); a = mix(a, 1, t); h += t * 0.15 }
  const k = mix(0.3, 1.06, ao ** 1.1), warm = 1 - ao; return { c: [c[0] * mix(k, 1, warm * 0.12), c[1] * k, c[2] * k].map((v) => cl(v)), g: cl(g), a, h }
}
