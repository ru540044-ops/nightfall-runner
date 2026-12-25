// お金の体の動き（純ロジック）: 片手でまく・両手で高くまく・しゃがんで拾う。motion.js の道具を受け取って、同じ形の表を返す
import { pose, poser } from './motion-fight.js';

const STEP = { legL: [-24, 0, 5], shinL: [18, 0, 0], footL: [4, 0, 0], legR: [16, 0, -6], shinR: [14, 0, 0], footR: [-16, 0, 0] }, EVEN = { legL: [-6, 0, 6], shinL: [10, 0, 0], footL: [-4, 0, 0], legR: [-6, 0, -6], shinR: [10, 0, 0], footR: [-4, 0, 0] };
/** 片手: 腰の横から、前の上へ大きくふる */
const LOW = pose({ hips: [4, -20, 0], spine: [4, -10, 0], chest: [4, -16, 0], neck: [0, 18, 0], head: [2, 22, 0] }, [26, 0, -26, -44, 20], [-24, 0, 12, -40, -10], STEP);
const HIGH = pose({ hips: [-2, 14, 0], spine: [-4, 8, 0], chest: [-6, 14, 0], neck: [-4, -14, 0], head: [-6, -16, 0] }, [-128, -8, -10, -18, 6], [-14, 0, 20, -34, -10], STEP);
const OUT = pose({ hips: [2, 20, 0], spine: [2, 10, 0], chest: [2, 16, 0], neck: [0, -18, 0], head: [-2, -20, 0] }, [-92, -18, 6, -10, 4], [-10, 0, 22, -30, -10], STEP);
/** 両手: かかえて、頭の上へほうる */
const HUG = pose({ hips: [10, 0, 0], spine: [8, 0, 0], chest: [8, 0, 0], neck: [-4, 0, 0], head: [6, 0, 0] }, [-22, 0, 4, -84, 34], [-22, 0, -4, -84, -34], { legL: [-26, 0, 7], shinL: [42, 0, 0], footL: [-16, 0, 0], legR: [-26, 0, -7], shinR: [42, 0, 0], footR: [-16, 0, 0] });
const FLING = pose({ hips: [-6, 0, 0], spine: [-8, 0, 0], chest: [-10, 0, 0], neck: [-6, 0, 0], head: [-14, 0, 0] }, [-152, 0, -28, -10, 0], [-152, 0, 28, -10, 0], EVEN);
const WIDE = pose({ hips: [-4, 0, 0], spine: [-4, 0, 0], chest: [-8, 0, 0], neck: [-6, 0, 0], head: [-14, 0, 0] }, [-112, 0, -52, -14, 0], [-112, 0, 52, -14, 0], EVEN);
/** 拾う: ひざを曲げて前へ。左右の手を、かわるがわる地面へ */
const CROUCH = { legL: [-112, 8, 12], shinL: [112, 0, 0], footL: [-16, 0, 0], legR: [-74, -6, -10], shinR: [118, 0, 0], footR: [-44, 0, 0] };
const GRAB = pose({ hips: [44, 0, 0], spine: [20, 0, 0], chest: [14, 0, 0], neck: [-18, 0, 0], head: [-10, 0, 0] }, [-66, 0, -2, -18, 8], [-50, 0, 8, -56, -20], CROUCH), GRAB2 = pose({ hips: [44, 0, 0], spine: [20, 0, 0], chest: [14, 0, 0], neck: [-18, 0, 0], head: [-10, 0, 0] }, [-50, 0, -8, -56, 20], [-66, 0, 2, -18, -8], CROUCH);

export function cashClips({ B, D, S, TAU, stand, ease }) {
  const { put, run } = poser({ B, D, ease }), once = (sec, K) => ({ sec, once: 1, f: (o, t) => { stand(o, 0); run(o, K, t); } });
  return {
    toss: once(0.5, [[0, LOW], [0.38, HIGH], [0.55, OUT], [1, OUT]]), fling: once(0.9, [[0, HUG], [0.2, HUG], [0.42, FLING], [0.6, WIDE], [1, WIDE]]),
    gather: { sec: 0.7, f: (o, t) => { stand(o, 0); put(o, GRAB); put(o, GRAB2, 0.5 - 0.5 * S(t * TAU + 1.57)); } },
  };
}
