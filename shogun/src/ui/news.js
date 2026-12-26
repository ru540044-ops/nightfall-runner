// 出来事のお知らせと音
import { RES_NAMES } from './dom.js';
export function announce(e, hud, sound) {
  if (e.type === 'warning') { sound.horn(); hud.say('敵の大軍が来る！ 総攻撃に備えよ', 'big'); } else if (e.type === 'total') { sound.drum(6); hud.say('総攻撃！ 四方から敵が来る', 'big'); } else if (e.type === 'raid') { sound.drum(3); hud.say('敵が攻めて来た'); } else if (e.type === 'convoy') hud.say('敵の荷駄隊が通る。襲えば物資が手に入る');
  else if (e.type === 'loot') hud.say(`${e.convoy ? '荷駄を奪った' : '敵の物資を奪った'}: ${Object.entries(e.got).map(([k, v]) => `${RES_NAMES[k]}+${v}`).join(' ')}`);
  else if (e.type === 'broken') hud.say('建物がこわされた');
  else if (e.type === 'fallen') hud.say('味方の部隊が全滅した');
  else if (e.type === 'repelled') { sound.chime(); hud.say('総攻撃を退けた！'); } else if (e.type === 'upgrade') hud.say(`本陣が「${e.name}」になった`);
}
