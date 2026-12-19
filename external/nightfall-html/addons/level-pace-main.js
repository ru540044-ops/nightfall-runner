// レベルの進み方の配線。経験値の入れ方（山場まで待たせる）・ひらめき・強化ボタン・あと少し・上がったときの演出。
// 元のコード（`Le.earn` / `Je.levelled` / 強化画面の自動表示）からは `window.__nrPace` のこの窓口だけを呼ぶ。classic = true なら何もしない。
import { totalFor, holdPlan, flashRoll, FLASH, HOLD_MAX_S, LOW_HP, nearState, need, levelOf, peakOf, perksOnLevel, CAP } from './level-pace.js';
import { createPaceUi } from './level-pace-ui.js';

const HELD_KEY = 'nr-exp-held';
export function createPace({ G, X, doc, storage, rnd = Math.random, classic = false }) {
  let held = 0, heldFor = 0, releasing = false, peakNow = false, prevLv = G.level.lv, lastKill = null, flashed = false, prevSnap = null;
  try { held = Math.max(0, Number(storage.getItem(HELD_KEY)) || 0); } catch { held = 0; }
  if (held > 0) heldFor = HOLD_MAX_S;   // 前回の続き: 遊び始めてすぐ出す
  const saveHeld = () => { try { storage.setItem(HELD_KEY, String(held)); } catch { /* 保存できなくても遊びは止めない */ } };
  const ui = classic ? null : createPaceUi({ doc, onOpen: () => { try { G.spree.openPerk(); } catch { /* 開けないときは何もしない */ } } });
  const hpRate = () => (G.maxHp > 0 ? G.hp / G.maxHp : 1);
  function release() { if (held <= 0) return; releasing = true; try { G.reward(0, 0); } finally { releasing = false; } saveHeld(); }
  return {
    // Le.earn から。いま入れる分を返す（残りは held に貯めて、山場で出す）
    hold(c, ctx) {
      if (classic) return c;
      const r = holdPlan({ c, t: ctx.t, e: ctx.e, held, peak: releasing || peakNow || hpRate() < LOW_HP, cap: ctx.cap || CAP });
      if (r.held > 0 && held === 0) heldFor = 0;
      if (r.held !== held) { held = r.held; saveHeld(); }
      return r.add;
    },
    // 敵を倒したときの経験値。倒した 1 回につき 1 回だけ抽選（夜のボーナスの 2 回目も同じ結果）
    exp(n, base) {
      if (classic || !n) return base;
      if (n !== lastKill) {
        lastKill = n; flashed = flashRoll(rnd, !!n.boss); if (n.boss) peakNow = true;
        if (flashed) { G.toast('ひらめき！ 経験値 ×' + FLASH.mult); G.sound(700, 1800, 0.35, 0.14); ui.play('flash'); }
      }
      return flashed ? Math.round(base * FLASH.mult) : base;
    },
    perksOnLevel(lv) { const k = perksOnLevel(prevLv, lv, classic); prevLv = lv; return k; },
    onLevel() { if (classic) return; ui.play('level'); G.sound(520, 1560, 0.5, 0.14); try { G.spree.jolt(0.25); } catch { /* 揺れなくても遊べる */ } },
    tick(dt) {
      if (classic) return;
      peakNow = false;
      if (!X.active()) { ui.setBadge(0); return; }
      const snap = { combo: G.spree.combo | 0, chased: !!G.chased, day: X.ls(), hp: hpRate() };
      const pk = peakOf(prevSnap, snap); prevSnap = snap;
      if (held > 0) { heldFor += dt; if (pk || heldFor >= HOLD_MAX_S) release(); }
      const { lv, into } = levelOf(G.level.total), s = lv >= CAP ? { near: false, show: false, left: 0 } : nearState(into, need(lv));
      ui.setNear({ ...s, held: held > 0 });
      ui.setBadge(G.spree.choosing ? 0 : G.spree.pending | 0);
    },
    // 管理者のレベル調整用: そのレベルの始まりの総経験値（今の式で）。待たせている分は出してしまう
    expFor(lv) { return totalFor(Math.max(1, Math.min(CAP, lv | 0)), 0, classic); },
    release, get held() { return held; }, get classic() { return classic; }, ui,
    dispose() { if (ui) ui.dispose(); },
  };
}
