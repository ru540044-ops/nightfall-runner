// 敵の出現と動き。荷駄隊は地図を横ぎるだけ（討てば物資）。守りの部隊は陣の前にいる
import { FOE, NAMES, WAVE, CAMP } from '../core/config.js';
import { rand } from '../core/rng.js';
import { SIZE, CENTER, RIVER, tileAt } from '../world/map.js';
import { flowField, walk } from '../world/path.js';
import { buildingAt } from '../world/build.js';

export function spawnFoe(s, kind, x, z, men) {
  const d = FOE[kind];
  const f = { id: s.nextId++, kind, x, z, hp: d.hp * men, maxHp: d.hp * men, speed: d.speed, general: kind === 'taisho' };
  if (f.general) f.name = NAMES[Math.floor(rand(s) * NAMES.length)];
  s.foes.push(f);
  return f;
}
export const menIn = (f) => Math.ceil(Math.max(0, f.hp) / FOE[f.kind].hp);
/** 地図にいる敵の人数 */
export const foeMen = (s) => s.foes.reduce((n, f) => n + menIn(f), 0);
function edge(s, side) {
  const a = 9 + Math.floor(rand(s) * (SIZE - 18));
  return [[a, 0], [SIZE - 1, a], [a, SIZE - 1], [0, a]][side];
}
export const isTotal = (n) => n % WAVE.totalEvery === 0;
/** 小攻めは陣から、総攻撃は四方から */
export function spawnWave(s, n) {
  const total = isTotal(n), sides = total ? 4 : 1, first = Math.floor(rand(s) * 4);
  let room = Math.max(60, WAVE.maxMen - foeMen(s));
  const add = (kind, x, z, men) => { if (room <= 0) return; room -= men; spawnFoe(s, kind, x, z, men); };
  for (let k = 0; k < sides; k++) {
    const count = total ? 3 + Math.floor(n / 6) : 2 + Math.floor((n - 1) / 3);
    const [ex, ez] = total || !s.camp ? edge(s, (first + k) % 4) : [s.camp.x, s.camp.z];
    const men = Math.min(28, (total ? 15 : 13) + n);
    const along = Math.abs(ex - CENTER) > Math.abs(ez - CENTER);
    for (let i = 0; i < Math.min(5, count); i++) {
      const o = (i - (count - 1) / 2) * 2.1, x = ex + (along ? 0 : o), z = ez + (along ? o : 0);
      add(i % 3 === 2 || (total && i === 1) ? 'yumi' : 'ashigaru', x, z, men);
    }
    if ((total && k === 0) || (!total && n >= 2)) add('taisho', ex, ez, 3 + Math.min(6, Math.floor(n / 2)));
  }
}
export function spawnConvoy(s) {
  const z = s.camp ? (s.camp.z < CENTER ? SIZE - 5 : 4) : 4;
  spawnFoe(s, 'nidatai', 0, z, 6).goal = [SIZE - 1, z];
}
/** 近くにいる味方の部隊 */
function nearUnit(s, x, z, max) {
  let best = null, bd = max;
  for (const u of s.units) { const d = Math.hypot(u.x - x, u.z - z); if (d <= bd) { bd = d; best = u; } }
  return best;
}
export function tickFoes(s, dt) {
  const flow = flowField(s);
  for (let i = s.foes.length - 1; i >= 0; i--) {
    const f = s.foes[i], d = FOE[f.kind];
    f.wall = null; f.target = null;
    if (f.goal) { if (walk(f, f.goal[0], f.goal[1], f.speed * dt)) s.foes.splice(i, 1); continue; }
    f.target = nearUnit(s, f.x, f.z, d.range);
    if (f.target) continue;
    if (f.guard) {
      if (!s.camp) f.guard = false; // 陣を失ったら、城へ向かう
      const u = nearUnit(s, f.hx, f.hz, CAMP.sight);
      walk(f, u ? u.x : f.hx, u ? u.z : f.hz, f.speed * dt);
      continue;
    }
    const cx = Math.min(SIZE - 1, Math.max(0, Math.round(f.x))), cz = Math.min(SIZE - 1, Math.max(0, Math.round(f.z)));
    const j = flow.next[cz * SIZE + cx], nx = j < 0 ? CENTER : j % SIZE, nz = j < 0 ? CENTER : Math.floor(j / SIZE);
    const b = buildingAt(s, nx, nz);
    const slow = tileAt(s, cx, cz) === RIVER || buildingAt(s, cx, cz)?.type === 'moat' ? 0.4 : 1;
    if (b && b.type !== 'moat') { f.wall = b; continue; }
    // すぐ近くの味方には向かっていく
    const u = nearUnit(s, f.x, f.z, 2.8);
    if (u && !buildingAt(s, Math.round(u.x), Math.round(u.z))) walk(f, u.x, u.z, f.speed * slow * dt);
    else walk(f, nx, nz, f.speed * slow * dt);
  }
}
/** 同じ側の部隊が重ならないように、少しずつ離す */
export function separate(list, dt, min = 1.35) {
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    let dx = b.x - a.x, dz = b.z - a.z;
    const d = Math.hypot(dx, dz);
    if (d >= min || a.goal || b.goal) continue;
    if (d < 0.01) { dx = Math.sin(a.id * 2.4); dz = Math.cos(a.id * 2.4); }
    const k = (Math.min(1, dt * 2.5) * (min - d)) / 2 / Math.max(d, 1);
    a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k;
  }
  for (const o of list) { o.x = Math.min(SIZE - 1, Math.max(0, o.x)); o.z = Math.min(SIZE - 1, Math.max(0, o.z)); }
}
