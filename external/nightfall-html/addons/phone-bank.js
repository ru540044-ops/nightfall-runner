// スマホとパソコンの「銀行」の中身（ブロックの表を作るだけ。画面には触らない）。
import { fmt } from './yen-core.js';
import { DUE_DAYS, LOAN_FEE, INTEREST_MAX, LATE, RATE } from './bank-core.js';

const AMOUNTS = [1000, 10000, 100000], short = (n) => (n >= 10000 ? `${n / 10000} 万` : n.toLocaleString('en-US'));
export function createBankUi({ bank, yen }) {
  let note = '';
  const pick = (op, word, most, label = word) => ({ t: 'row', text: label, acts: [...AMOUNTS.map((n) => ({ id: `b:${op}.${n}`, label: short(n), off: n > most, aria: `${fmt(n)} を${word}` })), { id: `b:${op}.all`, label: '全部', off: most < 1, aria: `全部${word}` }] });
  function loan() {
    const max = bank.limit(); if (!bank.debt) return [{ t: 'kv', k: '借りられる額（Lv × 1 万円）', v: fmt(max) }, { t: 'row', text: '借りる', acts: [0.25, 0.5, 1].map((r) => { const n = Math.floor(max * r); return { id: `b:borrow.${n}`, label: fmt(n), aria: `${fmt(n)} を借りる` }; }) },
      { t: 'p', text: `手数料 ${LOAN_FEE * 100}% がつきます。ゲームの ${DUE_DAYS} 日（約 19 分）で返してください。過ぎると 1 日 ${LATE * 100}% ずつ増え、次の日から借金取りが来ます。` }];
    const d = bank.dueIn, have = Math.min(bank.debt, yen.balance + bank.balance);
    return [{ t: 'kv', k: '借金', v: fmt(bank.debt) }, { t: 'kv', k: '返す日', v: d > 0 ? `あと ${d} 日` : d === 0 ? '今日' : `${-d} 日過ぎている` }, pick('repay', '返す', have), { t: 'p', text: d < 0 ? '返す日を過ぎています。返し終わるまで、借金取りが来ます。' : '手持ちから返します。足りない分は、預金から出ます。' }];
  }
  return {
    home() { note = ''; },
    blocks() {
      const b = [{ t: 'kv', k: '預けている', v: fmt(bank.balance) }, { t: 'kv', k: '手持ちの yen', v: fmt(yen.balance) }]; if (note) b.push({ t: 'p', text: note });
      b.push(pick('put', '預ける', yen.balance), pick('take', '引き出す', bank.balance, 'おろす'), { t: 'p', text: `死ぬと手持ちの yen は 1 割減ります。預けた分は減りません。利息は 1 日 ${RATE * 100}%（${fmt(INTEREST_MAX)} まで）です。` }, { t: 'h', text: 'お金を借りる' }, ...loan(), { t: 'h', text: '最近の記録' });
      const log = bank.log(); if (!log.length) b.push({ t: 'p', text: 'まだありません。' }); for (const q of log.slice(0, 8)) b.push({ t: 'kv', k: q.name, v: `${q.n < 0 ? '−' : '＋'}${fmt(Math.abs(q.n))}` });
      b.push({ t: 'p', text: 'ゲームの中の架空の銀行です。本物のお金とは関係ありません。' }); return b;
    },
    /** 押されたボタン（「b:」の後ろ） */
    act(id) {
      const [op, v] = id.split('.'), n = v === 'all' ? 'all' : Number(v), f = { put: bank.deposit, take: bank.withdraw, borrow: bank.borrow, repay: bank.repay }[op]; if (!f) return; const got = f(n);
      note = !got ? 'できませんでした。金額を確かめてください。' : { put: `${fmt(got)} を預けました。`, take: `${fmt(got)} を引き出しました。`, borrow: `${fmt(got)} を借りました。`, repay: `${fmt(got)} を返しました。${bank.debt ? '' : '借金はもうありません。'}` }[op];
    },
  };
}
