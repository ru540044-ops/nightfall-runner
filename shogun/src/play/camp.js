// 敵の陣: 始めから地図にある。攻めはここから出る。落とすと物資、しばらくして別の所に新しい陣
import { CAMP, WAVE } from '../core/config.js';
import { rand } from '../core/rng.js';
import { CENTER, GRASS, RIVER, tileAt, setTile } from '../world/map.js';
import { spawnFoe } from './enemies.js';
const SPOTS = [[31, 6], [18, 4], [31, 18], [31, 30], [18, 31], [12, 5], [12, 31]];
export function createCamp(s) {
  const first = Math.floor(rand(s) * SPOTS.length);
  let spot = null;
  for (let i = 0; i < SPOTS.length && !spot; i++) {
    const [x, z] = SPOTS[(first + i) % SPOTS.length];
    let ok = !s.buildings.some((b) => Math.max(Math.abs(b.x - x), Math.abs(b.z - z)) <= 3);
    for (let dz = -2; dz <= 2 && ok; dz++) for (let dx = -2; dx <= 2; dx++) if (tileAt(s, x + dx, z + dz) === RIVER) ok = false;
    if (ok) spot = [x, z];
  }
  if (!spot) { s.campTimer = 20; return false; }
  const [x, z] = spot;
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (tileAt(s, x + dx, z + dz) !== GRASS) setTile(s, x + dx, z + dz, GRASS);
  s.camp = { x, z, hp: CAMP.hp, maxHp: CAMP.hp };
  // 守りの部隊は、城の側に並ぶ
  const d = Math.hypot(CENTER - x, CENTER - z), ux = (CENTER - x) / d, uz = (CENTER - z) / d;
  for (let i = 0; i < CAMP.guards; i++) {
    const side = i * 2.2 - (CAMP.guards - 1) * 1.1;
    const f = spawnFoe(s, i % 2 ? 'yumi' : 'ashigaru', x + ux * 2.2 - uz * side, z + uz * 2.2 + ux * side, CAMP.guardMen);
    Object.assign(f, { guard: true, hx: f.x, hz: f.z });
  }
  return true;
}
export function tickCamp(s, dt) {
  if (!s.camp) {
    if ((s.campTimer -= dt) <= 0 && createCamp(s)) s.events.push({ type: 'camp' });
    return;
  }
  if (s.camp.hp > 0) return;
  for (const [k, v] of Object.entries(CAMP.loot)) s.res[k] += v;
  s.events.push({ type: 'campfall', got: { ...CAMP.loot }, x: s.camp.x, z: s.camp.z });
  s.camp = null;
  s.campTimer = WAVE.campBack;
  s.wave.timer += 25;
}
