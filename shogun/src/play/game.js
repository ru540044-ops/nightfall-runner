// ゲームの状態と時間の進み（DOM・three に依存しない）
import { START, START_UNITS, WAVE, WORKER, BUILD } from '../core/config.js';
import { createMap, CENTER } from '../world/map.js';
import { addHonjin } from '../world/build.js';
import { tickWorkers } from './workers.js';
import { tickArmy, heal, addUnit } from './army.js';
import { tickFoes, separate } from './enemies.js';
import { createCamp, tickCamp } from './camp.js';
import { tickCombat, sweep } from './combat.js';
import { tickWaves } from './waves.js';

export function newGame(seed = 1) {
  const s = { seed, time: 0, version: 0, nextId: 1, res: { ...START }, renown: 0, level: 0, buildings: [], units: [], foes: [], shots: [], events: [], captives: [], retainers: [],
    workers: Array.from({ length: WORKER.count }, () => ({ x: CENTER, z: CENTER, mode: 'idle' })),
    wave: { n: 0, timer: WAVE.first, convoy: WAVE.convoy, total: false }, camp: null, campTimer: 0, over: null, won: false };
  createMap(s);
  addHonjin(s);
  START_UNITS.forEach((kind, i) => addUnit(s, kind, CENTER - 1.5 + i * 3, CENTER + 3.2));
  createCamp(s);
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
  separate(s.units, dt); separate(s.foes, dt);
  tickCombat(s, dt);
  sweep(s);
  tickCamp(s, dt);
  heal(s, dt);
  for (let i = s.shots.length - 1; i >= 0; i--) if ((s.shots[i].t -= dt) <= 0) s.shots.splice(i, 1);
}
