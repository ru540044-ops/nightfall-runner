import { bus } from '../core/events.js';
import { game } from '../core/state.js';
import { pause, resume, h } from './pause.js';

const FACTION = { sky: 'スカイ・コロニー', iron: 'アイアン・ヴァンガード', none: '単独' };
const CAT = { diary: '日記', radio: '無線録音', research: '研究メモ' };
// ジャーナル: メイン / サイド / ログ の 3 タブ。開いている間はゲームを一時停止
export function createJournal(engine) {
  const root = document.getElementById('scr-journal'); let tab = 'main', open = false;
  const btn = (txt, cls, fn) => { const b = h('button', cls, txt); b.type = 'button'; b.addEventListener('click', fn); return b; };
  function render() {
    root.replaceChildren();
    const s = engine.snapshot(), wrap = h('div', 'jr'), tabs = h('div', 'jr__tabs');
    for (const [k, l] of [['main', 'メイン'], ['side', `サイド（${s.sideActive.length}）`], ['logs', `ログ（${s.logs.filter((x) => x.found).length}/${s.logs.length}）`]])
      tabs.append(btn(l, 'jr__tab' + (tab === k ? ' is-on' : ''), () => { tab = k; render(); }));
    tabs.append(btn('閉じる ✕', 'jr__close', close));
    const body = h('div', 'jr__body');
    if (tab === 'main') {
      body.append(h('div', 'jr__h', `第${s.chapter.n}章「${s.chapter.title}」 / ${s.chapter.total}章`), h('p', 'jr__p', s.chapter.summary));
      body.append(h('div', 'jr__h', s.ended ? 'END' : '現在の目標'));
      if (s.objective) body.append(h('p', 'jr__obj', `◆ ${s.objective.text}  ${s.objective.progress}`));
      const f = s.flags, ch = [];
      if (f.faction) ch.push(`勢力: ${FACTION[f.faction]}`); if (f.jin) ch.push(`ジン: ${f.jin === 'spare' ? '見逃した' : '処断した'}`);
      if (f.kana) ch.push(`カナ: ${f.kana === 'save' ? '救出' : 'データ優先'}`);
      ch.push(`UV発電機 ${s.counters.gens}/4 · バッテリー ${s.counters.batteries}/12`);
      body.append(h('div', 'jr__h', '選択と進行'), h('p', 'jr__p', ch.join(' / ')));
    } else if (tab === 'side') {
      body.append(h('div', 'jr__h', '受注中'));
      if (!s.sideActive.length) body.append(h('p', 'jr__p', 'なし'));
      s.sideActive.forEach((q) => body.append(h('p', 'jr__obj', `◆ ${q.title}（${q.giver}）— ${q.text || ''} ${q.progress || ''}`)));
      body.append(h('div', 'jr__h', '新着の依頼'));
      if (!s.sideOffers.length) body.append(h('p', 'jr__p', '現在受注できる依頼はありません'));
      s.sideOffers.forEach((q) => { const r = h('div', 'jr__row'); r.append(h('p', 'jr__p', `${q.title}（${q.giver}）\n${q.desc}`)); const b = btn(q.full ? '上限(3)' : '受注', 'jr__go', () => { bus.emit('story:accept', { id: q.id }); render(); }); b.disabled = q.full; r.append(b); body.append(r); });
      body.append(h('div', 'jr__h', `達成済み（${s.sideDone.length}）`), h('p', 'jr__p', s.sideDone.map((q) => q.title).join(' / ') || 'なし'));
    } else {
      for (const cat of Object.keys(CAT)) {
        body.append(h('div', 'jr__h', CAT[cat]));
        s.logs.filter((l) => l.cat === cat).forEach((l) => {
          if (!l.found) { body.append(h('p', 'jr__lock', '？？？（未発見）')); return; }
          const d = h('details', 'jr__log'); d.append(h('summary', '', l.title), h('p', 'jr__p', l.text)); body.append(d);
        });
      }
    }
    wrap.append(tabs, body); root.append(wrap);
  }
  function openJ() { if (open || !pause()) return; open = true; tab = 'main'; render(); root.hidden = false; }
  function close() { if (!open) return; open = false; root.hidden = true; resume(); }
  bus.on('ui:journal', () => (open ? close() : openJ()));
  document.getElementById('btn-journal').addEventListener('click', () => bus.emit('ui:journal'));
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && open) close(); });
  bus.on('dead', close);
  return { get isOpen() { return open; }, status: () => game.status };
}
