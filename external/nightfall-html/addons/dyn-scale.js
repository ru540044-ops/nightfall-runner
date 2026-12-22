// 動的解像度: 遅いフレームが続くと pixelRatio の倍率(Ps)を下げ、軽い状態が続くと戻す。
//  - tune.slowMs（43ms = 約 23fps）より遅い: 必ず下げる
//  - tune.resMs（25ms = 40fps）より遅い: 下げてみる。2 回下げても速くならなければ、原因は描く細かさではない
//    （省電力モードの 30fps 固定など）ので、元の細かさに戻して、しばらく下げない
//  - 戻した直後にまた遅くなったら、その細かさは無理と覚えて、しばらく上げない（上げ下げの繰り返しを防ぐ）
const HOLD = 3600; // 約 1 分
export function createScaler({ get, set, isTouch, tune, canRaise = () => true }) {
  let slow = 0, fast = 0, mean = 0, tries = 0, before = 0, start = 1, locked = 0, cap = 1, hold = 0, raised = 1e9;
  const clear = () => { slow = fast = 0; };
  return {
    step(ms) {
      if (!tune.dyn || !(tune.dynAll || isTouch())) return false;
      const ps = get(), resMs = Math.min(tune.resMs || tune.slowMs, tune.slowMs);
      mean = mean ? mean + (Math.min(ms, 200) - mean) * 0.1 : ms; raised++;
      if (locked > 0) locked--;
      if (hold > 0 && --hold === 0) cap = 1;
      const limit = locked > 0 ? tune.slowMs : resMs;
      if (ms > limit) { slow++; fast = 0; } else { slow = Math.max(0, slow - 2); fast = ms < 20 ? fast + 1 : 0; }
      if (slow >= 10 && ps > tune.psMin) {
        if (mean <= tune.slowMs && tries >= 2 && mean > before * 0.92) { clear(); tries = 0; locked = HOLD; mean = 0; if (ps < start) set(start); return true; }
        if (raised < 240) { cap = Math.max(tune.psMin, +(ps - 0.08).toFixed(2)); hold = HOLD; }
        if (!tries) { before = mean; start = ps; }
        tries++; clear(); mean = 0; set(Math.max(tune.psMin, +(ps - 0.16).toFixed(2))); return true;
      }
      if (fast >= 180 && ps < cap && canRaise()) { clear(); tries = 0; raised = 0; set(Math.min(cap, +(ps + 0.08).toFixed(2))); return true; }
      return false;
    },
    reset() { clear(); mean = tries = locked = hold = 0; cap = 1; raised = 1e9; set(1); },
  };
}
