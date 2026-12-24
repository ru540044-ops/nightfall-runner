// 部屋の中の動き（純ロジック）: 正座・正座のおじぎ。人の骨の角度だけを決める
export function roomClips({ B, D, S, TAU, set, stand, ease }) {
  const kneel = (o, t) => { stand(o, t); set(o, B.hips, 0); for (const [L, s] of [['L', 1], ['R', -1]]) { set(o, B['leg' + L], -70 * D, s * 6 * D, s * 5 * D); set(o, B['shin' + L], 156 * D); set(o, B['foot' + L], 56 * D); set(o, B['toe' + L], 0); set(o, B['arm' + L], -24 * D, 0, s * 3 * D); set(o, B['fore' + L], -44 * D, s * -22 * D, 0); } };
  return {
    seiza: { sec: 5, low: 0.235, f: (o, t) => { kneel(o, t); o[B.head * 3 + 1] = S(t * TAU) * 9 * D; o[B.chest * 3] += S(t * TAU * 2) * 0.8 * D; } },
    seizaBow: { sec: 2.6, low: 0.235, f: (o, t) => { kneel(o, 0); const k = t < 0.3 ? ease(t / 0.3) : t < 0.6 ? 1 : ease((1 - t) / 0.4); o[B.spine * 3] = 30 * k * D; o[B.chest * 3] = 18 * k * D; o[B.neck * 3] = 12 * k * D; for (const L of ['L', 'R']) { o[B['arm' + L] * 3] = (-24 - 34 * k) * D; o[B['fore' + L] * 3] = (-44 + 26 * k) * D; } } },
  };
}
