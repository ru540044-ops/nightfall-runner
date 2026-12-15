import { bus } from '../core/events.js';
import { game } from '../core/state.js';

// 章タイトルカード・ログ取得ポップアップ・サイド依頼の通知
export function createStoryToasts() {
  const $ = (id) => document.getElementById(id);
  const card = $('chapter-card'), pop = $('log-pop');
  let t1 = 0, t2 = 0;
  const CAT = { diary: '日記', radio: '無線録音', research: '研究メモ' };
  bus.on('story:chapter', ({ n, title, restore }) => {
    if (game.status !== 'playing') return;
    $('cc-n').textContent = `CHAPTER ${n}${restore ? ' — CONTINUE' : ''}`; $('cc-t').textContent = title;
    card.hidden = false; card.classList.remove('is-show'); void card.offsetWidth; card.classList.add('is-show');
    clearTimeout(t1); t1 = setTimeout(() => { card.hidden = true; }, 3800);
  });
  const toast = (head, text, ms) => {
    $('lp-h').textContent = head; $('lp-t').textContent = text; pop.hidden = false;
    pop.classList.remove('is-show'); void pop.offsetWidth; pop.classList.add('is-show');
    clearTimeout(t2); t2 = setTimeout(() => { pop.hidden = true; }, ms);
  };
  bus.on('story:log', ({ cat, title, text }) => toast(`LOG // ${CAT[cat] || ''} — ${title}`, text, 7000));
  bus.on('story:checkpoint', () => pop.hidden && toast('CHECKPOINT', '進行状況を保存しました', 1800));
  bus.on('story:sideDone', ({ title }) => toast('SIDE QUEST COMPLETE', title, 3500));
  bus.on('story:sideOffer', ({ title }) => toast('NEW SIDE QUEST', title + '（JOURNALから受注）', 3500));
}
