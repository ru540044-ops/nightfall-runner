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
  perks: { staminaRegen: 1, bioDrain: 1, meleeDmg: 1, maxHpBonus: 0 }, // ストーリーの支援（choices.js が計算）
  mods: { nightHunters: 0 },        // 章ごとの出現修飾
  prompt: null,                       // 近くの操作物 { id, kind, label }
  batteries: 0, batteryTotal: BATTERY.total,
  time: 0,
};
