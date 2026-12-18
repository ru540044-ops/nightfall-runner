// 動的解像度: 遅いフレームが続くと pixelRatio の倍率(Ps)を下げ、軽い状態が続くと戻す。
// 元のゲームはタッチ端末だけ・下げるだけ・下限 0.68。ここでは DEV で ON/OFF・閾値・全端末適用を切り替えられる。
export function createScaler({ get, set, isTouch, tune, canRaise = () => true }) {
  let slow = 0, fast = 0;
  return {
    step(ms) {
      if (!tune.dyn || !(tune.dynAll || isTouch())) return false;
      const ps = get();
      if (ms > tune.slowMs) { slow++; fast = 0; } else { slow = Math.max(0, slow - 2); fast = ms < 20 ? fast + 1 : 0; }
      if (slow >= 10 && ps > tune.psMin) { set(Math.max(tune.psMin, +(ps - 0.16).toFixed(2))); slow = 0; return true; }
      if (fast >= 180 && ps < 1 && canRaise()) { set(Math.min(1, +(ps + 0.08).toFixed(2))); fast = 0; return true; }
      return false;
    },
    reset() { slow = fast = 0; set(1); },
  };
}
