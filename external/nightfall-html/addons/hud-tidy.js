// 画面の整理: 左の「目標」3 行を、いちばん達成に近い 1 行だけにたたむ。押すと 3 行に開く（開閉は覚える）。
// 目標の中身と進み方はゲーム（#missions）のまま。見せ方だけを変える。
import { isolate } from './dev-ui.js';

const KEY = 'nr-goals-open';
const CSS_TIDY = `
#missions{pointer-events:auto;min-height:44px;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#missions:not(.open)>div{display:none}
#missions[data-top="1"]:not(.open)>div:nth-child(1),#missions[data-top="2"]:not(.open)>div:nth-child(2),#missions[data-top="3"]:not(.open)>div:nth-child(3){display:flex}
#missions::after{content:attr(data-rest);display:inline-block;font-size:10px;font-weight:700;color:#b9cbd8;background:#07121b99;border-radius:6px;padding:2px 7px}
#missions:empty,#missions:not([data-top]){display:none}
`;
/** まだ終わっていない目標のうち、いちばん進んでいる物の番号（0 から）。同じなら上の物。空なら -1 */
export function topGoal(list) {
  let best = -1, b = -1; list.forEach(({ have, need }, i) => { const f = need > 0 ? have / need : 0; if (f < 1 && f > b) { b = f; best = i; } });
  return best < 0 && list.length ? 0 : best;
}
export const parseGoal = (t) => { const m = /(\d+)\s*\/\s*(\d+)/.exec(t || ''); return m ? { have: +m[1], need: +m[2] } : { have: 0, need: 1 }; };

export function createHudTidy({ doc, storage }) {
  let box = null, acc = 1, open = false; try { open = storage.getItem(KEY) === '1'; } catch { /* 読めなくても動く */ }
  const st = doc.createElement('style'); st.textContent = CSS_TIDY; doc.head.append(st);
  function show() { if (!box) return; box.classList.toggle('open', open); box.setAttribute('aria-expanded', String(open)); const n = box.children.length; box.dataset.rest = open ? '▴ たたむ' : n > 1 ? `▾ ほか ${n - 1} 件` : ''; }
  function find() {
    box = doc.getElementById('missions'); if (!box) return; isolate(box); box.setAttribute('role', 'button'); box.setAttribute('aria-label', '目標の一覧を開く・たたむ');
    box.addEventListener('click', () => { open = !open; try { storage.setItem(KEY, open ? '1' : '0'); } catch { /* 無視 */ } show(); });
  }
  return {
    get open() { return open; },
    tick(dt) {
      if ((acc += dt) < 0.4) return; acc = 0; if (!box) find(); if (!box) return;
      const i = topGoal([...box.children].map((c) => parseGoal((c.querySelector('em') || {}).textContent))); if (i < 0) delete box.dataset.top; else box.dataset.top = String(Math.min(3, i + 1)); show();
    },
  };
}
