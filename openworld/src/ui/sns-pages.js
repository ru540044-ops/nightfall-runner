// SNS の画面のつづき 2: 話題の表・タグの画面・文とアンケートの投稿・保存とリポスト・炎上の知らせ
import { many } from '../sns/fame.js';
import { tagsIn } from '../sns/trend.js';
import { h, icon } from './sns-parts.js';

export function createPages(C) {
  const { N, S, Q } = C, F = N.F; let all = false, tab = 'posts';
  const field = (hint, max, v = '') => { const i = h('input', { type: 'text', maxlength: max, placeholder: hint, 'aria-label': hint, autocomplete: 'off', value: v }); i.addEventListener('keydown', (e) => e.stopPropagation()); return i; };
  const Pg = {
    /** 今日の話題。押すと、そのタグの投稿 */
    trends() { const box = h('div.trends'), draw = () => { const L = F.trends(); box.replaceChildren(h('h3', null, '今日の話題'), ...L.slice(0, all ? 10 : 4).map((t, i) => h('button.tr1', { on: () => C.go(() => Pg.tag(t)) }, h('i', null, i + 1), h('span', null, h('b', null, t.tag), h('small', null, `${many(t.n)} 件の投稿${t.mine ? '・あなたの事かも' : ''}`)))), h('button.more', { on: () => { all = !all; draw(); } }, all ? 'たたむ' : '10 位まで見る')); }; draw(); return box; },
    tag(t) { const own = S.posts.filter((q) => tagsIn(q.text).includes(t.tag)); return [C.head(t.tag), h('div.scroll', null, h('div.taghead', null, h('p', null, `${many(t.n)} 件の投稿。このタグを付けると、広まりやすくなります。`), h('button.fo', { on: () => C.go(() => Pg.write(false, t.tag + ' ')) }, 'このタグで投稿する')), h('div.list', null, own.map((q) => Q.post(q, true)), F.about(t).map((q) => Q.post(q))))]; },
    /** 「投稿する」を押した時 */
    plus() { const go = (f) => () => { w.remove(); f(); }, w = Q.sheet('投稿する', h('button.fo', { on: go(() => N.shot()) }, '写真・動画をとる'), h('button.fo.on', { on: go(() => C.go(() => Pg.write(false))) }, 'ひとことを書く'), h('button.fo.on', { on: go(() => C.go(() => Pg.write(true))) }, 'アンケートをとる')); C.open(w); },
    write(poll, first = '') {
      const text = field(poll ? '聞きたい事' : 'いま、どうしてる？', 120, first), a = field('左の答え', 16), b = field('右の答え', 16), bad = h('p.warn', { role: 'alert' }); const send = () => { const t = text.value.trim(); if (!t || (poll && (!a.value.trim() || !b.value.trim()))) { bad.textContent = poll ? '聞きたい事と、答えを 2 つ書いてください。' : '文を書いてください。'; return; } N.say(t, poll ? [a.value.trim(), b.value.trim()] : null); tab = 'posts'; C.tab('me'); };
      return [C.head(poll ? 'アンケート' : 'ひとこと'), h('div.scroll.compose', null, h('div.box', null, text), poll ? h('div.two', null, h('div.box', null, a), h('div.box', null, b)) : null, h('h3', null, '話題のタグ'), h('div.chips', null, F.trends().slice(0, 6).map((t) => h('button', { on: () => { if (!text.value.includes(t.tag)) text.value = (text.value.trim() + ' ' + t.tag).trim().slice(0, 120); } }, t.tag))), bad, h('button.fo', { on: send }, '投稿する'))];
    },
    /** 炎上している時だけ出る板 */
    burn() { const v = N.burn(); if (v < 35) return null; const done = S.sorry === N.day(); return h('div.burnbox', null, h('b', null, '炎上しています'), h('p', null, 'きびしいコメントが付いて、フォロワーがへっていきます。時間がたつか、あやまると、おさまります。'), h('button.fo', { on: () => { if (N.sorry()) C.redraw(); }, disabled: done }, done ? '今日は、もうあやまりました' : 'あやまる投稿をする')); },
    /** 自分のページの下: 投稿・保存・リポスト */
    mine(grid, none) { const box = h('div'), T = [['posts', '投稿', 'home'], ['re', 'リポスト', 'again'], ['kept', '保存', 'save']], draw = () => { const L = S[tab] || []; box.replaceChildren(h('div.seg', { role: 'tablist' }, T.map(([k, n, i]) => h('button', { on: () => { tab = k; draw(); }, role: 'tab', 'aria-selected': tab === k }, icon(i), n))), L.length ? grid(L, tab === 'posts') : tab === 'posts' ? none() : h('p.empty', null, tab === 're' ? 'リポストした投稿が、ここに並びます' : '保存した投稿が、ここに並びます')); }; draw(); return box; },
  }; return Pg;
}
