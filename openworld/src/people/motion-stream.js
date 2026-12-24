// 配信の体の動き（純ロジック）: スマホを前にかかげる・おどる・歌う・からむ・道にすわる。motion.js の道具を受け取って、同じ形の表を返す
export function streamClips({ B, D, S, TAU, set, stand, legs, sitLegs, WALK }) {
  const add = (o, b, x, y = 0, z = 0) => { const i = B[b] * 3; o[i] += x * D; o[i + 1] += y * D; o[i + 2] += z * D; };
  /** 右手のスマホを、顔の高さで前に出す（自撮り） */
  const selfie = (o, t) => { const w = S(t * TAU) * 1.4; set(o, B.armR, (-62 + w) * D, 10 * D, -6 * D); set(o, B.foreR, -34 * D, 14 * D, 0); set(o, B.handR, -6 * D, 0, 0); add(o, 'chest', 0, -5); add(o, 'head', 3, -5); };
  return {
    film: { sec: 4, f: (o, t) => { stand(o, t); selfie(o, t); const k = Math.max(0, S(t * TAU * 2)); add(o, 'armL', -16 * k, 0, 10 * k); add(o, 'foreL', -52 * k, -20 * k); add(o, 'head', S(t * TAU * 3) * 2.5, S(t * TAU) * 5); } },
    filmWalk: { sec: 1.06, gait: 1, f: (o, t) => { legs(o, WALK, t); set(o, B.hips, 2 * D); set(o, B.armL, (3 + S(t * TAU) * 15) * D, 0, 3 * D); set(o, B.foreL, -18 * D); selfie(o, t); } },
    /** 両手を左右にふって、ひざでリズムを取る */
    dance: { sec: 2, f: (o, t) => { const b = S(t * TAU * 2), c = S(t * TAU), k = Math.abs(S(t * TAU * 2)); stand(o, 0, 1, 0); set(o, B.hips, 6 * D, c * 14 * D, b * 7 * D); set(o, B.spine, 2 * D, -c * 6 * D, -b * 6 * D); set(o, B.chest, -2 * D, -c * 10 * D, -b * 5 * D); set(o, B.head, (-2 + k * 8) * D, c * 8 * D, b * 6 * D); for (const [L, s] of [['L', 1], ['R', -1]]) { const u = 0.5 + 0.5 * s * c; set(o, B['leg' + L], (-16 - 12 * k) * D, 0, (s * 10 - b * 7) * D); set(o, B['shin' + L], (24 + 22 * k) * D); set(o, B['foot' + L], (-14 - 10 * k) * D); set(o, B['arm' + L], (-30 - 58 * u) * D, 0, s * (24 + 46 * u) * D); set(o, B['fore' + L], (-96 + 40 * u) * D, s * -20 * D, 0); } } },
    /** 片手を口の前に（マイク）、もう片方を広げる */
    sing: { sec: 3, f: (o, t) => { const b = S(t * TAU), k = 0.5 - 0.5 * S(t * TAU + 1.57); stand(o, t); set(o, B.hips, -4 * D, b * 6 * D, b * 3 * D); set(o, B.chest, (-8 - 6 * k) * D, 0, -b * 3 * D); set(o, B.head, (-10 - 8 * k) * D, 0, b * 5 * D); set(o, B.armR, -46 * D, 0, -14 * D); set(o, B.foreR, -124 * D, 40 * D, 0); set(o, B.armL, (-30 - 34 * k) * D, 0, (26 + 34 * k) * D); set(o, B.foreL, (-34 + 14 * k) * D); for (const [L, s] of [['L', 1], ['R', -1]]) { set(o, B['leg' + L], -8 * D, 0, s * 8 * D); set(o, B['shin' + L], 12 * D); set(o, B['foot' + L], -4 * D); } } },
    /** 顔をのぞきこんで、指をさす */
    tease: { sec: 1.6, f: (o, t) => { const b = S(t * TAU * 2); stand(o, 0); set(o, B.hips, 18 * D, 0, b * 3 * D); set(o, B.spine, 8 * D); set(o, B.neck, -10 * D); set(o, B.head, -8 * D, 0, (12 + b * 6) * D); set(o, B.armR, (-70 + b * 6) * D, 0, -4 * D); set(o, B.foreR, (-24 + b * 10) * D); set(o, B.armL, -10 * D, 0, 38 * D); set(o, B.foreL, -96 * D, 30 * D); for (const [L, s] of [['L', 1], ['R', -1]]) { set(o, B['leg' + L], (-18 - (s > 0 ? 10 : 0)) * D, 0, s * 5 * D); set(o, B['shin' + L], (s > 0 ? 16 : 4) * D); } } },
    /** 地面にあぐらをかく */
    floor: { sec: 5, low: 0.13, f: (o, t) => { stand(o, t); sitLegs(o, 92, 128); const b = S(t * TAU); set(o, B.hips, -4 * D); set(o, B.spine, 10 * D); set(o, B.chest, (6 + b) * D); set(o, B.neck, -4 * D); set(o, B.head, 0, S(t * TAU + 1) * 14 * D, 0); for (const [L, s] of [['L', 1], ['R', -1]]) { set(o, B['leg' + L], -94 * D, s * 34 * D, s * 34 * D); set(o, B['foot' + L], 24 * D, 0, 0); } set(o, B.armL, -30 * D, 0, 10 * D); set(o, B.foreL, -44 * D, -16 * D); set(o, B.armR, -52 * D, 0, -8 * D); set(o, B.foreR, -52 * D, 16 * D); } },
  };
}
