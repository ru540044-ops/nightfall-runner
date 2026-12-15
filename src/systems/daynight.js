import { DAYNIGHT } from '../config/systems.js';
import { game } from '../core/state.js';
import { bus } from '../core/events.js';

// 昼 90s / 夜 90s。nightFactor は切替後 fade 秒で 0↔1 に遷移
export function createDayNight() {
  const set = (phase) => { game.phase = phase; game.phaseLeft = DAYNIGHT[phase]; bus.emit('phase', { phase }); };
  bus.on('debug:togglePhase', () => set(game.phase === 'day' ? 'night' : 'day'));
  return {
    update(dt) {
      game.time += dt; game.phaseLeft -= dt;
      if (game.phaseLeft <= 0) set(game.phase === 'day' ? 'night' : 'day');
      const target = game.phase === 'night' ? 1 : 0, step = dt / DAYNIGHT.fade;
      game.nightFactor += Math.max(-step, Math.min(step, target - game.nightFactor));
    },
  };
}
