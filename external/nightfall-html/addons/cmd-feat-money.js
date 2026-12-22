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
];
// 「/money ドル 1000」の通貨の呼び方
export const CUR_WORDS = { usd: 'usd', 'ドル': 'usd', $: 'usd', eur: 'eur', 'ユーロ': 'eur', '€': 'eur', gold: 'gold', '金': 'gold', nc: 'nc', 'コイン': 'nc', 'ナイトコイン': 'nc' };
