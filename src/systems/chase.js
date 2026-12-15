import { CHASE } from '../config/systems.js';
import { game } from '../core/state.js';
import { bus } from '../core/events.js';

// チェイス: ハウラーの叫びでレベル上昇 → ナイトハンター出現。UVゾーン/夜明けで解除
export function createChase() {
  let idle = 0;
  const end = () => { if (game.chase > 0) { game.chase = 0; bus.emit('chaseEnd'); } };
  bus.on('scream', () => {
    if (game.phase !== 'night' || game.inSafe) return;
    const first = game.chase === 0;
    game.chase = Math.min(CHASE.maxLevel, game.chase + 1); idle = 0;
    bus.emit(first ? 'chaseStart' : 'chaseUp', { level: game.chase });
  });
  bus.on('phase', () => end());
  return {
    update(dt) {
      if (game.chase <= 0) return;
      if (game.inSafe) { end(); return; }
      idle += dt;
      if (idle > CHASE.decayAfter) { idle = 0; game.chase--; if (game.chase <= 0) bus.emit('chaseEnd'); }
    },
  };
}
