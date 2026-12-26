// 味方の部隊と命令。cmd: hold（持ち場を守る）/ move（行って守る）/ charge（突撃）
import { UNIT, BUILD, OFFICER_BONUS } from '../core/config.js';
import { CENTER } from '../world/map.js';
import { pay } from '../world/build.js';
import { walk } from './workers.js';
export const squadCap = (s) => s.buildings.reduce((n, b) => n + (BUILD[b.type]?.squads || 0), 0);
export function giveOfficer(u, name) {
  u.officer = name;
  u.maxHp *= OFFICER_BONUS; u.hp *= OFFICER_BONUS;
}
export function recruit(s, kind) {
  const d = UNIT[kind];
  if (!d || s.units.length >= squadCap(s) || !pay(s, d.cost)) return null;
  const b = s.buildings.filter((v) => v.type === 'barracks').at(-1);
  const u = { id: s.nextId++, kind, x: b.x + (s.units.length % 3) * 0.6 - 0.6, z: b.z + 1, hp: d.men * d.hp, maxHp: d.men * d.hp, cmd: 'hold', officer: null };
  u.tx = u.x; u.tz = u.z;
  const free = s.retainers.find((r) => !s.units.some((v) => v.officer === r.name));
  if (free) giveOfficer(u, free.name);
  s.units.push(u);
  return u;
}
export function order(s, id, { cmd, x, z }) {
  const u = s.units.find((v) => v.id === id);
  if (!u) return false;
  u.cmd = cmd;
  u.tx = x ?? u.x; u.tz = z ?? u.z;
  return true;
}
export function nearestFoe(s, x, z, max = Infinity) {
  let best = null, bd = max;
  for (const f of s.foes) { const d = Math.hypot(f.x - x, f.z - z); if (d < bd) { bd = d; best = f; } }
  return best;
}
export function tickArmy(s, dt) {
  for (const u of s.units) {
    const d = UNIT[u.kind], step = d.speed * dt;
    // 守っている時は持ち場の近くの敵だけ、突撃はどこまでも追う
    const foe = u.cmd === 'charge' ? nearestFoe(s, u.x, u.z) : u.cmd === 'hold' ? nearestFoe(s, u.tx, u.tz, d.range + 2.5) : null;
    u.target = foe && Math.hypot(foe.x - u.x, foe.z - u.z) <= d.range ? foe : nearestFoe(s, u.x, u.z, d.range);
    if (u.cmd === 'move') { if (walk(u, u.tx, u.tz, step)) u.cmd = 'hold'; continue; }
    if (u.target) continue;
    if (foe) walk(u, foe.x, foe.z, step);
    else if (u.cmd === 'hold') walk(u, u.tx, u.tz, step);
    else u.cmd = 'hold', u.tx = u.x, u.tz = u.z;
  }
}
/** 兵は本陣の近くで休むと回復する */
export function heal(s, dt) {
  for (const u of s.units) if (!u.target && Math.hypot(u.x - CENTER, u.z - CENTER) < 6) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.03 * dt);
}
