// 銀行とゲームの配線: 日を進める・知らせ・死んだ時に手持ちの yen を 1 割落とす・命令。
import { createBank } from './bank-core.js';
import { fmt } from './yen-core.js';

export function createBankFor({ G, home, storage }) {
  const say = (m) => { try { G.toast(m); } catch { /* 無視 */ } }, yen = home.yen;
  const B = createBank({ storage, yen, lv: () => G.level.lv, on(ev, v) {
    const mail = globalThis.__nrMail; if (mail && ['loan', 'due', 'crew', 'clear'].includes(ev)) mail.send(ev, '', v);
    if (ev === 'interest') say(`🏦 銀行の利息 +${fmt(v)}`);
    else if (ev === 'due') G.announce('今日が返す日', `借金 ${fmt(v)}。過ぎると、借金取りが来る`);
    else if (ev === 'late') say(`🏦 返す日を過ぎている。遅れ賃 ${fmt(v)}（借金 ${fmt(B.debt)}）`);
    else if (ev === 'clear') say('🏦 借金を全部返した');
  } });
  G.onReset((fresh) => { if (fresh) return; const lost = yen.loseOnDeath(); if (lost) say(`手持ちの ${fmt(lost)} を落とした${B.balance ? '（銀行の分は無事）' : '。銀行に預けると守られる'}`); });
  B.admin = (op, n) => {
    if (op === 'set') return `預金を ${fmt(B.set(n))} にした`; if (op === 'owe') return `借金を ${fmt(B.owe(n))} にした`;
    if (op === 'day') { B.skip(1); return `銀行の 1 日を進めた（預金 ${fmt(B.balance)}・借金 ${fmt(B.debt)}）`; } throw new Error('その命令はありません');
  };
  return B;
}
