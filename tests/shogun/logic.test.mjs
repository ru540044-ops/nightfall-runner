import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, tick } from '../../shogun/src/play/game.js';
import { canPlace, place, upgrade, buildingAt } from '../../shogun/src/world/build.js';
import { tileAt, setTile, GRASS, FOREST, ROCK, RIVER, SIZE, CENTER } from '../../shogun/src/world/map.js';
import { flowField } from '../../shogun/src/world/path.js';
import { sendWorker } from '../../shogun/src/play/workers.js';
import { recruit, order } from '../../shogun/src/play/army.js';
import { spawnWave, spawnFoe } from '../../shogun/src/play/enemies.js';
import { decide } from '../../shogun/src/play/captives.js';
import { save, load } from '../../shogun/src/core/save.js';
import { WAVE } from '../../shogun/src/core/config.js';

const run = (s, sec) => { for (let i = 0; i < sec * 20; i++) tick(s, 0.05); };
/** 敵も味方もいない静かな盤 */
const quiet = () => { const s = newGame(7); s.wave.timer = s.wave.convoy = s.campTimer = 1e9; s.units.length = s.foes.length = 0; s.camp = null; return s; };
const rich = (s) => { s.res = { rice: 999, wood: 999, stone: 999, gold: 999 }; return s; };

test('最初は陣屋だけで、まわりは草', () => {
  const s = quiet();
  assert.equal(s.buildings.length, 1);
  for (let d = -5; d <= 5; d++) assert.equal(tileAt(s, CENTER + d, CENTER + 4), GRASS);
});
test('建物の上と川には置けない。足りないと減らない', () => {
  const s = rich(quiet());
  assert.equal(canPlace(s, 'wall', CENTER, CENTER), false);
  setTile(s, 3, 3, RIVER);
  assert.equal(place(s, 'wall', 3, 3), false);
  s.res.stone = 0;
  const wood = s.res.wood;
  assert.equal(place(s, 'wall', CENTER + 4, CENTER), false);
  assert.equal(s.res.wood, wood);
});
test('陣屋→館→天守と大きくできる', () => {
  const s = rich(quiet());
  assert.ok(upgrade(s)); assert.ok(upgrade(s));
  assert.equal(s.level, 2);
  assert.equal(upgrade(s), false);
});
test('村人が森から木を、岩山から石を運ぶ。尽きたら草になる', () => {
  const s = quiet();
  setTile(s, CENTER + 6, CENTER, FOREST, 1);
  setTile(s, CENTER - 6, CENTER, ROCK, 9);
  const { wood, stone } = s.res;
  assert.ok(sendWorker(s, CENTER + 6, CENTER));
  assert.ok(sendWorker(s, CENTER - 6, CENTER));
  run(s, 30);
  assert.ok(s.res.wood > wood);
  assert.ok(s.res.stone > stone);
  assert.equal(tileAt(s, CENTER + 6, CENTER), GRASS);
});
test('田は米を増やす', () => {
  const s = rich(quiet());
  assert.ok(place(s, 'farm', CENTER + 3, CENTER + 3));
  const rice = s.res.rice; run(s, 10);
  assert.ok(s.res.rice > rice);
});
test('壁で囲んでも道はあり、敵は壊して入る', () => {
  const s = rich(quiet());
  for (let d = -3; d <= 3; d++) for (const [x, z] of [[d, -3], [d, 3], [-3, d], [3, d]]) place(s, 'wall', CENTER + x, CENTER + z);
  const f = flowField(s);
  assert.ok(Number.isFinite(f.cost[0]));
  const n = s.buildings.length;
  spawnFoe(s, 'ashigaru', CENTER, 2, 40);
  run(s, 60);
  assert.ok(s.buildings.length < n);
});
test('突撃は遠くへ向かい、守れは持ち場を離れない', () => {
  const s = rich(quiet());
  place(s, 'barracks', CENTER + 3, CENTER);
  const a = recruit(s, 'ashigaru'), b = recruit(s, 'ashigaru');
  order(s, b.id, { cmd: 'hold' });
  const bx = b.x, bz = b.z;
  spawnFoe(s, 'nidatai', CENTER + 14, CENTER, 4);
  s.foes[0].speed = 0;
  order(s, a.id, { cmd: 'charge' });
  run(s, 3);
  assert.ok(a.x > CENTER + 6);
  assert.ok(Math.hypot(b.x - bx, b.z - bz) < 0.5);
});
test('部隊の数は兵舎で増える', () => {
  const s = rich(newGame(7));
  assert.equal(recruit(s, 'ashigaru'), null);
  place(s, 'barracks', CENTER + 3, CENTER);
  assert.ok(recruit(s, 'ashigaru'));
});
test('荷駄隊を討つと物資が手に入る', () => {
  const s = rich(quiet());
  place(s, 'barracks', CENTER + 3, CENTER);
  const u = recruit(s, 'ashigaru');
  s.res.gold = 0;
  spawnFoe(s, 'nidatai', CENTER + 7, CENTER, 2);
  order(s, u.id, { cmd: 'charge' });
  run(s, 20);
  assert.equal(s.foes.length, 0);
  assert.ok(s.res.gold > 0);
});
test(`${WAVE.totalEvery} 回ごとに四方から総攻撃、前ぶれがある`, () => {
  const s = newGame(7);
  s.wave.n = WAVE.totalEvery - 1; s.wave.timer = WAVE.warn + 1;
  s.events.length = 0; run(s, 2);
  assert.ok(s.events.some((e) => e.type === 'warning'));
  spawnWave(s, WAVE.totalEvery);
  const sides = new Set(s.foes.map((f) => (f.z < 2 ? 'n' : f.z > SIZE - 3 ? 's' : f.x < 2 ? 'w' : 'e')));
  assert.equal(sides.size, 4);
  assert.ok(s.foes.some((f) => f.general));
});
test('本陣が落ちたら負け', () => {
  const s = quiet();
  spawnFoe(s, 'ashigaru', CENTER, CENTER - 3, 90);
  run(s, 90);
  assert.equal(s.over, 'lost');
});
test('天守を建てて総攻撃をしのぐと勝ち', () => {
  const s = rich(quiet()); upgrade(s); upgrade(s);
  s.wave.n = WAVE.totalEvery; s.wave.total = true;
  run(s, 1);
  assert.equal(s.won, true);
});
test('敵将を討つと捕らえ、選ぶまで時は止まる', () => {
  const s = quiet();
  spawnFoe(s, 'taisho', CENTER + 8, CENTER, 1);
  s.foes[0].hp = 0; tick(s, 0.05);
  assert.equal(s.captives.length, 1);
  const t = s.time; tick(s, 0.05); assert.equal(s.time, t);
});
test('切腹は威信と金、登用は家臣が増えて部隊が強くなる', () => {
  const s = rich(quiet());
  place(s, 'barracks', CENTER + 3, CENTER);
  const u = recruit(s, 'ashigaru'), hp = u.maxHp;
  s.captives.push({ name: '甲' }, { name: '乙' });
  s.res.gold = 0;
  assert.ok(decide(s, 'seppuku'));
  assert.ok(s.renown > 0); assert.ok(s.res.gold > 0);
  assert.ok(decide(s, 'recruit'));
  assert.equal(s.retainers.length, 1);
  assert.equal(u.officer, '乙'); assert.ok(u.maxHp > hp);
});
test('米が足りないと登用できない', () => {
  const s = quiet(); s.res.rice = 0; s.captives.push({ name: '丙' });
  assert.equal(decide(s, 'recruit'), false);
  assert.equal(s.captives.length, 1);
});
test('保存して読み直すと同じ。壊れていれば無し', () => {
  const mem = new Map(), store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  const s = rich(quiet()); place(s, 'wall', CENTER + 4, CENTER); run(s, 2);
  save(s, store);
  const t = load(store);
  assert.deepEqual(t.res, s.res);
  assert.ok(buildingAt(t, CENTER + 4, CENTER));
  assert.deepEqual(Array.from(t.map.tiles), Array.from(s.map.tiles));
  mem.set('shogun-save-v1', '{oops');
  assert.equal(load(store), null);
});
