// 敵の種類の表（1）: 歩く・走る。1 種類 = もとの体 body、色 pal、彫刻 sculpt(S)。残りは zombie_variants2〜.mjs。
import { cl, ss, fbm, noise, ball, tube, mix, add, sub, len } from './sdf.mjs'
import { eyes, mouth, guts, ribs, claws, spike, ragged, peel, around, spine, boils } from './zombie_parts.mjs'
import { hex } from './zombie_paint.mjs'
export const skin = (age, race, sex, f) => `skins/${age}_${race}_${sex}/textures/${f}.png`
export const limb = (p) => Math.max(cl((Math.abs(p[0]) - 0.22) * 4), cl(1 - p[1] / 0.45))
/** 布の破れ。keep(p) が負の所を消す。hole = 虫食いの量 */
export const torn = (keep, hole = 0.6, s = 13) => (p) => Math.max(-(keep ? keep(p) : 1) + (fbm(p, 30, 3) - 0.5) * 0.09, (fbm([p[0], p[1] * 0.75, p[2]], s, 3) - hole) * 0.16)
export const smearMouth = (S, p, r = 0.075, k = 1) => (S.mouthC ? k * (1 - ss(r * 0.35, r, len(sub(p, add(S.mouthC, [0, -0.03, -0.01]))) * (0.7 + fbm(p, 60, 2) * 0.6))) : 0)
export const smearHands = (S, p, r = 0.16) => Math.max(...['haL', 'haR'].map((k) => 1 - ss(r * 0.5, r, len(sub(p, S.J[k])))) ) * 0.75
const socket = (S, p, k = 0.75) => Math.max(...['eyeL', 'eyeR'].map((e) => 1 - ss(0.012, 0.036, len(sub(p, S.J[e]))))) * k
/** 目のまわりを黒ずませる（over で使う） */
export const sunken = (dark = hex(0x2a1416), k = 0.75) => (p, n, S, info, q) => { if (info.mat !== 'skin') return null; const t = socket(S, p, k); return t > 0.01 ? { ...q, c: q.c.map((v, i) => mix(v, dark[i], t)) } : null }

export const PAL = {
  grey: { a: hex(0xa3a68c), b: hex(0x7d8a72), rot: hex(0x5b5a48), dead: hex(0x35322f), vein: hex(0x2c2f45), rotK: 0.75, sat: 0.4 },
  pale: { a: hex(0xb8b3a0), b: hex(0x9a8f86), rot: hex(0x6f4a4c), dead: hex(0x3a2a2c), vein: hex(0x3b2447), rotK: 0.7, sat: 0.45, vk: 0.9 },
}
export const V1 = {
  walker: {
    size: 0.98, pal: PAL.grey, skin: skin('old', 'caucasian', 'male', 'old_lightskinned_male_diffuse'), over: sunken(), smear: (p, S) => Math.max(smearMouth(S, p), smearHands(S, p) * 0.8),
    body: { h: 1.74, targets: [['caucasian-male-old', 1], [['male', 'old', 'min', 'min'], 0.55]], arm: 0.24, jaw: 0.2, elbow: 0.35, curl: 0.55, wear: [{ id: 'clothes/male_casualsuit03' }, { id: 'clothes/shoes02', sat: 0.4 }] },
    tear: (p, c, S) => { if (c.id.includes('shoes')) return p[0] > 0 ? -1 : undefined; const s = Math.sign(p[0]) || 1, J = S.J, belly = Math.hypot((p[0] - 0.02) / 0.13, (p[1] - 1.04) / 0.13) - 1, sl = p[0] > 0 ? len(sub(p, J.elL)) : 9, arm = Math.abs(p[0]) > 0.2 && p[1] < J.elL[1] + 0.05 ? (p[0] > 0 ? -0.04 : 0.02) : 1, ribs = p[2] > -0.02 ? Math.hypot((p[0] - 0.11) / 0.1, (p[1] - 1.27) / 0.12) - 1 : 1, hem = p[1] - 0.17 - 0.06 * noise(p[0] * 30, 0, p[2] * 30); return torn((q) => Math.min(belly * 0.12, ribs * 0.1, arm, hem), 0.63)(p) },
    sculpt(S) { eyes(S, { skip: ['eyeR'] }); mouth(S, { tongue: 0.02, seed: 4, cheek: [1] }); ribs(S, { side: 1, y: 1.27, n: 5, w: 0.085, h: 0.095 }); guts(S, { y: 1.04, x: 0.015, hang: 0.3, loops: 5, seed: 5 }); claws(S, { l: 0.018, r: 0.0055, hook: 0.2 })
      const sh = S.hit([-0.13, 1.4, 0.02], [-0.35, 1, 0.3]); S.cut(ragged(ball(sh, 0.036, [1.3, 0.8, 1]), 0.01), { box: around(sh, 0.12), wet: 0.05, run: 0.5 }); const sk = S.hit(add(S.J.head, [0, 0.09, 0]), [-0.5, 0.9, 0.35]); S.cut(peel(S, ragged(ball(sk, 0.04), 0.012, 60), 0.0045), { box: around(sk, 0.1), mat: 'bone', r: 0.002, lip: 0.003, wet: 0.022, run: 0.2 }) },
  },
  runner: {
    size: 0.93, pal: PAL.pale, skin: skin('young', 'caucasian', 'male', 'young_lightskinned_male_diffuse2'), over: sunken(hex(0x3a0f12), 0.9), smear: (p, S) => Math.max(smearMouth(S, p, 0.12, 1.1), smearHands(S, p, 0.24)),
    body: { h: 1.72, targets: [['caucasian-male-young', 1], [['male', 'young', 'average', 'min'], 0.75], [['male', 'old', 'min', 'min'], 0.35]], arm: 0.24, jaw: 0.34, elbow: 0.5, curl: 0.8, wear: [{ id: 'clothes/male_casualsuit06' }] },
    tear: (p, c, S) => torn((q) => Math.min(0.93 - q[1], q[0] > 0 ? q[1] - 0.44 : q[1] - 0.2), 0.62)(p),
    sculpt(S) {
      const J = S.J; S.bump((p) => { const b = Math.sin(p[1] * 235 + Math.abs(p[0]) * 26) * 0.0032 * ss(1.1, 1.16, p[1]) * (1 - ss(1.34, 1.4, p[1])) * (1 - ss(0.16, 0.2, Math.abs(p[0]))); return b }, [[-0.22, 1.05, -0.2], [0.22, 1.45, 0.25]]); eyes(S, { r: 0.0145, out: 0.004, sink: 0.009 }); mouth(S, { w: 0.034, n: 15, l: 0.017, tip: 0.3, tongue: 0, seed: 9, wet: 0.03, lips: 0.018, cheek: [-1] })
      claws(S, { l: 0.03, r: 0.006, hook: 0.5 })
      const nk = S.hit([0.03, J.neck[1] - 0.01, 0.0], [0.7, 0, 0.7]); S.cut(ragged(ball(nk, 0.032, [1, 1.25, 1]), 0.012), { box: around(nk, 0.12), wet: 0.06, run: 0.6 }); for (let i = 0; i < 4; i++) S.add(tube([add(nk, [-0.012 + i * 0.006, 0.05, -0.016]), add(nk, [-0.01 + i * 0.008, 0, -0.012]), add(nk, [-0.012 + i * 0.006, -0.045, -0.012])], 0.0032), { mat: 'muscle', r: 0.002, rig: { at: nk } })
      const f = J.elL, a = add(f, [0.004, -0.05, 0.05]); S.cut(peel(S, ragged(tube([add(f, [0.02, -0.03, 0.03]), J.haL], 0.034), 0.012), 0.009), { box: around(a, 0.24), mat: 'muscle', wet: 0.03 }); S.add(tube([add(f, [0.003, -0.02, 0.025]), add(J.haL, [0.004, 0.012, -0.02])], 0.0085), { mat: 'bone', r: 0.003 }); spine(S, { l: 0.014, r: 0.013, n: 11, up: 0.1, mat: 'skin' })
    },
  },
}
