// 攻めの予定: 小攻めをくり返し、何回かに 1 回は四方から総攻撃
import { WAVE } from '../core/config.js';
import { spawnWave, spawnConvoy, isTotal } from './enemies.js';
export function tickWaves(s, dt) {
  const w = s.wave;
  if ((w.convoy -= dt) <= 0) { w.convoy = WAVE.convoyEvery; spawnConvoy(s); s.events.push({ type: 'convoy' }); }
  // 総攻撃を退けた
  if (w.total && !s.foes.some((f) => !f.goal && !f.guard)) {
    w.total = false;
    s.events.push({ type: 'repelled' });
    if (s.level === 2 && !s.won) { s.won = true; s.events.push({ type: 'win' }); }
  }
  const before = w.timer;
  w.timer -= dt;
  if (before > WAVE.warn && w.timer <= WAVE.warn && isTotal(w.n + 1)) s.events.push({ type: 'warning' });
  if (w.timer > 0) return;
  w.n++; w.timer = WAVE.gap;
  spawnWave(s, w.n);
  if (isTotal(w.n)) w.total = true;
  s.events.push({ type: isTotal(w.n) ? 'total' : 'raid' });
}
