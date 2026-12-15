import { PLAYER, STAMINA } from '../config/player.js';
import { BIO, DAYNIGHT, BATTERY } from '../config/systems.js';
// ゲーム全体の共有状態（HUD・システムが参照）
export const game = {
  status: 'title', // title | playing | dead | won
  phase: 'day', nightFactor: 0, phaseLeft: DAYNIGHT.day,
  hp: PLAYER.maxHp, maxHp: PLAYER.maxHp,
  stamina: STAMINA.max, maxStamina: STAMINA.max, exhausted: false,
  bio: BIO.max, maxBio: BIO.max,
  chase: 0, inSafe: false, lightOn: false,
  batteries: 0, batteryTotal: BATTERY.total,
  time: 0,
};
