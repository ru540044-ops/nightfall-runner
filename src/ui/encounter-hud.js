import { bus } from '../core/events.js';

// ボス / 護衛対象の体力バー。値が変わった時だけ DOM を更新する
export function createEncounterHud() {
  const bars = {
    boss: { el: document.getElementById('boss-bar'), fill: document.getElementById('boss-fill'), last: -1, shown: false },
    escort: { el: document.getElementById('escort-bar'), fill: document.getElementById('escort-fill'), last: -1, shown: false },
  };
  function apply(b, d) {
    const show = d.show !== false && (d.hp ?? 0) > 0;
    if (show !== b.shown) { b.shown = show; b.el.hidden = !show; }
    const k = Math.round(Math.max(0, d.hp ?? 0) / (d.max || 1) * 100);
    if (k !== b.last) { b.last = k; b.fill.style.transform = `scaleX(${k / 100})`; }
  }
  bus.on('boss:hp', (d) => apply(bars.boss, d));
  bus.on('escort:hp', (d) => apply(bars.escort, d));
}
