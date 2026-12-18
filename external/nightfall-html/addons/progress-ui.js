// 記録パネル（左端の「記録」ボタン → 全画面）と、実績解放の知らせ。タッチ優先: ボタンは 44px 以上、動きは opacity/transform だけ。
const CSS = `
#nrPgBtn{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 4px);min-width:44px;min-height:44px;padding:0 10px;border:1px solid #5fe8ff88;border-radius:6px;background:#0b1118cc;color:#cfefff;font:700 12px/1 system-ui,sans-serif;letter-spacing:.08em;z-index:60;touch-action:manipulation;-webkit-user-select:none;user-select:none}
body.driving #nrPgBtn,body.building #nrPgBtn{display:none}
#nrPg{position:fixed;inset:0;background:#05080cee;color:#e6f3ff;font:14px/1.45 system-ui,sans-serif;z-index:90;display:none;overflow:auto;-webkit-overflow-scrolling:touch;padding:calc(env(safe-area-inset-top,0px) + 12px) calc(env(safe-area-inset-right,0px) + 14px) 24px calc(env(safe-area-inset-left,0px) + 14px)}
#nrPg.on{display:block}#nrPg h2{margin:14px 0 6px;font-size:13px;letter-spacing:.14em;color:#8bd8ff}#nrPg .row{display:flex;gap:8px;align-items:center;min-height:44px;border-bottom:1px solid #ffffff14}
#nrPg .row b{flex:1;font-weight:600;color:#e6f3ff}#nrPg .row i{font-style:normal;color:#9fb4c4;font-variant-numeric:tabular-nums}#nrPg .on2,#nrPg .row b.on2{color:#ffd24a}#nrPg .bar{height:4px;background:#ffffff1f;border-radius:2px;flex:0 0 70px}#nrPg .bar>div{height:100%;background:#5fe8ff;border-radius:2px;transform-origin:left}
#nrPg button{min-height:44px;min-width:44px;padding:0 14px;border:1px solid #ffd24aaa;border-radius:6px;background:#2a2108;color:#ffd24a;font:700 13px system-ui,sans-serif;touch-action:manipulation}#nrPg .x{position:sticky;top:0;float:right;border-color:#5fe8ff88;background:#0b1118;color:#cfefff}
#nrPgT{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 70px);transform:translate(-50%,-12px);opacity:0;background:#0b1118ee;border:1px solid #ffd24a;color:#ffe9a8;padding:10px 16px;border-radius:6px;font:700 13px system-ui,sans-serif;z-index:95;pointer-events:none;transition:opacity .25s,transform .25s}#nrPgT.on{opacity:1;transform:translate(-50%,0)}
@media (prefers-reduced-motion:reduce){#nrPgT{transition:none}}`;
const LABEL = { kills: '倒した感染者', bigKills: '倒した大型', nights: '生き延びた夜', deepEnters: '地下へ降りた回数', deepSeconds: '地下にいた時間', rootsLit: '点けた UV の根', screws: '集めたネジ', levelUps: '上げたレベル', weapons: '手に入れた武器', distance: '走った距離', seconds: '遊んだ時間', hits: '受けたダメージ回数' };
const fmt = (k, v) => (k === 'seconds' || k === 'deepSeconds' ? `${Math.floor(v / 60)} 分` : k === 'distance' ? `${Math.round(v)} m` : String(Math.floor(v)));

export function createProgressUi({ doc, core, getProgress, onClaim, onOpen, extra = () => '', onAct = () => {} }) {
  const st = doc.createElement('style'); st.textContent = CSS; doc.head.append(st);
  const btn = doc.createElement('button'); btn.id = 'nrPgBtn'; btn.type = 'button'; btn.textContent = '記録'; btn.setAttribute('aria-label', '記録・日替わり目標・実績を開く');
  const panel = doc.createElement('div'); panel.id = 'nrPg'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
  const toast = doc.createElement('div'); toast.id = 'nrPgT'; toast.setAttribute('role', 'status');
  doc.body.append(btn, panel, toast);
  const stop = (e) => e.stopPropagation();   // ゲームの操作（視点・攻撃）に伝えない
  for (const el of [btn, panel]) for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'click']) el.addEventListener(ev, stop);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function render() {
    const p = getProgress(), goals = core.dailyProgress(core.dailyGoals(p.day.key), p.day.base, p.stats);
    const daily = goals.map((g) => { const done = g.have >= g.goal, got = p.day.claimed.includes(g.id);
      return `<div class="row"><b class="${done ? 'on2' : ''}">${esc(g.name)}</b><div class="bar"><div style="transform:scaleX(${(g.have / g.goal).toFixed(3)})"></div></div><i>${fmt(g.stat, g.have)}/${fmt(g.stat, g.goal)}</i>${got ? '<i>受取済</i>' : done ? `<button data-claim="${g.id}">+${g.pts}</button>` : `<i>+${g.pts}</i>`}</div>`; }).join('');
    const ach = core.ACHIEVEMENTS.map((a) => { const got = p.owned.includes(a.id), have = Math.min(a.goal, p.stats[a.stat] || 0);
      return `<div class="row"><b class="${got ? 'on2' : ''}">${got ? '★ ' : ''}${esc(a.name)}</b><i>${got ? '達成' : `${fmt(a.stat, have)}/${fmt(a.stat, a.goal)}`}</i><i>+${a.pts}</i></div>`; }).join('');
    const stats = Object.keys(LABEL).map((k) => `<div class="row"><b>${LABEL[k]}</b><i>${fmt(k, p.stats[k] || 0)}</i></div>`).join('');
    panel.innerHTML = `<button class="x" type="button" data-close>閉じる</button><h2>夜明けポイント <span class="on2">${p.points}</span>（見た目の交換用・強さは変わりません）</h2><h2>今日の目標</h2>${daily}<h2>実績 ${p.owned.length} / ${core.ACHIEVEMENTS.length}</h2>${ach}<h2>記録</h2>${stats}${extra()}`;
  }
  const open = (v) => { if (v) { render(); if (doc.exitPointerLock) doc.exitPointerLock(); onOpen && onOpen(true); } else onOpen && onOpen(false); panel.classList.toggle('on', v); };
  btn.addEventListener('click', () => open(true));
  panel.addEventListener('click', (e) => { const t = e.target; if (t.closest && t.closest('[data-close]')) open(false); const c = t.closest && t.closest('[data-claim]'); if (c) { onClaim(c.dataset.claim); render(); } const a = t.closest && t.closest('[data-act]'); if (a) { onAct(a.dataset.act, a.dataset.id); render(); } });
  let tt = 0; const say = (text) => { toast.textContent = text; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 3200); };
  return { btn, say, open, render, get isOpen() { return panel.classList.contains('on'); }, dispose() { btn.remove(); panel.remove(); toast.remove(); st.remove(); } };
}
