// 敵の出現と動き。荷駄隊は地図を横ぎるだけ（討てば物資）
import { FOE, NAMES, WAVE } from '../core/config.js';
import { rand } from '../core/rng.js';
import { SIZE, CENTER, RIVER, tileAt } from '../world/map.js';
import { flowField } from '../world/path.js';
import { buildingAt } from '../world/build.js';
import { walk } from './workers.js';

export function spawnFoe(s, kind, x, z, men) {
  const d = FOE[kind];
  const f = { id: s.nextId++, kind, x, z, hp: d.hp * men, maxHp: d.hp * men, speed: d.speed, general: kind === 'taisho' };
  if (f.general) f.name = NAMES[Math.floor(rand(s) * NAMES.length)];
  s.foes.push(f);
  return f;
}
function edge(s, side) {
  const a = 8 + Math.floor(rand(s) * (SIZE - 16));
  return [[a, 0], [SIZE - 1, a], [a, SIZE - 1], [0, a]][side];
}
export const isTotal = (n) => n % WAVE.totalEvery === 0;
export function spawnWave(s, n) {
  const total = isTotal(n), first = Math.floor(rand(s) * 4), sides = total ? 4 : 1;
  for (let k = 0; k < sides; k++) {
    const side = (first + k) % 4, count = total ? 2 + Math.floor(n / 6) : 1 + Math.floor(n / 4);
    for (let i = 0; i < count; i++) {
      const [x, z] = edge(s, side);
      spawnFoe(s, i % 3 === 2 || (total && i === 1) ? 'yumi' : 'ashigaru', x, z, Math.min(20, 5 + n));
    }
    if ((total && k === 0) || (!total && n >= 2)) { const [x, z] = edge(s, side); spawnFoe(s, 'taisho', x, z, 3 + Math.min(6, Math.floor(n / 2))); }
  }
}
export function spawnConvoy(s) {
  const z = rand(s) < 0.5 ? 3 : SIZE - 4;
  spawnFoe(s, 'nidatai', 0, z, 6).goal = [SIZE - 1, z];
}
export function tickFoes(s, dt) {
  const flow = flowField(s);
  for (let i = s.foes.length - 1; i >= 0; i--) {
    const f = s.foes[i], d = FOE[f.kind];
    f.wall = null; f.target = null;
    if (f.goal) { if (walk(f, f.goal[0], f.goal[1], f.speed * dt)) s.foes.splice(i, 1); continue; }
    let near = d.range;
    for (const u of s.units) { const l = Math.hypot(u.x - f.x, u.z - f.z); if (l <= near) { near = l; f.target = u; } }
    if (f.target) continue;
    const cx = Math.round(f.x), cz = Math.round(f.z), j = flow.next[cz * SIZE + cx];
    const nx = j < 0 ? CENTER : j % SIZE, nz = j < 0 ? CENTER : Math.floor(j / SIZE);
    const b = buildingAt(s, nx, nz);
    const slow = tileAt(s, cx, cz) === RIVER || buildingAt(s, cx, cz)?.type === 'moat' ? 0.35 : 1;
    if (b && b.type !== 'moat') f.wall = b;
    else walk(f, nx, nz, f.speed * slow * dt);
  }
}
