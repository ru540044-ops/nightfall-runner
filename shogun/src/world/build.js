// 建物: 置ける場所・値段・大きくする・こわれる
import { BUILD, HONJIN } from '../core/config.js';
import { CENTER, inMap, tileAt, GRASS } from './map.js';
export const canPay = (s, cost) => Object.entries(cost).every(([k, v]) => s.res[k] >= v);
export function pay(s, cost) {
  if (!canPay(s, cost)) return false;
  for (const [k, v] of Object.entries(cost)) s.res[k] -= v;
  return true;
}
/** 本陣は 3×3、ほかは 1×1 */
export const covers = (b, x, z) => (b.type === 'honjin' ? Math.abs(x - b.x) <= 1 && Math.abs(z - b.z) <= 1 : b.x === x && b.z === z);
export const buildingAt = (s, x, z) => s.buildings.find((b) => covers(b, x, z)) || null;
export function addHonjin(s) {
  s.level = 0;
  s.buildings.push({ id: s.nextId++, type: 'honjin', x: CENTER, z: CENTER, hp: HONJIN[0].hp, maxHp: HONJIN[0].hp });
}
export const canPlace = (s, type, x, z) => !!BUILD[type] && inMap(x, z) && tileAt(s, x, z) === GRASS && !buildingAt(s, x, z)
  && !(s.camp && Math.max(Math.abs(s.camp.x - x), Math.abs(s.camp.z - z)) <= 2)
  && !s.foes.some((f) => Math.round(f.x) === x && Math.round(f.z) === z);
export function place(s, type, x, z) {
  if (!canPlace(s, type, x, z) || !pay(s, BUILD[type].cost)) return false;
  s.buildings.push({ id: s.nextId++, type, x, z, hp: BUILD[type].hp, maxHp: BUILD[type].hp, cool: 0 });
  s.version++;
  return true;
}
export function upgrade(s) {
  const next = HONJIN[s.level + 1];
  if (!next || !pay(s, next.cost)) return false;
  s.level++;
  const h = s.buildings.find((b) => b.type === 'honjin');
  h.hp = h.maxHp = next.hp;
  s.version++;
  s.events.push({ type: 'upgrade', name: next.name });
  return true;
}
export function damageBuilding(s, b, dmg) {
  b.hp -= dmg;
  if (b.hp > 0) return;
  s.buildings.splice(s.buildings.indexOf(b), 1);
  s.version++;
  if (b.type === 'honjin') { s.over = 'lost'; s.events.push({ type: 'lost' }); } else s.events.push({ type: 'broken', x: b.x, z: b.z });
}
