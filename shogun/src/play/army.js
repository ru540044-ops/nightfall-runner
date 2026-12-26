// 味方の部隊と命令。cmd: hold（持ち場を守る）/ move（行って守る）/ charge（突撃。goal: 'camp' なら敵の陣へ）
import { UNIT, BUILD, OFFICER_BONUS, BASE_SQUADS } from '../core/config.js';
import { CENTER, RIVER, tileAt } from '../world/map.js';
import { pay } from '../world/build.js';
import { advance } from '../world/path.js';
export const squadCap = (s) => s.buildings.reduce((n, b) => n + (BUILD[b.type]?.squads || 0), BASE_SQUADS);
export function giveOfficer(u, name) {
  u.officer = name;
  u.maxHp *= OFFICER_BONUS; u.hp *= OFFICER_BONUS;
}
export function addUnit(s, kind, x, z) {
  const d = UNIT[kind];
  const u = { id: s.nextId++, kind, x, z, tx: x, tz: z, hp: d.men * d.hp, maxHp: d.men * d.hp, cmd: 'hold', officer: null };
  const free = s.retainers.find((r) => !s.units.some((v) => v.officer === r.name));
  if (free) giveOfficer(u, free.name);
  s.units.push(u);
  return u;
}
export function recruit(s, kind) {
  const d = UNIT[kind];
  if (!d || s.units.length >= squadCap(s) || !pay(s, d.cost)) return null;
  const b = s.buildings.filter((v) => v.type === 'barracks').at(-1);
  const n = s.units.length;
  return b ? addUnit(s, kind, b.x + (n % 3) * 0.7 - 0.7, b.z + 1.3) : addUnit(s, kind, CENTER - 2 + (n % 3) * 2, CENTER + 3);
}
export function order(s, id, { cmd, x, z, goal = null }) {
  const u = s.units.find((v) => v.id === id);
  if (!u) return false;
  Object.assign(u, { cmd, goal, tx: x ?? u.x, tz: z ?? u.z });
  return true;
}
export function nearestFoe(s, x, z, max = Infinity) {
  let best = null, bd = max;
  for (const f of s.foes) { const d = Math.hypot(f.x - x, f.z - z); if (d < bd) { bd = d; best = f; } }
  return best;
}
/** 突撃で向かう相手。陣を攻める時は、道の近くの敵だけ相手にする */
function prey(s, u, d) {
  if (u.goal === 'camp' && s.camp) return nearestFoe(s, u.x, u.z, 4);
  let best = null, bd = Infinity;
  for (const f of s.foes) { const l = Math.hypot(f.x - u.x, f.z - u.z) + (f.guard ? 12 : 0); if (l < bd) { bd = l; best = f; } }
  return best;
}
export function tickArmy(s, dt) {
  for (const u of s.units) {
    const d = UNIT[u.kind], wet = tileAt(s, Math.round(u.x), Math.round(u.z)) === RIVER ? 0.5 : 1, step = d.speed * wet * dt;
    u.siege = false;
    // 守っている時は持ち場の近くの敵だけ、突撃はどこまでも追う
    const foe = u.cmd === 'charge' ? prey(s, u, d) : u.cmd === 'hold' ? nearestFoe(s, u.tx, u.tz, d.range + 4.5) : null;
    u.target = foe && Math.hypot(foe.x - u.x, foe.z - u.z) <= d.range ? foe : nearestFoe(s, u.x, u.z, d.range);
    if (u.cmd === 'move') { if (advance(s, u, u.tx, u.tz, step)) u.cmd = 'hold'; continue; }
    if (u.target) continue;
    if (foe && (u.cmd === 'charge' || d.range < 3)) advance(s, u, foe.x, foe.z, step);
    else if (u.cmd === 'hold') { if (Math.hypot(u.tx - u.x, u.tz - u.z) > 1.3) advance(s, u, u.tx, u.tz, step); }
    else if (s.camp) {
      const reach = Math.max(1.9, d.range - 0.5);
      if (Math.hypot(s.camp.x - u.x, s.camp.z - u.z) <= reach) u.siege = true;
      else advance(s, u, s.camp.x, s.camp.z, step);
    } else Object.assign(u, { cmd: 'hold', tx: u.x, tz: u.z });
  }
}
/** 兵は本陣の近くで休むと回復する */
export function heal(s, dt) {
  for (const u of s.units) if (!u.target && Math.hypot(u.x - CENTER, u.z - CENTER) < 7) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.025 * dt);
}
