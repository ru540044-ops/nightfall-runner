// スマホの「株」の画面: 会社の一覧・1 社のグラフと売り買い・持ち株・ニュース
import { FEE, LIMIT, backOf, costOf, moveOf, mostOf, priceOf } from '../market/core.js';
import { COMPANIES, companyOf } from '../market/data.js';
import { createChart, spark } from './market-chart.js';
import { h } from './sns-parts.js';

const pct = (v) => `${v > 0.0004 ? '▲' : v < -0.0004 ? '▼' : '－'} ${Math.abs(v * 100).toFixed(1)}%`, way = (v) => (v > 0.0004 ? '.up' : v < -0.0004 ? '.dn' : '');
export function createMarketUi(M) {
  const el = h('div.mkt'), main = h('div.mkmain'), nav = h('nav.mktabs'); el.append(main, nav); let tab = 'all', pick = null, long = false, n = 10, live = null; const $ = (y) => M.$(y), have = (id) => M.book.own[id]?.[0] || 0;
  const ago = (t) => { const m = Math.floor(((M.s.t - t) * 10) / 60); return m < 1 ? 'たった今' : m < 60 ? `${m} 分前` : `${Math.floor(m / 60)} 時間前`; }, mark = (c) => h('i.mk', { style: { background: c.c } }, c.code.slice(0, 1));
  const head = (t, back) => h('header.mktop', null, back ? h('button.mkback', { on: () => { pick = null; draw(); }, 'aria-label': '戻る' }, '‹') : null, h('b', null, t));
  const sum = () => { const w = M.worth(), paid = Object.values(M.book.own).reduce((a, o) => a + o[1], 0), g = w - paid; return h('div.mksum', null, h('div', null, h('small', null, '持ち株の値打ち'), h('b', null, $(w)), paid ? h('span' + way(g / paid), null, `${g >= 0 ? '＋' : '−'}${$(Math.abs(g))}（${pct(g / paid)}）`) : h('span', null, 'まだ持っていません')), h('div', null, h('small', null, '使えるお金'), h('b', null, $(M.yen())), h('span', null, `これまでのもうけ ${M.book.gain + M.book.div >= 0 ? '' : '−'}${$(Math.abs(M.book.gain + M.book.div))}`))); };
  const row = (c) => { const v = moveOf(M.s, c.id), k = have(c.id); return h('button.mkrow', { on: () => { pick = c.id; draw(); main.scrollTop = 0; } }, mark(c), h('span.mkn', null, h('strong', null, c.name), h('small', null, k ? `${k.toLocaleString('ja-JP')} 株・${$(priceOf(M.s, c.id) * k)}` : c.what)), spark(M.s.h[c.id], v), h('span.mkp', null, h('strong', null, $(priceOf(M.s, c.id))), h('small' + way(v), null, pct(v)))); };
  const note = (q, full) => { const c = companyOf(q.id); return h('button.mknews', { on: () => { pick = q.id; draw(); main.scrollTop = 0; } }, h('span' + (q.good ? '.up' : '.dn'), null, q.good ? '▲ 良い知らせ' : '▼ 悪い知らせ'), q.rumor ? h('em', null, 'うわさ') : null, h('small', null, ago(q.t)), h('p', null, full ? `${c.name}: ${q.text}` : q.text)); };
  const lists = {
    all: () => [head('株'), sum(), ...COMPANIES.map(row), h('p.mkfoot', null, '会社は全部架空です。10 秒ごとに値段が変わります。')],
    own: () => { const L = COMPANIES.filter((c) => have(c.id)); return [head('持ち株'), sum(), ...(L.length ? L.map(row) : [h('p.mkempty', null, 'まだ株を持っていません。「会社」から選んで買えます。')]), h('p.mkfoot', null, `受け取った配当 ${$(M.book.div)}\n配当は、次の日になるともらえます。`)]; },
    news: () => [head('ニュース'), ...(M.s.news.length ? M.s.news.map((q) => note(q, true)) : [h('p.mkempty', null, 'まだニュースがありません。少し待つと届きます。')]), h('p.mkfoot', null, 'ニュースが出て 30 秒ほどで、値段が動き始めます。「うわさ」は、半分くらい外れます。')],
  };
  /** 1 社の画面 */
  function company() {
    const c = companyOf(pick), price = h('b.mkbig'), move = h('span'), info = h('p.mkinfo'), cost = h('p.mkcost'), num = h('output', { 'aria-live': 'polite' }), B = h('button.buy', { on: () => { M.buy(pick, n); show(); } }), S = h('button.sell', { on: () => { M.sell(pick, Math.min(n, have(pick))); show(); } }), chart = createChart($), span = [['20 分', false], ['2 時間', true]].map(([t, v]) => h('button', { on: () => { long = v; show(); } }, t));
    const set = (v) => { n = Math.max(1, Math.min(9_999_999, Math.floor(v))); show(); }, most = () => mostOf(M.s, pick, M.yen(), have(pick)), chips = [[1, '1'], [10, '10'], [100, '100']].map(([v, t]) => h('button', { on: () => set(v) }, t + ' 株'));
    const show = () => {
      const s = M.s, v = moveOf(s, pick), k = have(pick), o = M.book.own[pick], m = most(); price.textContent = $(priceOf(s, pick)); move.className = way(v).slice(1); move.textContent = `${pct(v)}（今日）`; chart.set((long ? s.H : s.h)[pick], long ? 60 : 10); span.forEach((b, i) => b.setAttribute('aria-pressed', !!i === long));
      info.textContent = k ? `${k.toLocaleString('ja-JP')} 株を持っています（買った値段の平均 ${$(o[1] / k)}）` : c.div ? `持っていると、毎日 ${(c.div * 100).toFixed(1)}% の配当がもらえます。` : '配当はありません。長い目で見て、育つ会社です。'; num.textContent = n.toLocaleString('ja-JP') + ' 株'; cost.textContent = `買う ${$(costOf(s, pick, n))}　売る ${$(backOf(s, pick, Math.min(n, k || n)))}　（手数料 ${FEE * 100}%）`;
      B.textContent = m >= n ? '買う' : m > 0 ? `買えるのは ${m.toLocaleString('ja-JP')} 株まで` : M.yen() < costOf(s, pick, 1) ? 'お金が足りません' : `1 社 ${$(LIMIT)} まで`; B.disabled = m < n; S.textContent = k ? `${Math.min(n, k).toLocaleString('ja-JP')} 株を売る` : '売る'; S.disabled = !k;
    }; live = show; show();
    return [head(c.name, true), h('div.mkhead', null, mark(c), h('div', null, price, move), h('small', null, `${c.code}・${c.what}`)), chart.el, h('div.mkspan', { role: 'group', 'aria-label': 'グラフの長さ' }, ...span), info, h('div.mkqty', null, h('button', { on: () => set(n - (n > 100 ? 100 : n > 10 ? 10 : 1)), 'aria-label': '減らす' }, '−'), num, h('button', { on: () => set(n + (n >= 100 ? 100 : n >= 10 ? 10 : 1)), 'aria-label': '増やす' }, '＋')), h('div.mkchips', null, ...chips, h('button', { on: () => set(most() || have(pick) || 1) }, '最大')), cost, h('h3', null, 'この会社のニュース'), ...(M.s.news.some((q) => q.id === pick) ? M.s.news.filter((q) => q.id === pick).slice(0, 5).map((q) => note(q)) : [h('p.mkempty', null, '今は、ありません。')]), h('div.mkgo', null, B, S)];
  }
  function draw() { const at = main.scrollTop; live = null; main.replaceChildren(...(pick ? company() : lists[tab]())); main.scrollTop = pick ? 0 : at; nav.replaceChildren(...[['all', '会社'], ['own', '持ち株'], ['news', 'ニュース']].map(([k, t]) => h('button' + (tab === k ? '.on' : ''), { on: () => { tab = k; pick = null; draw(); main.scrollTop = 0; }, 'aria-pressed': tab === k ? 'true' : 'false' }, t))); }
  return { el, draw, back() { if (!pick) return false; pick = null; draw(); return true; }, /** 値段が動いた時 */ tick() { if (!el.isConnected) return; if (live) live(); else draw(); } };
}
