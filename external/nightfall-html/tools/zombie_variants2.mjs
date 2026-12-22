// 敵の種類の表（2）: 膨れ・裂け頭・這いずり・叫び女・自爆・鎧
import { cl, ss, fbm, noise, ball, tube, cone, mix, add, sub, len, nz } from './sdf.mjs'
import { eyes, mouth, guts, ribs, claws, spike, ragged, peel, around, spine, boils, hair, plate, rnd } from './zombie_parts.mjs'
import { graft, splitHead, bloom, strings, ember, shell, hex, lerp, veins } from './zombie_parts2.mjs'
import { skin, torn, smearMouth, smearHands, sunken, PAL } from './zombie_variants.mjs'
const g2 = (v, c, r) => Math.exp(-(((v - c) / r) ** 2)), trunk = (w) => 1 - cl(w[0] + w[1] + w[4] + w[5] + w[8])
/** 胴をふくらませる */
export const swell = (y, r, k, front = 0.5) => (p, w) => { const t = g2(p[1], y, r) * (1 - cl(w[4] + w[5]) * 0.85) * (1 - cl(w[0] + w[1]) * 0.55) * k; return [p[0] * (1 + t * 0.75), p[1] - t * 0.03 * cl(p[2] * 8), p[2] * (1 + t * (p[2] > 0 ? 1 + front : 0.55))] }

export const V2 = {
  bloater: {
    pal: { a: hex(0xa9ab74), b: hex(0x7f8a55), rot: hex(0x6a4a3c), dead: hex(0x3d3a26), vein: hex(0x33284a), blood: hex(0x4a3a10), rotK: 0.6, sat: 0.3, vf: 13, vk: 1, wet: 0.55 }, skin: skin('middleage', 'caucasian', 'male', 'middleage_lightskinned_male_diffuse'), over: sunken(hex(0x3a2418), 0.7), smear: (p, S) => smearMouth(S, p, 0.09),
    body: { h: 1.74, targets: [['caucasian-male-old', 1], [['male', 'old', 'min', 'max'], 1]], arm: 0.5, jaw: 0.22, elbow: 0.3, curl: 0.35, stance: 0.1, morph: swell(1.1, 0.2, 0.42), wear: [{ id: 'clothes/male_casualsuit06' }] }, grid: { lo: [-0.85, -0.04, -0.5], hi: [0.85, 1.95, 0.8] },
    tear: (p) => torn((q) => Math.min(0.9 - q[1] - cl(q[2]) * 0.2, q[1] - 0.36 - 0.1 * noise(q[0] * 20, 1, q[2] * 20)), 0.64)(p),
    sculpt(S) {
      eyes(S, { r: 0.012 }); mouth(S, { w: 0.036, tongue: 0.09, seed: 3, lips: 0.012, gum: 'gut' }); const f = S.hit([0.02, 1.08, 0], [0, 0, 1])
      S.cut(ragged(tube([add(f, [0.05, 0.17, -0.01]), add(f, [0.01, 0.04, 0.004]), add(f, [-0.03, -0.14, -0.01])], (u) => 0.03 * Math.sin(Math.PI * (0.12 + u * 0.78))), 0.008, 50), { mat: 'pus', r: 0.006, lip: 0.009, wet: 0.04, run: 0.35 })
      for (let i = 0; i < 9; i++) { const t = i / 8, q = add(f, [mix(0.045, -0.025, t) + (i % 2 ? 0.012 : -0.012), mix(0.13, -0.11, t), -0.012]); S.add(ball(q, 0.021 + 0.007 * ((i * 37) % 5) / 5), { box: around(q, 0.08), mat: i % 3 ? 'gut' : 'pus', r: 0.006, rig: { at: f, dangle: 0.05 } }) }
      boils(S, { n: 34, r: [0.012, 0.045], y: [0.85, 1.42], seed: 5, out: 0.4 }); boils(S, { n: 10, r: [0.007, 0.02], y: [1.5, 1.68], seed: 9, out: 0.4 }); boils(S, { n: 8, r: [0.012, 0.03], y: [0.3, 0.7], seed: 21, out: 0.4 })
      S.bump((p) => 0.007 * veins(p, 9, 0.12) * g2(p[1], 1.1, 0.28), [[-0.5, 0.75, -0.4], [0.5, 1.45, 0.7]]); for (const [x, L] of [[-0.02, 0.1], [0.015, 0.14], [0.03, 0.07]]) { const a = add(S.mouthC, [x, -S.mouthH, -0.006]); S.add(tube([a, add(a, [0, -L * 0.6, 0.012]), add(a, [0.004, -L, 0.01])], (u) => mix(0.005, 0.008, u)), { mat: 'pus', r: 0.004, rig: { g: 1, jaw: 1, dangle: 0.2 } }) }
    },
  },
  ripper: {
    pal: { ...PAL.pale, a: hex(0xb0a493), b: hex(0x94776c), rot: hex(0x6d2f30), rotK: 0.8 }, skin: skin('middleage', 'asian', 'male', 'middleage_lightskinned_male_diffuse2'), smear: (p, S) => Math.max(smearHands(S, p, 0.26), 0.42 * (1 - ss(0.0, 0.3, Math.abs(S.J.head[1] - 0.05 - p[1]))) * (p[2] > 0.02 ? 1 : 0.4)), headTris: 1500, lod: { tris: 3500 },
    body: { h: 1.76, headScale: 1.55, targets: [['caucasian-male-young', 1], [['male', 'young', 'max', 'min'], 0.8]], arm: 0.3, jaw: 0.5, elbow: 0.45, curl: 0.5, morph: splitHead(0.62), wear: [{ id: 'clothes/male_worksuit01' }] },
    tear: (p) => torn((q) => Math.min(1.36 - q[1] - Math.abs(q[0]) * 0.3, q[1] - 0.24, Math.abs(q[0]) > 0.23 ? -0.05 : 1), 0.62)(p),
    sculpt(S) { bloom(S, { open: 0.62, n: 14, l: 0.048, r: 0.0085, tongues: 6 }); const J = S.J; for (const e of ['eyeL', 'eyeR']) { const c = add(J[e], [0, 0, 0.002]); S.add(ball(c, 0.013), { box: around(c, 0.04), mat: 'eye', r: 0.001, eye: c, rig: { g: 1, w: { jaw: 0 } } }); const o = S.ops.at(-1); o.r2 = 0.013; o.eye = c } for (const s of [1, -1]) { const h = S.hit([s * 0.07, 1.3, 0], [s * 0.4, 0, 1]); S.cut(peel(S, ragged(ball(h, 0.05, [0.7, 1.5, 1]), 0.014, 40), 0.008), { box: around(h, 0.13), mat: 'muscle', wet: 0.03 }) } claws(S, { l: 0.055, r: 0.0075, hook: 0.5, mat: 'bone' }); spine(S, { l: 0.03, n: 8 }) },
  },
  crawler: {
    pal: { ...PAL.grey, a: hex(0xa2a083), b: hex(0x7a765e), rot: hex(0x57343a), rotK: 0.85 }, skin: skin('old', 'asian', 'male', 'old_lightskinned_male_diffuse2'), over: sunken(), smear: (p, S) => Math.max(smearMouth(S, p, 0.085, 0.7), smearHands(S, p, 0.2), 1 - ss(0.94, 1.12, p[1])), rig: (p, w) => { w[0] = w[1] = w[2] = w[3] = 0 },
    body: { h: 1.72, targets: [['caucasian-male-old', 1], [['male', 'old', 'max', 'min'], 0.8]], arm: 0.3, jaw: 0.3, elbow: 0.5, curl: 0.9, neck: -0.12, wear: [{ id: 'clothes/male_casualsuit04' }] }, grid: { lo: [-0.75, 0.22, -0.5], hi: [0.75, 1.95, 0.6] },
    tear: (p, c, S) => torn((q) => Math.min(q[1] - 1.02, Math.abs(q[0]) > 0.24 && q[1] < S.J.elL[1] ? -0.05 : 1, q[0] < -0.02 && q[2] < 0 ? 1.3 - q[1] : 1), 0.6)(p),
    sculpt(S) {
      const J = S.J, R = rnd(8), y = J.hipL[1] + 0.085; S.cut((p) => p[1] - y - 0.02 * noise(p[0] * 40, 0, p[2] * 40) - 0.03 * Math.sin(p[0] * 22), { box: [[-0.4, 0.2, -0.4], [0.4, y + 0.08, 0.4]], mat: 'flesh', r: 0.006, lip: 0.006, wet: 0.09, run: 0.01, c: [0, y, 0] }); S.cut(() => 9, { box: around([0, 9, 0], 0.01), bleed: 0 })
      eyes(S, { r: 0.0135, skip: ['eyeL'] }); mouth(S, { w: 0.034, tongue: 0.06, seed: 12, lips: 0.016, cheek: [-1, 1] })
      const sp = [[0, y + 0.07, -0.035], [0.004, y - 0.06, -0.05], [-0.01, y - 0.2, -0.045], [0.014, y - 0.34, -0.03]]; S.add(tube(sp, 0.0125), { mat: 'bone', r: 0.004, rig: (p) => ({ g: 0, at: [0, 1.1, 0], dangle: cl((y - p[1]) * 1.4) }) }); const T = tube(sp, 0.01).pts; for (let i = 3; i < T.length; i += 4) { const c = T[i], rg = { g: 0, at: [0, 1.1, 0], dangle: cl((y - c[1]) * 1.4) }; S.add(ball(c, 1, [0.021, 0.0105, 0.019]), { box: around(c, 0.05), mat: 'bone', r: 0.004, rig: rg }); for (const v of [[0.034, -0.003, 0], [-0.034, -0.003, 0], [0, -0.004, -0.034]]) spike(S, c, add(c, v), 0.006, 0.003, { mat: 'bone', r: 0.004, rig: rg }) }
      for (let i = 0; i < 9; i++) { const a = R() * 6.28, x = Math.sin(a) * 0.075, z = Math.cos(a) * 0.055, L = 0.2 + R() * 0.38, w = 0.05 + R() * 0.07, pts = [[x, y + 0.04, z], [x * 1.3, y - L * 0.3, z * 1.2 + 0.01], [x * 1.2 + w * (R() - 0.5) * 2, y - L * 0.7, z * 1.3], [x + w * (R() - 0.5) * 3, y - L, z]]; S.add(tube(pts, (u) => (i < 6 ? 0.0135 : 0.007) * (0.85 + 0.15 * Math.sin(u * 45 + i))), { mat: i < 6 ? 'gut' : 'muscle', r: 0.003, rig: (p) => ({ g: 0, at: [0, 1.1, 0], dangle: cl((y - p[1]) * 1.9) }) }) }
      claws(S, { l: 0.032, r: 0.0065, hook: 0.6 }); ribs(S, { side: -1, y: 1.24, n: 5 }); spine(S, { y0: 1.05, l: 0.022, n: 9, mat: 'bone', r: 0.012 })
    },
  },
  screamer: {
    pal: { a: hex(0xcfcfc8), b: hex(0xa9aab4), rot: hex(0x6a5a70), dead: hex(0x2c2836), vein: hex(0x2a2448), hair: hex(0x0d0b0f), rotK: 0.5, sat: 0.2, vk: 1, vf: 20, wet: 0.5 }, skin: skin('young', 'caucasian', 'female', 'young_lightskinned_female_diffuse2'), over: sunken(hex(0x07060a), 1), smear: (p, S) => Math.max(smearMouth(S, p, 0.13, 0.85), smearHands(S, p) * 0.7), headTris: 1400, lod: { tris: 3400 },
    body: { h: 1.68, headScale: 1.35, targets: [['caucasian-female-young', 1], [['female', 'old', 'min', 'min'], 0.8]], arm: 0.24, jaw: 0.32, elbow: 0.5, curl: 0.6, morph: (p, w) => [p[0] * (1 - w[9] * 0.18), p[1] - w[9] * 0.088, p[2] - w[9] * 0.012], wear: [{ id: 'clothes/F_Dress_02', tex: 'proxies/clothes/F_Dress_02/textures/F_Dress_02.png' }] },
    tear: (p) => torn((q) => q[1] - 0.45 - 0.12 * noise(q[0] * 16, 2, q[2] * 16), 0.66)(p),
    sculpt(S) {
      eyes(S, { r: 0.0125, sink: 0.012, out: -0.003 }); mouth(S, { w: 0.029, n: 13, l: 0.016, tip: 0.2, tongue: 0.03, seed: 6, lips: 0.007, wet: 0.018 }); const m = S.mouthC, h = S.mouthH
      strings(S, [[-0.027, -0.03], [0.025, 0.028], [0.012, 0.006], [-0.018, -0.012]].map(([a, b], i) => [add(m, [a, h - 0.002, -0.014 - i * 0.003]), add(m, [b, -h + 0.004, -0.016])]), { r: 0.0032 })
      hair(S, { n: 64, l: 0.5, r: 0.0072, seed: 4, wild: 0.03 }); claws(S, { l: 0.05, r: 0.0052, hook: 0.25 }); const n = S.hit([0, 1.36, 0], [0.2, 0, 1]); S.cut(ragged(tube([add(n, [-0.05, 0.03, 0]), n, add(n, [0.05, -0.01, 0])], 0.008), 0.004, 60), { wet: 0.03, run: 0.4 })
    },
  },
  exploder: {
    pal: { a: hex(0xb58a70), b: hex(0x93604c), rot: hex(0x54211c), dead: hex(0x2a1512), vein: hex(0x2b0a10), rotK: 0.7, sat: 0.3, vf: 15, vk: 1, wet: 0.6 }, skin: skin('middleage', 'asian', 'male', 'middleage_lightskinned_male_diffuse2'), smear: (p, S) => smearMouth(S, p, 0.08), q: 60,
    over: (p, n, S, info, q) => { if (info.mat !== 'skin') return sunken()(p, n, S, info, q); const d = Math.hypot(p[0] / 0.27, (p[1] - 1.1) / 0.25), t = 1 - ss(0.62, 1, d + (fbm(p, 14, 3) - 0.5) * 0.5); if (t < 0.02 || p[2] < 0) return sunken()(p, n, S, info, q); const e = ember(p, 12); const hot = e.heat * t * (0.55 + 0.75 * fbm(add(p, [9, 2, 4]), 9, 2)); if (e.crack < 0.35 && hot > 0.5) return { c: lerp(hex(0x5a1202), hex(0xffa038), ss(0.5, 0.85, hot)), g: 1, a: 0.1, h: 0 }; return { ...q, c: lerp(lerp(q.c, hex(0x7a2410), t * 0.7), hex(0x1c0504), t * (0.35 + 0.6 * e.crack) * (1 - hot)), g: 0.95, h: q.h + e.crack } },
    body: { h: 1.76, targets: [['caucasian-male-young', 1], [['male', 'young', 'average', 'average'], 0.6]], arm: 0.4, jaw: 0.26, elbow: 0.4, curl: 0.6, morph: swell(1.12, 0.17, 0.5, 0.9), wear: [{ id: 'clothes/male_casualsuit02' }] }, grid: { hi: [0.75, 1.95, 0.75] },
    tear: (p) => torn((q) => Math.min((Math.hypot(q[0] / 0.29, (q[1] - 1.12) / 0.27) - 1) * 0.2 + (q[2] < 0 ? 0.5 : 0), q[1] - 0.22, Math.abs(q[0]) > 0.24 && q[1] < 1.2 ? -0.05 : 1), 0.62)(p),
    sculpt(S) { eyes(S, { r: 0.0135 }); mouth(S, { tongue: 0, seed: 8, lips: 0.013, cheek: [1] }); S.bump((p) => { const e = ember(p, 12), k = g2(p[1], 1.1, 0.17) * ss(0, 0.06, p[2]); return (e.heat * 0.012 - e.crack * 0.004) * k }, [[-0.35, 0.8, 0], [0.35, 1.42, 0.7]]); boils(S, { n: 16, r: [0.01, 0.03], y: [1.2, 1.46], seed: 31, out: 0.4 }); boils(S, { n: 12, r: [0.006, 0.017], y: [1.52, 1.72], seed: 8, out: 0.35, where: (q) => q[2] < S.J.head[2] + 0.05 }); const R = rnd(3); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28, c = S.hit([Math.cos(a) * 0.13, 1.1 + Math.sin(a) * 0.17, 0], [0, 0, 1]), b = add(c, [Math.cos(a) * 0.09, Math.sin(a) * 0.1, -0.05 - R() * 0.03]), q = S.hit([b[0], b[1], 0], [0, 0, 1]); if (S.skinD(q) > 0.01 || S.skinD(c) > 0.01) continue; S.add(tube([add(c, [0, 0, -0.004]), add(q, [0, 0, 0.002]), add(q, [Math.cos(a) * 0.04, Math.sin(a) * 0.05, -0.02])], (u) => mix(0.011, 0.005, u)), { mat: 'gut', r: 0.008 }) } claws(S, { l: 0.018, r: 0.0055, hook: 0.3 }) },
  },
  armored: {
    pal: { a: hex(0x8f9484), b: hex(0x6f7468), rot: hex(0x5a3a38), dead: hex(0x2e2c2a), vein: hex(0x2c2a40), rotK: 0.8, sat: 0.35 }, skin: skin('middleage', 'african', 'male', 'middleage_darkskinned_male_diffuse'), over: sunken(), smear: (p, S) => Math.max(smearMouth(S, p, 0.08), smearHands(S, p, 0.2)), lod: { tris: 3400 },
    body: { h: 1.8, headScale: 1.2, targets: [['african-male-young', 1], [['male', 'young', 'max', 'max'], 0.85]], arm: 0.36, jaw: 0.24, elbow: 0.4, curl: 0.7, stance: 0.07, wear: [{ id: 'clothes/male_worksuit01' }, { id: 'clothes/shoes05', sat: 0.3 }] },
    tear: (p, c) => (c.id.includes('shoes') ? undefined : torn((q) => Math.min(q[1] - 0.16, q[0] > 0.25 ? q[1] - 1.24 : 1), 0.68)(p)),
    sculpt(S) {
      const J = S.J, P = (a, v, h, o = {}) => { const c = S.hit(a, v); plate(S, add(c, nz(v), o.off ?? 0.004), h, o.dir || v, { round: 0.008, at: c, ...o }) }; eyes(S, { r: 0.0125 }); mouth(S, { w: 0.032, tongue: 0.02, seed: 15, lips: 0.012, cheek: [1] })
      P([0, 1.29, 0], [0, 0.12, 1], [0.13, 0.115, 0.012], { off: 0.006 }); P([0, 1.08, 0], [0, 0, 1], [0.105, 0.05, 0.011]); P([0, 0.97, 0], [0, -0.05, 1], [0.095, 0.042, 0.011]); P([0, 1.27, 0], [0, 0, -1], [0.14, 0.15, 0.012]); for (const s of [1, -1]) { const k = s > 0 ? 'L' : 'R'; P([s * 0.1, 1.12, 0], [s, 0, 0.1], [0.07, 0.11, 0.01]); P(add(J['hip' + k], [0, -0.14, 0]), [s * 0.35, 0, 1], [0.062, 0.1, 0.011]); P(mix3(J['knee' + k], J['ank' + k], 0.42), [s * 0.15, 0, 1], [0.05, 0.13, 0.011]) }
      for (const s of [1, -1]) { const k = s > 0 ? 'L' : 'R', c = add(J['sh' + k], [s * 0.03, 0.0, 0]); shell(S, c, [0.1, 0.095, 0.105], 0.006, (p) => Math.min((p[0] - c[0]) * s + 0.075, p[1] - c[1] + 0.03 + 0.02 * noise(p[2] * 60, 0, 0)), { rig: { at: add(J['sh' + k], [s * 0.05, -0.05, 0]) } }) }
      const hc = add(J.head, [0, 0.06, 0.025]); shell(S, hc, [0.105, 0.128, 0.125], 0.006, (p) => { const a = p[2] - hc[2], y = p[1] - hc[1]; return Math.max(y - 0.045 - 0.02 * noise(p[0] * 50, 0, 1), Math.min(-a - 0.01, y + 0.085)) - (p[0] < -0.02 && y > 0.05 ? Math.max(0, 0.05 - Math.hypot(p[0] + 0.06, a - 0.05)) * 3 : 0) }, { rig: { g: 1, w: { head: 1, jaw: 0 } } }); for (const x of [-0.042, 0, 0.042]) S.add(tube([[x, hc[1] + 0.055, hc[2] + 0.108 - Math.abs(x) * 0.3], [x * 1.1, hc[1] - 0.02, hc[2] + 0.135 - Math.abs(x) * 0.5], [x * 1.05, hc[1] - 0.075, hc[2] + 0.128 - Math.abs(x) * 0.5]], 0.0075), { mat: 'metal', r: 0.001, rig: { g: 1, w: { head: 1, jaw: 0 } } }); S.add(tube([-0.075, -0.035, 0, 0.035, 0.075].map((x) => [x, hc[1] - 0.075, hc[2] + 0.128 - Math.abs(x) * 0.75]), 0.0085), { mat: 'metal', r: 0.001, rig: { g: 1, w: { head: 1, jaw: 0 } } })
      const b = S.hit([-0.1, 1.38, 0], [-0.4, 0.6, 0.5]); S.add(tube([add(b, [0.1, -0.16, -0.12]), b, add(b, [-0.07, 0.13, 0.12])], 0.0075), { mat: 'metal', r: 0.002, rig: { at: b } }); S.cut(ragged(ball(b, 0.02), 0.006, 60), { box: around(b, 0.09), wet: 0.05, run: 0.4 }); const f = S.hit([0.07, 1.18, 0], [0.2, 0, 1]); S.cut(ragged(ball(f, 1, [0.05, 0.03, 0.03]), 0.008, 50), { box: around(f, 0.12), wet: 0.05, run: 0.4, r: 0.003 })
    },
  },
}
function mix3(a, b, t) { return [0, 1, 2].map((k) => mix(a[k], b[k], t)) }
