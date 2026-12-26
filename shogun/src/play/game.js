// ゲームの状態と時間の進み（DOM・three に依存しない）
import { START, WAVE, WORKER, BUILD } from '../core/config.js';
import { createMap, CENTER } from '../world/map.js';
import { addHonjin } from '../world/build.js';
import { tickWorkers } from './workers.js';
import { tickArmy, heal } from './army.js';
import { tickFoes } from './enemies.js';
import { tickCombat, sweep } from './combat.js';
import { tickWaves } from './waves.js';

export function newGame(seed = 1) {
  const s = { seed, time: 0, version: 0, nextId: 1, res: { ...START }, renown: 0, level: 0, buildings: [], units: [], foes: [], shots: [], events: [], captives: [], retainers: [],
    workers: Array.from({ length: WORKER.count }, () => ({ x: CENTER, z: CENTER, mode: 'idle' })),
    wave: { n: 0, timer: WAVE.first, convoy: WAVE.convoyEvery, total: false }, over: null, won: false };
  createMap(s);
  addHonjin(s);
  return s;
}
export function tick(s, dt) {
  // 敵将の処遇を決めるまで、時は止まる
  if (s.over || s.captives.length) return;
  s.time += dt;
  for (const b of s.buildings) if (BUILD[b.type]?.rice) s.res.rice += BUILD[b.type].rice * dt;
  tickWorkers(s, dt);
  tickWaves(s, dt);
  tickArmy(s, dt);
  tickFoes(s, dt);
  tickCombat(s, dt);
  sweep(s);
  heal(s, dt);
  for (let i = s.shots.length - 1; i >= 0; i--) if ((s.shots[i].t -= dt) <= 0) s.shots.splice(i, 1);
}
