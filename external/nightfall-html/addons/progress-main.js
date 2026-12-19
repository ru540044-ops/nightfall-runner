// 記録・日替わり目標・実績の配線。保存先は localStorage（nr-progress）。ポイントは見た目の交換用で、強さは変えない。
import { loadProgress, addStats, newlyUnlocked, claimable, dayKey, dailyGoals, dailyProgress, ACHIEVEMENTS } from './progress-core.js';
import { createTracker } from './progress-track.js';
import { createProgressUi } from './progress-ui.js';
import { CATALOG, sanitizeCos, buy, equip, item, applyTint } from './cosmetics-core.js';

export function createProgress({ G, X, day, doc, storage, mats = () => [], enabled = () => true }) {
  const KEY = 'nr-progress'; let progress = loadProgress(storage.getItem(KEY)), acc = {}, t = 0, dirty = false;
  progress.cos = sanitizeCos(progress.cos); const memo = new WeakMap(); let tinted = false;
  const tint = () => { const it = item(progress.cos.eq.tint); applyTint(mats(), it && it.rgb, memo); tinted = true; };
  const sample = createTracker({ G, X, day });
  const save = () => { try { storage.setItem(KEY, JSON.stringify(progress)); } catch { /* 容量いっぱいでも遊びは止めない */ } dirty = false; };
  const ui = createProgressUi({
    doc, core: { dailyGoals, dailyProgress, ACHIEVEMENTS }, getProgress: () => progress,
    extra: () => (typeof window !== 'undefined' && window.__nrAdminBoss ? window.__nrAdminBoss.titlesHtml() : '') + (typeof window !== 'undefined' && window.__nrDuel ? window.__nrDuel.titlesHtml() : '') + `<h2>見た目の交換（強さは変わりません）</h2>` + CATALOG.map((c) => { const own = progress.cos.owned.includes(c.id), eq = progress.cos.eq[c.slot] === c.id;
      const act = c.premium ? '<i>準備中</i>' : eq ? '<i class="on2">装備中</i>' : own ? `<button data-act="equip" data-id="${c.id}">装備</button>` : progress.points >= c.price ? `<button data-act="buy" data-id="${c.id}">${c.price} で交換</button>` : `<i>${c.price} 必要</i>`;
      return `<div class="row"><b>${c.name}</b>${act}</div>`; }).join(''),
    onAct(act, id) { if (act === 'buy') { const r = buy(progress.cos, progress.points, id); if (r.ok) { progress.points = r.points; equip(progress.cos, id); tint(); save(); ui.say('交換しました'); } } else if (act === 'equip' && equip(progress.cos, id)) { tint(); save(); } },
    onClaim(id) { const g = claimable(progress).find((x) => x.id === id); if (!g) return; progress.day.claimed.push(id); progress.points += g.pts; save(); ui.say(`目標達成  +${g.pts} 夜明けポイント`); },
  });
  function flush() {
    if (!Object.keys(acc).length) return;
    addStats(progress.stats, acc); acc = {}; dirty = true;
    if (progress.day.key !== dayKey()) progress.day = { key: dayKey(), base: { ...progress.stats }, claimed: [] };
    for (const a of newlyUnlocked(progress.stats, progress.owned)) { progress.owned.push(a.id); progress.points += a.pts; ui.say(`実績「${a.name}」  +${a.pts}`); }
  }
  return {
    tick(dt) {
      ui.btn.hidden = !enabled(); if (!enabled()) return;
      const d = sample(dt); for (const k of Object.keys(d)) acc[k] = (acc[k] || 0) + d[k];
      if (!tinted && mats().length) tint();
      t += dt; if (t < 2) return; t = 0; flush(); if (dirty) save(); if (ui.isOpen) ui.render();
    },
    get progress() { return progress; }, ui, claimable: () => claimable(progress), flush, save,
    dispose() { flush(); save(); ui.dispose(); },
  };
}
