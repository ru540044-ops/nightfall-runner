// チュートリアルの進行ロジック（DOM 非依存）。steps を順に提示し、待ち条件を満たしたら次へ。
// 入力の監視(poll)は tick(dt) で行う。コールバック: onStep(step|null, index, total) / onDone(skipped)
const POLLS = {
  move: (i) => Math.hypot(i.moveX || 0, i.moveY || 0) > 0.4,
  look: (i, s) => (i.lookTotal || 0) - s.look0 > 1.2,
  dash: (i) => !!i.held?.dash,
};
export function createTutorialFlow({ steps, bus, input, onStep = () => {}, onDone = () => {}, minGap = 0.8 }) {
  let idx = -1, gap = 0, off = null, running = false, snap = { look0: 0 };
  const clear = () => { off?.(); off = null; };
  function show() {
    clear(); const s = steps[idx];
    if (!s) { running = false; onStep(null, idx, steps.length); onDone(false); return; }
    snap = { look0: input?.lookTotal || 0 }; gap = minGap; onStep(s, idx, steps.length);
    if (s.wait.event) off = bus.on(s.wait.event, () => { if (gap <= 0) next(); });
  }
  function next() { idx++; show(); }
  return {
    start() { if (running) return; running = true; idx = 0; show(); },
    tick(dt) {
      if (!running) return; if (gap > 0) { gap -= dt; return; }
      const s = steps[idx]; if (s?.wait.poll && POLLS[s.wait.poll](input, snap)) next();
    },
    skip() { if (!running) return; running = false; clear(); onStep(null, idx, steps.length); onDone(true); },
    get running() { return running; }, get index() { return idx; },
    dispose() { clear(); running = false; },
  };
}
