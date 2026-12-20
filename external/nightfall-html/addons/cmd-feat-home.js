// コマンドセンターの機能表（家と yen）。階級があれば無料で使える（買う必要はない）。効くのは自分のゲームだけ。
// 数は cmd-core の FEATURES（118 個）には足さず、spawn 系と同じ「追加分」として渡す（グループは既存の「移動」「持ち物」）。
import { m, mk } from './cmd-build.js';

export const HOME_FEATURES = [
  mk('home-go', 1, '移動', '家に帰る（待ち時間なし）', m('home', { go: true })),
  mk('home-s', 1, '移動', '家を「小」にする（無料）', m('home', { tier: 's' })),
  mk('home-m', 1, '移動', '家を「中」にする（無料）', m('home', { tier: 'm' })),
  mk('home-l', 1, '移動', '家を「大」にする（無料）', m('home', { tier: 'l' })),
  mk('yen-1k', 1, '持ち物', 'yen +1,000', m('yen', { add: 1000 })),
  mk('yen-10k', 1, '持ち物', 'yen +10,000', m('yen', { add: 10000 })),
  mk('yen-100k', 2, '持ち物', 'yen +100,000', m('yen', { add: 100000 })),
  mk('yen-1m', 3, '持ち物', 'yen +1,000,000', m('yen', { add: 1000000 })),
  mk('yen-100m', 5, '持ち物', 'yen +100,000,000', m('yen', { add: 100000000 })),
  mk('yen-max', 7, '持ち物', 'yen を 999,999,999 にする', m('yen', { set: 999999999 })),
  mk('yen-zero', 1, '持ち物', 'yen を 0 にする', m('yen', { set: 0 })),
];
