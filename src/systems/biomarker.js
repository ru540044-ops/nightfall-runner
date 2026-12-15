import { BIO } from '../config/systems.js';
import { game } from '../core/state.js';
import { bus } from '../core/events.js';
import { damage } from '../player/health.js';

// バイオマーカー: 夜の暗闇で減少、昼/UVゾーンで回復。0 で HP が減り続ける。低下すると鼓動
export function createBiomarker() {
  let beat = 0, warned = false;
  return {
    update(dt) {
      const dark = game.phase === 'night' && game.nightFactor > 0.5 && !game.inSafe;
      if (game.inSafe) game.bio += BIO.recoverSafe * dt;
      else if (dark) game.bio -= BIO.drain * game.perks.bioDrain * dt;
      else if (game.phase === 'day') game.bio += BIO.recoverDay * dt;
      game.bio = Math.max(0, Math.min(BIO.max, game.bio));
      if (game.bio <= 0 && !game.inSafe) damage(BIO.damagePerSec * dt, 'infection');
      if (game.bio < BIO.heartbeatBelow) {
        const k = game.bio / BIO.heartbeatBelow; beat -= dt;
        if (beat <= 0) { beat = 0.45 + k * 0.7; bus.emit('heartbeat', { k: 1 - k }); }
        if (!warned && game.bio < 20) { warned = true; bus.emit('radio:key', { key: 'lowBio' }); }
      } else if (game.bio > 50) warned = false;
    },
  };
}
