import { game } from '../core/state.js';
import { bus } from '../core/events.js';

export function damage(n, src = 'enemy') {
  if (game.status !== 'playing' || n <= 0) return;
  game.hp = Math.max(0, game.hp - n);
  bus.emit('player:hurt', { amount: n, src });
  if (game.hp <= 0) { game.status = 'dead'; bus.emit('dead', { reason: src }); }
}
export function heal(n) { game.hp = Math.min(game.maxHp, game.hp + n); }
