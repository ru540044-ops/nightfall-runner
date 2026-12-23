// コマンドセンターの機能表（通貨と株）。HOME_FEATURES と同じ「追加分」。階級があれば無料で、効くのは自分のゲームだけ。
import { m, mk } from './cmd-build.js';

export const MONEY_FEATURES = [
  mk('cur-usd', 1, '持ち物', 'ドル +1,000', m('money', { cur: 'usd', n: 1000 })),
  mk('cur-eur', 1, '持ち物', 'ユーロ +1,000', m('money', { cur: 'eur', n: 1000 })),
  mk('cur-gold', 3, '持ち物', '金 +100 g', m('money', { cur: 'gold', n: 100 })),
  mk('cur-nc', 1, '持ち物', 'ナイトコイン +1,000', m('money', { cur: 'nc', n: 1000 })),
  mk('mk-up', 5, '持ち物', '全部の株が急に上がる（約 1.5 倍）', m('market', { op: 'up' })),
  mk('mk-down', 5, '持ち物', '全部の株が急に下がる（約 2/3）', m('market', { op: 'down' })),
  mk('mk-news', 3, '持ち物', '株のニュースを 1 つ出す', m('market', { op: 'news' })),
  mk('mk-reset', 1, '持ち物', '株と通貨の値段を元に戻す（持っている分はそのまま）', m('market', { op: 'reset' })),
  mk('bk-1m', 3, '持ち物', '銀行の預金を 1,000,000 にする', m('bank', { op: 'set', n: 1000000 })),
  mk('bk-free', 1, '持ち物', '借金を消す', m('bank', { op: 'owe', n: 0 })),
  mk('bk-day', 1, '持ち物', '銀行の 1 日を進める（利息・返す日）', m('bank', { op: 'day' })),
  mk('bk-men', 3, '持ち物', '借金取りを呼ぶ（借金が無ければ 1 万円借りた事にする）', m('bank', { op: 'men' })),
  mk('rn-all', 5, '持ち物', '跡地 10 か所を全部、人の住む町にする', m('ruin', { op: 'set', no: 0, stage: 3 })),
  mk('rn-zero', 3, '持ち物', '跡地 10 か所を、ゾンビの巣に戻す', m('ruin', { op: 'set', no: 0, stage: 0 })),
  mk('ai-5', 5, '持ち物', 'AI をいちばん上まで育てて、街を未来の街にする', m('brain', { op: 'set', n: 5 })),
  mk('ai-0', 3, '持ち物', 'AI を最初に戻して、元の街にする', m('brain', { op: 'set', n: 0 })),
  mk('ai-data', 3, '持ち物', 'AI のデータ +500', m('brain', { op: 'data', n: 500 })),
  mk('rn-raid', 3, '持ち物', '取り返した町に、夜の襲撃を起こす', m('ruin', { op: 'raid' })),
];
// 「/money ドル 1000」の通貨の呼び方
export const CUR_WORDS = { usd: 'usd', 'ドル': 'usd', $: 'usd', eur: 'eur', 'ユーロ': 'eur', '€': 'eur', gold: 'gold', '金': 'gold', nc: 'nc', 'コイン': 'nc', 'ナイトコイン': 'nc' };
