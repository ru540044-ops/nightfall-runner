import { STAMINA } from '../config/player.js';
import { game } from '../core/state.js';

// スタミナ: 消費後 regenDelay 秒は回復停止。0 で息切れ（recoverAt まで回復するとダッシュ可）
export function createStamina() {
  let delay = 0;
  const s = {
    spend(n) { game.stamina = Math.max(0, game.stamina - n); delay = STAMINA.regenDelay; if (game.stamina <= 0) game.exhausted = true; },
    drain(rate, dt) { s.spend(rate * dt); },
    get value() { return game.stamina; },
    get exhausted() { return game.exhausted; },
    update(dt) {
      if (delay > 0) delay -= dt;
      else if (game.stamina < STAMINA.max) game.stamina = Math.min(STAMINA.max, game.stamina + STAMINA.regen * game.perks.staminaRegen * dt);
      if (game.exhausted && game.stamina >= STAMINA.recoverAt) game.exhausted = false;
    },
  };
  return s;
}
