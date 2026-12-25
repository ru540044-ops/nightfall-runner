// けんか・銃・たむろの体の動き（純ロジック）。腕の角度は、手の場所から逆に計算した値。motion.js の道具を受け取って、同じ形の表を返す
const mix = (a, b, k) => a + (b - a) * k;
/** 腕の形: [肩 x, y, z, ひじ x, y] を右・左に */
export const pose = (torso, R, L, legs = {}) => ({ ...torso, armR: R.slice(0, 3), foreR: [R[3], R[4], 0], armL: L.slice(0, 3), foreL: [L[3], L[4], 0], handR: [0, 0, 0], handL: [0, 0, 0], ...legs });
const RR = [-60, 14, -33, -88, 36], RL = [-55, 22, 2, -59, -27], PR = [-74, 17, 0, -37, 43], PL = [-55, 21, -6, -71, -50];
const STANCE = { legL: [-18, 0, 5], shinL: [20, 0, 0], footL: [-4, 0, 0], legR: [10, 0, -6], shinR: [16, 0, 0], footR: [-10, 0, 0] };
const GUARD = pose({ hips: [2, -22, 0], spine: [4, -6, 0], chest: [6, -8, 0], neck: [0, 14, 0], head: [2, 18, 0] }, [-32, 16, -23, -122, 40], [-16, 35, -19, -140, -23], STANCE);
const JAB = pose({ hips: [4, -30, 0], spine: [4, -10, 0], chest: [4, -16, 0], neck: [0, 22, 0], head: [2, 26, 0] }, [-30, 16, -23, -124, 40], [-88, 0, 0, -6, 0], { ...STANCE, legL: [-26, 0, 5], shinL: [26, 0, 0] });
const HOOK0 = pose({ hips: [8, -34, 0], spine: [6, -12, 0], chest: [6, -20, 0], neck: [0, 26, 0], head: [2, 32, 0] }, [6, 0, -34, -84, 20], [-26, 30, -10, -136, -23], { ...STANCE, shinL: [32, 0, 0], shinR: [34, 0, 0], legL: [-24, 0, 5], legR: [2, 0, -6] });
const HOOK1 = pose({ hips: [2, 28, 0], spine: [2, 14, 0], chest: [0, 24, 4], neck: [0, -20, 0], head: [-4, -28, 0] }, [-92, 0, -22, -52, 60], [10, 0, 16, -110, -20], { ...STANCE, legR: [18, 0, -8], shinR: [22, 0, 0] });
const KICK0 = pose({ hips: [-4, 6, 0], spine: [6, 4, 0], chest: [6, 4, 0], neck: [0, -6, 0], head: [2, -6, 0] }, [-10, 0, -30, -90, 20], [-34, 0, 16, -96, -20], { legL: [2, 0, 4], shinL: [14, 0, 0], footL: [-8, 0, 0], legR: [-78, 0, -2], shinR: [112, 0, 0], footR: [-10, 0, 0] });
const KICK1 = pose({ hips: [-20, 14, 0], spine: [8, 4, 0], chest: [10, 4, 0], neck: [6, -8, 0], head: [8, -8, 0] }, [16, 0, -38, -60, 20], [-30, 0, 34, -84, -20], { legL: [22, 0, 5], shinL: [10, 0, 0], footL: [-10, 0, 0], legR: [-74, 0, -2], shinR: [6, 0, 0], footR: [-14, 0, 0] });
const WIND = pose({ hips: [0, -34, 0], spine: [0, -14, 0], chest: [0, -22, 0], neck: [0, 26, 0], head: [0, 36, 0] }, [-32, -10, -60, -106, 20], [-29, -1, 2, -101, -45], STANCE);
const STRIKE = pose({ hips: [4, 12, 0], spine: [4, 6, 0], chest: [4, 8, 0], neck: [0, -10, 0], head: [0, -12, 0] }, [-24, -21, 6, -84, 22], [-41, -20, -17, -40, -40], { ...STANCE, legL: [-28, 0, 5], shinL: [30, 0, 0] });
const FOLLOW = pose({ hips: [6, 34, 0], spine: [2, 14, 0], chest: [2, 20, 0], neck: [0, -26, 0], head: [0, -34, 0] }, [-28, -9, 11, -98, 42], [-47, -12, 33, -88, -36], { ...STANCE, legR: [18, 0, -6], shinR: [26, 0, 0] });
const FOLD = { legL: [-20, 0, 7], shinL: [24, 0, 0], footL: [-4, 0, 0], legR: [-20, 0, -7], shinR: [24, 0, 0], footR: [-4, 0, 0] }, ADDR = pose({ hips: [16, 0, 0], spine: [12, 0, 0], chest: [8, 0, 0], neck: [6, 0, 0], head: [10, 0, 0] }, [-34, 0, 14, -12, 6], [-34, 0, -14, -12, -6], FOLD), PUTT0 = { ...ADDR, spine: [12, -6, 0], chest: [8, -10, 0] }, PUTT1 = { ...ADDR, spine: [12, 6, 0], chest: [8, 12, 0] };
const REEL = pose({ hips: [-14, 10, 0], spine: [-8, 6, 0], chest: [-10, 6, 6], neck: [-10, 10, 0], head: [-14, 16, 8] }, [-24, 0, -36, -60, 20], [-46, 0, 30, -78, -20], { legL: [-16, 0, 6], shinL: [20, 0, 0], footL: [6, 0, 0], legR: [26, 0, -8], shinR: [12, 0, 0], footR: [-6, 0, 0] });
const HUNCH = pose({ hips: [20, -6, 0], spine: [12, 0, 0], chest: [10, 0, 0], neck: [6, 0, 0], head: [12, 6, 0] }, [-34, 0, 4, -96, 44], [-30, 0, -4, -100, -44], { legL: [-34, 0, 6], shinL: [34, 0, 0], footL: [-8, 0, 0], legR: [-22, 0, -8], shinR: [36, 0, 0], footR: [-14, 0, 0] });
const SQUAT = pose({ hips: [24, 0, 0], spine: [16, 0, 0], chest: [8, 0, 0], neck: [-14, 0, 0], head: [-16, 0, 0] }, [-47, -1, -9, -64, 7], [-55, 0, 8, -49, -7], { legL: [-134, 16, 24], shinL: [142, 0, 0], footL: [-30, 0, 0], legR: [-134, -16, -24], shinR: [142, 0, 0], footR: [-30, 0, 0] });

/** 姿勢を入れる put と、時刻つきの姿勢をなめらかにつなぐ run */
export function poser({ B, D, ease }) {
  const put = (o, p, k = 1) => { for (const b in p) { const i = B[b] * 3, v = p[b]; for (let n = 0; n < 3; n++) o[i + n] = mix(o[i + n], v[n] * D, k); } };
  const run = (o, K, t) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const [a, p] = K[i], [b, q] = K[i + 1], k = ease(Math.max(0, Math.min(1, (t - a) / (b - a)))); put(o, p); put(o, q, k); }; return { put, run };
}
export function fightClips({ B, D, S, TAU, stand, legs, ease, WALK }) {
  const { put, run } = poser({ B, D, ease });
  const once = (sec, K) => ({ sec, once: 1, f: (o, t) => { stand(o, 0); run(o, K, t); } }), add = (o, b, x, y = 0, z = 0) => { const i = B[b] * 3; o[i] += x * D; o[i + 1] += y * D; o[i + 2] += z * D; };
  const hold = (P, sec) => ({ sec, f: (o, t) => { stand(o, t); put(o, P); put(o, STANCE); const b = S(t * TAU); add(o, 'chest', b * 0.8); add(o, 'armR', -b * 0.5); add(o, 'armL', -b * 0.5); } }), march = (P) => ({ sec: 1.06, gait: 1, f: (o, t) => { legs(o, WALK, t); put(o, P); add(o, 'spine', 0, S(t * TAU) * 1.5); } });
  const hold2 = (P, sec) => ({ sec, f: (o, t) => { stand(o, 0); put(o, P); const b = S(t * TAU); add(o, 'chest', b * 0.7); } });
  return {
    guard: { sec: 0.9, f: (o, t) => { stand(o, 0); put(o, GUARD); const b = S(t * TAU); for (const L of ['L', 'R']) { add(o, 'leg' + L, -5 * b); add(o, 'shin' + L, 8 * b); add(o, 'foot' + L, -3 * b); add(o, 'arm' + L, 3 * b); } add(o, 'chest', 0, 3 * S(t * TAU * 0.5) ** 2); } },
    punchL: once(0.42, [[0, GUARD], [0.36, JAB], [0.46, JAB], [1, GUARD]]), hook: once(0.58, [[0, GUARD], [0.2, HOOK0], [0.42, HOOK1], [0.56, HOOK1], [1, GUARD]]),
    kick: once(0.62, [[0, GUARD], [0.24, KICK0], [0.42, KICK1], [0.54, KICK1], [0.74, KICK0], [1, GUARD]]), swing: once(0.62, [[0, GUARD], [0.2, WIND], [0.4, STRIKE], [0.58, FOLLOW], [0.7, FOLLOW], [1, GUARD]]),
    /** バッティング: かまえと、ふる */ batter: { sec: 1.4, f: (o, t) => { stand(o, 0); put(o, WIND); const b = S(t * TAU); add(o, 'chest', b * 1.2); add(o, 'armR', -b * 1.4); add(o, 'armL', -b * 1.4); } }, batswing: once(0.6, [[0, WIND], [0.25, STRIKE], [0.45, FOLLOW], [1, FOLLOW]]),
    /** ゴルフ: かまえ・ふる・パター */ address: hold2(ADDR, 1.6), golfswing: once(1, [[0, ADDR], [0.34, WIND], [0.42, WIND], [0.54, ADDR], [0.7, FOLLOW], [1, FOLLOW]]), putting: once(0.8, [[0, ADDR], [0.28, PUTT0], [0.5, PUTT1], [1, PUTT1]]),
    flinch: once(0.55, [[0, GUARD], [0.16, REEL], [0.45, REEL], [0.75, HUNCH], [1, HUNCH]]),
    squat: { sec: 4, f: (o, t) => { stand(o, 0); put(o, SQUAT); const b = S(t * TAU); add(o, 'chest', b * 1.2); add(o, 'head', b, S(t * TAU + 1) * 16); add(o, 'neck', 0, S(t * TAU + 1) * 8); } },
    ...POSES(hold, march),
  };
}
/** 銃を構える。立つ・歩く */
function POSES(hold, march) {
  const RIFLE = pose({ hips: [2, 0, 0], spine: [2, -14, 0], chest: [4, -22, 0], neck: [4, 14, 0], head: [2, 20, 4] }, RR, RL), PISTOL = pose({ hips: [2, 0, 0], spine: [0, -6, 0], chest: [2, -8, 0], neck: [0, 6, 0], head: [2, 7, 0] }, PR, PL);
  return { rifle: hold(RIFLE, 2.4), rifleWalk: march(RIFLE), pistol: hold(PISTOL, 2.4), pistolWalk: march(PISTOL) };
}
