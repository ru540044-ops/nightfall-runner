// ほかの配信者の体の動き（純ロジック）: よろこぶ・ピアノをひく・水晶に手をかざす
export function watchClips({ B, D, S, TAU, set, stand }) {
  const both = (f) => { for (const [L, s] of [['L', 1], ['R', -1]]) f(L, s); };
  return {
    /** 両手を上げて、はずむ */
    cheer: { sec: 0.8, f: (o, t) => { const k = Math.abs(S(t * TAU)), b = S(t * TAU * 2); stand(o, 0); set(o, B.hips, (2 + 4 * k) * D); set(o, B.chest, -8 * D); set(o, B.head, (-8 - 4 * k) * D, 0, b * 3 * D); both((L, s) => { set(o, B['arm' + L], (-146 - 10 * k) * D, 0, s * (16 + 6 * k) * D); set(o, B['fore' + L], (-34 + 20 * k) * D); set(o, B['hand' + L], 0); set(o, B['leg' + L], (-6 - 14 * k) * D, 0, s * 7 * D); set(o, B['shin' + L], (10 + 26 * k) * D); set(o, B['foot' + L], (-4 - 12 * k) * D); }); } },
    /** 立ったまま、けんばんをひく。左右の手が、かわるがわる動く */
    play: { sec: 2.4, f: (o, t) => { const a = S(t * TAU), b = S(t * TAU * 4), c = S(t * TAU * 5 + 1); stand(o, t); set(o, B.hips, 4 * D, 0, a * 2 * D); set(o, B.spine, 7 * D, a * 5 * D, 0); set(o, B.chest, 5 * D, a * 4 * D, 0); set(o, B.head, (15 + b * 2) * D, a * 9 * D, a * 3 * D); both((L, s) => { const w = s > 0 ? b : c; set(o, B['arm' + L], (-30 + w * 3) * D, 0, s * (9 + a * s * 7) * D); set(o, B['fore' + L], (-58 - w * 6) * D, s * -8 * D, 0); set(o, B['hand' + L], (10 + w * 9) * D); }); } },
    /** 水晶玉の上で、ゆっくり手を回す */
    gaze: { sec: 4, f: (o, t) => { const a = t * TAU; stand(o, t); set(o, B.spine, 9 * D); set(o, B.chest, 6 * D); set(o, B.head, 17 * D, S(a) * 5 * D, 0); both((L, s) => { const w = S(a + (s > 0 ? 0 : 3.14)), v = S(a + 1.57 + (s > 0 ? 0 : 3.14)); set(o, B['arm' + L], (-38 + w * 8) * D, 0, s * (13 + v * 8) * D); set(o, B['fore' + L], (-52 + v * 10) * D, s * -16 * D, 0); set(o, B['hand' + L], (18 + w * 8) * D); }); } },
  };
}
