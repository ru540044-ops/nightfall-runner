// コマンドセンターの機能表（家と yen）。階級があれば無料で使える（買う必要はない）。効くのは自分のゲームだけ。
// 数は cmd-core の FEATURES（118 個）には足さず、spawn 系と同じ「追加分」として渡す（グループは既存の「移動」「持ち物」）。
import { m, mk } from './cmd-build.js';

export const HOME_FEATURES = [
  mk('home-go', 1, '移動', '家に帰る（待ち時間なし）', m('home', { go: true })),
  mk('home-s', 1, '移動', '家を「小」にする（無料）', m('home', { tier: 's' })),
  mk('home-m', 1, '移動', '家を「中」にする（無料）', m('home', { tier: 'm' })),
  mk('home-l', 1, '移動', '家を「大」にする（無料）', m('home', { tier: 'l' })),
  mk('home-tower', 1, '移動', 'タワマン（6 階・寝室 10）にする（無料）', m('home', { tier: 'tower' })),
  mk('home-shelter', 1, '移動', '地下シェルター（寝室 10）にする（無料）', m('home', { tier: 'shelter' })),
  mk('home-secure', 1, '移動', 'セキュリティーハウス（30 億円・2 階）にする（無料）', m('home', { tier: 'secure' })),
  mk('life-sleep', 1, '移動', '夜明けまで寝る（夕方〜夜・全回復）', m('life', { sleep: true })),
  mk('life-power-on', 1, '移動', '家の発電所を入れる', m('life', { power: true })),
  mk('life-power-off', 1, '移動', '家の発電所を切る', m('life', { power: false })),
  mk('life-dogs-2', 1, '移動', '犬 2 匹をついてこさせる（ルーク・ベア）', m('life', { dogs: [0, 1] })),
  mk('life-dogs-0', 1, '移動', '犬を家に戻す', m('life', { dogs: [] })),
  mk('ride-super', 1, '移動', '赤いスーパーカーを出す（無料）', m('ride', { kind: 'super' })),
  mk('ride-fort', 1, '移動', '移動要塞トラックを出す（無料）', m('ride', { kind: 'fort' })),
  mk('ride-jet', 1, '移動', 'プライベートジェットを出す（無料）', m('ride', { kind: 'jet' })),
  mk('life-meal-ramen', 1, '持ち物', '食料庫へ「全部のせ」ラーメンを 5 つ', m('life', { meal: 'ramen.zen', n: 5 })),
  mk('yen-1k', 1, '持ち物', 'yen +1,000', m('yen', { add: 1000 })),
  mk('yen-10k', 1, '持ち物', 'yen +10,000', m('yen', { add: 10000 })),
  mk('yen-100k', 2, '持ち物', 'yen +100,000', m('yen', { add: 100000 })),
  mk('yen-1m', 3, '持ち物', 'yen +1,000,000', m('yen', { add: 1000000 })),
  mk('yen-100m', 5, '持ち物', 'yen +100,000,000', m('yen', { add: 100000000 })),
  mk('yen-3b', 5, '持ち物', 'yen +3,000,000,000（30 億円）', m('yen', { add: 3000000000 })),
  mk('yen-max', 7, '持ち物', 'yen を 99,999,999,999 にする', m('yen', { set: 99999999999 })),
  mk('yen-zero', 1, '持ち物', 'yen を 0 にする', m('yen', { set: 0 })),
];
