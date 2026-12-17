// 画面が見えているときだけ一定間隔で更新する。裏にいる間は止まり、戻ってきたら（間隔を過ぎていれば）すぐ更新
export function createAutoRefresh({ intervalMs = 30000, tick, doc = globalThis.document, setT = setTimeout, clearT = clearTimeout, now = Date.now }) {
  let timer = null, last = now(), running = false;
  const schedule = () => { clearT(timer); timer = setT(fire, intervalMs); };
  async function fire() {
    if (!running) return;
    if (doc && doc.hidden) { schedule(); return; }   // 裏にいる間は何もしない
    last = now();
    try { await tick(); } catch { /* 次の周期でやり直す */ }
    if (running) schedule();
  }
  const onVis = () => { if (running && doc && !doc.hidden && now() - last >= intervalMs) { clearT(timer); fire(); } };
  return {
    start() { if (running) return; running = true; last = now(); doc && doc.addEventListener && doc.addEventListener('visibilitychange', onVis); schedule(); },
    stop() { running = false; clearT(timer); doc && doc.removeEventListener && doc.removeEventListener('visibilitychange', onVis); },
    isRunning: () => running, _fire: fire,
  };
}
