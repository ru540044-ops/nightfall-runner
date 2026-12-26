// タイトルの後ろで見せる、完成した城と総攻撃。負けも勝ちもしない
import { SIZE, CENTER, GRASS } from '../world/map.js';
import { newGame, tick } from './game.js';
const R = 5, HARD = 1e7;
export function createDemo(seed = 7) {
  const s = newGame(seed), at = (dx, dz) => s.buildings.some((b) => b.x === CENTER + dx && b.z === CENTER + dz);
  const put = (type, dx, dz) => {
    if (at(dx, dz)) return;
    s.map.tiles[(CENTER + dz) * SIZE + CENTER + dx] = GRASS;
    s.buildings.push({ id: s.nextId++, type, x: CENTER + dx, z: CENTER + dz, hp: HARD, maxHp: HARD, cool: 0 });
  };
  s.level = 2;
  for (let d = -R; d <= R; d++) for (const [x, z] of [[d, -R], [d, R], [-R, d], [R, d]]) put(Math.abs(x) === R && Math.abs(z) === R ? 'tower' : (x === 0 && z === R) || (z === 0 && x === R) ? 'gate' : 'wall', x, z);
  for (let d = -7; d <= 7; d++) if (d) { put('moat', d, 7); put('moat', 7, d); }
  put('barracks', -3, 3); put('barracks', 3, 3); put('farm', -7, -2); put('farm', -7, -1);
  const [spear, bow] = s.units;
  s.units = [[spear, -2, 9], [spear, 2, 9], [spear, 9, 0], [bow, 0, 3], [bow, 3, 1]].map(([u, x, z]) => ({ ...u, id: s.nextId++, x: CENTER + x, z: CENTER + z, tx: CENTER + x, tz: CENTER + z, cmd: 'hold', hp: HARD, maxHp: HARD }));
  s.version++; s.map.version++;
  // 本陣も落ちないようにする
  for (const b of s.buildings) { b.maxHp = HARD; b.hp = HARD; }
  s.wave.n = 2; s.wave.timer = 0.5;
  return s;
}
export function tickDemo(s, dt) {
  tick(s, dt);
  s.events.length = s.captives.length = 0;
  if (!s.wave.total && s.wave.timer > 4) { s.wave.n = 2; s.wave.timer = 4; }
}
