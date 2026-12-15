import { bus } from '../core/events.js';
import { game } from '../core/state.js';

// 無線メッセージ台本。イベントに紐づけて comms ウィンドウへ流す
const SCRIPT = {
  start: 'ランナー、聞こえるか？ 日没までに屋上のバッテリーを12個集めろ。夜が来る前にだ。',
  night: '日没だ！ 感染タイマーが動き出す。紫のUVライトの下へ逃げ込め。ライトは [LIGHT] で点灯。',
  day: '夜明けだ。よく生き延びた。今のうちに残りのバッテリーを回収しろ。',
  chase: 'ハウラーに見つかった！ナイトハンターが来るぞ！走れ、UVゾーンまで！',
  chaseUp: 'まだ増える！ 止まるな、UVライトを探せ！',
  safe: 'UVゾーンに入ったな。ここなら奴らは近寄れない。息を整えろ。',
  lowBio: '感染が進行してる…！ UVライトの下で回復するんだ、急げ！',
  battery: (n, t) => `バッテリー回収 ${n}/${t}。いいぞ、その調子だ。`,
  allBattery: '全部揃った！ 回収完了だ、よくやった！',
  dead: '…応答しろ、ランナー…。',
};
export function bindRadio(show) {
  const say = (key, ...a) => { const m = SCRIPT[key]; show(typeof m === 'function' ? m(...a) : m, key); };
  bus.on('start', () => setTimeout(() => say('start'), 800));
  bus.on('phase', ({ phase }) => game.status === 'playing' && say(phase === 'night' ? 'night' : 'day'));
  bus.on('chaseStart', () => say('chase'));
  bus.on('chaseUp', () => say('chaseUp'));
  bus.on('safe:enter', () => say('safe'));
  bus.on('radio:key', ({ key }) => say(key));
  bus.on('pickup', ({ count, total }) => { if (count === total) { say('allBattery'); setTimeout(() => { if (game.status === 'playing') { game.status = 'won'; bus.emit('win'); } }, 3500); } else if (count % 3 === 0) say('battery', count, total); });
  bus.on('dead', () => say('dead'));
}
