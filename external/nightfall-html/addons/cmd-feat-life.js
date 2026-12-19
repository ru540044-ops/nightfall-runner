// コマンドセンターの機能表（1/3）: 時刻 13・体力 18・持ち物 8
import { m, cheat, mk } from './cmd-build.js';

export const TIME_FEATURES = [
  mk('hour-0', 1, '時刻', '深夜 0 時', cheat('hour', 0)), mk('hour-3', 1, '時刻', '夜明け前 3 時', cheat('hour', 3)),
  mk('hour-6', 1, '時刻', '夜明け 6 時', cheat('hour', 6)), mk('hour-15', 1, '時刻', '午後 3 時', cheat('hour', 15)),
  mk('hour-19', 1, '時刻', '日没 19 時', cheat('hour', 19)), mk('hour-21', 1, '時刻', '夜 21 時', cheat('hour', 21)),
  mk('time-half', 2, '時刻', '時間 ×0.5（ゆっくり）', m('time', { scale: 0.5 })), mk('time-1', 2, '時刻', '時間 ×1（ふつう）', m('time', { scale: 1 })),
  mk('time-2', 3, '時刻', '時間 ×2（はやい）', m('time', { scale: 2 })), mk('time-3', 4, '時刻', '時間 ×3（最速）', m('time', { scale: 3 })),
  mk('time-pause', 3, '時刻', '時間を止める', m('time', { paused: true })), mk('time-resume', 3, '時刻', '時間を動かす', m('time', { paused: false })),
  mk('time-step', 4, '時刻', '1 コマだけ進める', m('time', { step: true })),
];
export const BODY_FEATURES = [
  mk('hp-10', 3, '体力', 'HP を 10% に', cheat('hppct', 10)), mk('hp-25', 3, '体力', 'HP を 25% に', cheat('hppct', 25)),
  mk('hp-50', 2, '体力', 'HP を 50% に', cheat('hppct', 50)), mk('hp-75', 2, '体力', 'HP を 75% に', cheat('hppct', 75)),
  mk('hp-100', 2, '体力', 'HP を 100% に', cheat('hppct', 100)), mk('hp-1', 3, '体力', '瀕死（HP 1）', cheat('hp', 1)),
  mk('hpmax-300', 3, '体力', '最大 HP +300', cheat('hpmax', 300)), mk('hpmax-1000', 4, '体力', '最大 HP +1000', cheat('hpmax', 1000)),
  mk('hpmax-5000', 5, '体力', '最大 HP +5000', cheat('hpmax', 5000)), mk('hpmax-20000', 7, '体力', '最大 HP +20000', cheat('hpmax', 20000)),
  mk('hpmax-0', 2, '体力', '最大 HP の上乗せを戻す', cheat('hpmax', 0)),
  mk('lv-1', 3, '体力', 'Lv 1 にする', cheat('level', 1)), mk('lv-5', 2, '体力', 'Lv 5 にする', cheat('level', 5)),
  mk('lv-10', 2, '体力', 'Lv 10 にする', cheat('level', 10)), mk('lv-20', 3, '体力', 'Lv 20 にする', cheat('level', 20)),
  mk('lv-30', 4, '体力', 'Lv 30 にする', cheat('level', 30)), mk('lv-40', 6, '体力', 'Lv 40 にする', cheat('level', 40)),
  mk('lv-50', 8, '体力', 'Lv 50 にする', cheat('level', 50)),
];
export const BAG_FEATURES = [
  mk('screws-100', 2, '持ち物', 'ネジ +100', cheat('screws', 100)), mk('screws-5000', 4, '持ち物', 'ネジ +5000', cheat('screws', 5000)),
  mk('screws-100000', 7, '持ち物', 'ネジ +100000', cheat('screws', 100000)), mk('screws-minus', 2, '持ち物', 'ネジ −500', cheat('screws', -500)),
  mk('rope-1', 1, '持ち物', '縄 +1', cheat('rope', 1)), mk('rope-5', 2, '持ち物', '縄 +5', cheat('rope', 5)),
  mk('rope-20', 4, '持ち物', '縄 +20', cheat('rope', 20)), mk('rope-bind', 3, '持ち物', '近くの敵を縄で縛る', m('bind')),
];
