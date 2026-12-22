// スマホの「お金」「株」の中身（ブロックの表を作るだけ。画面には触らない）。売り買いは market-main.js に渡す。
import { CURRENCIES, COMPANIES, GOODS, assetOf } from './market-data.js';
import { FEE } from './wallet-core.js';

const yenText = (a, v) => '¥' + v.toLocaleString('en-US', { minimumFractionDigits: a.dec ? 1 : 0, maximumFractionDigits: a.dec ? 1 : 0 });
const num = (n) => n.toLocaleString('en-US'), y = (n) => '¥' + num(Math.round(n)), sign = (n) => (n >= 0 ? '＋' : '−') + y(Math.abs(n));
const ago = (t) => (t < 60 ? `${t} 秒前` : `${Math.floor(t / 60)} 分前`), unit = (a) => (a.kind === 'st' ? '株' : a.sym);
const NEWS_SHOWN = 3;

export function createMoneyUi({ money, yen, width = () => 360, height = () => 150 }) {
  const view = { money: null, stock: null, long: false, note: '' }; let tab = 'money';
  const w = money.wallet, row = (a) => { const n = w.have(a.id); return { t: 'asset', id: `m:pick:${a.id}`, name: a.name, sub: n ? `${num(n)} ${unit(a)} 持っている（${y(w.value(a.id))}）` : a.kind === 'st' ? `${a.what}${a.div ? '・配当あり' : ''}` : `もらえる所: ${a.how}`, price: yenText(a, money.price(a.id)), pts: money.hist(a.id, false) }; };
  function newsBlocks(id = null) {
    const list = money.news().filter((n) => !id || n.id === id).slice(0, id ? 3 : NEWS_SHOWN), b = [{ t: 'h', text: 'ニュース' }]; if (!list.length) b.push({ t: 'p', text: 'まだありません。2〜5 分ごとに出ます。' });
    for (const n of list) b.push({ t: 'item', text: `${n.rumor ? '【うわさ】' : '【発表】'}${assetOf(n.id).name}: ${n.text}（${ago(n.age)}）`, acts: id ? [] : [{ id: `m:pick:${n.id}`, label: '見る' }] }); return b;
  }
  const spanOf = (min) => (min >= 60 ? `${Math.floor(min / 60)} 時間${min % 60 ? ` ${min % 60} 分` : ''}` : `${min} 分`), note = () => (view.note ? [{ t: 'p', text: view.note }] : []);
  function detail(id) {
    const a = assetOf(id), p = money.price(id), have = w.have(id), most = w.most(id), long = view.long, st = a.kind === 'st', pts = money.hist(id, long), wide = width() > 612;
    const buy = (n) => ({ id: `m:buy.${id}.${n}`, label: n === 'max' ? '最大' : num(n), off: n === 'max' ? most < 1 : n > most, aria: `${a.name} を ${n === 'max' ? '買えるだけ' : n} 買う` }), sell = (n) => ({ id: `m:sell.${id}.${n}`, label: n === 'max' ? '全部' : num(n), off: n === 'max' ? have < 1 : n > have, aria: `${a.name} を ${n === 'max' ? '全部' : n} 売る` });
    const graph = [{ t: 'chart', label: a.name, pts, step: long ? 60 : 10, span: spanOf(long ? pts.length - 1 : Math.round(pts.length / 6)), fmt: (v) => yenText(a, v), width: wide ? (width() - 16) / 2 : width(), height: height() }, { t: 'row', acts: [{ id: 'm:short', label: '20 分', on: !long }, { id: 'm:long', label: '2 時間', on: long }] }];
    const trade = [{ t: 'row', text: '買う', acts: [1, 10, 100, 'max'].map(buy) }, { t: 'row', text: '売る', acts: [1, 10, 100, 'max'].map(sell) }, ...note(), { t: 'kv', k: '持っている数', v: `${num(have)} ${unit(a)}` }]; if (have) trade.push({ t: 'kv', k: 'いま売ると', v: `${y(p * have * (1 - FEE))}（${sign(p * have * (1 - FEE) - w.cost(id))}）` });
    const b = [{ t: 'row', acts: [{ id: 'm:back', label: `← ${st ? '株' : 'お金'}の一覧へ` }] }, { t: 'h', text: `${a.name}（${st ? `${a.what}・1 株` : `1 ${a.sym}`}）` }, { t: 'cols', cols: [graph, trade] }];
    if (have) b.push({ t: 'kv', k: '買った平均', v: yenText({ dec: 1 }, w.cost(id) / have) }); b.push({ t: 'kv', k: 'いま買える数', v: `${num(most)} ${unit(a)}` });
    if (st) b.push({ t: 'kv', k: '配当', v: a.div ? `ゲームの 1 日ごとに ${a.div * 100}%` : 'なし（育つ会社）' }, ...newsBlocks(id)); else b.push({ t: 'kv', k: '使い道', v: a.use }, { t: 'kv', k: 'もらえる所', v: a.how });
    b.push({ t: 'p', text: `買う・売るには ${FEE * 100}% の手数料がかかります。` }); return b;
  }
  function moneyBlocks() {
    if (view.money) return detail(view.money); const here = money.site(), b = [{ t: 'kv', k: '全財産（yen + 通貨 + 株）', v: y(yen.balance + w.total()) }, { t: 'kv', k: 'yen', v: y(yen.balance) }, { t: 'h', text: 'ほかの通貨（押すと両替）' }, ...CURRENCIES.map((c) => row(assetOf(c.id)))];
    b.push({ t: 'h', text: '通貨のまま使える町の品物' }, ...note()); for (const g of GOODS) { const c = assetOf(g.cur); b.push({ t: 'item', text: `${g.name}　${g.price} ${c.sym}　${money.siteName(g.at)}`, acts: [{ id: `m:good.${g.id}`, label: '買う', off: here !== g.at || w.have(g.cur) < g.price }] }); }
    b.push({ t: 'p', text: '品物は、その町の中でだけ買えます。死ぬと yen は 1 割減りますが、ほかの通貨と株は減りません。' }); return b;
  }
  function stockBlocks() {
    if (view.stock) return detail(view.stock); const own = w.stocks(), b = [{ t: 'kv', k: '株の合計', v: y(own.reduce((t, c) => t + w.value(c.id), 0)) }, { t: 'kv', k: '売って出た もうけ', v: sign(w.profit) }, ...newsBlocks(), { t: 'h', text: '会社（押すと売り買い）' }];
    b.push(...COMPANIES.map((c) => row(assetOf(c.id)))); b.push({ t: 'p', text: '値段は 10 秒ごとに変わります。ニュースは、出てから 30 秒くらいで値段に効きます。【うわさ】は半分くらい外れて、逆に動きます。' }, { t: 'p', text: '会社も値段も架空です。本物のお金や株とは関係ありません。' }); return b;
  }
  return {
    blocks(t) { tab = t; return t === 'money' ? moneyBlocks() : stockBlocks(); }, get view() { return { ...view, tab }; }, home(t) { view[t] = null; view.note = ''; },
    /** 押されたボタン（「m:」の後ろ）。結果の文はボタンのすぐ近くに出す。返り値は { close, top } */
    act(id) {
      const [k, v] = id.split(':'), [op, what, n] = k.split('.'), cnt = n === 'max' ? 'max' : Number(n);
      if (k === 'short' || k === 'long') { view.long = k === 'long'; return {}; } view.note = '';
      if (k === 'pick') { view[assetOf(v).kind === 'st' ? 'stock' : 'money'] = v; return { top: true }; } if (k === 'back') { view[tab] = null; return { top: true }; }
      const r = op === 'buy' ? w.buy(what, cnt) : op === 'sell' ? w.sell(what, cnt) : op === 'good' ? money.buyGood(what) : null; if (r) view.note = r.msg; return { close: !!(r && r.close) };
    },
  };
}
