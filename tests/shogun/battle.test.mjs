import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, tick } from '../../shogun/src/play/game.js';
import { place, upgrade } from '../../shogun/src/world/build.js';
import { CENTER, SIZE, GRASS, RIVER, tileAt } from '../../shogun/src/world/map.js';
import { order, recruit } from '../../shogun/src/play/army.js';
import { spawnFoe, foeMen } from '../../shogun/src/play/enemies.js';
import { FOE, WAVE } from '../../shogun/src/core/config.js';
import { fieldTo } from '../../shogun/src/world/path.js';
import { heightAt } from '../../shogun/src/world/ground.js';
import { save, load } from '../../shogun/src/core/save.js';

const run = (s, sec, each) => { for (let i = 0; i < sec * 20; i++) { tick(s, 0.05); each?.(s); } };

test('始めた瞬間から、敵の陣と大勢の敵がいる。味方の部隊もいる', () => {
  for (let seed = 1; seed < 40; seed++) {
    const s = newGame(seed);
    assert.ok(s.camp, `seed ${seed}`);
    const d = Math.hypot(s.camp.x - CENTER, s.camp.z - CENTER);
    assert.ok(d >= 10 && d < 18, `陣までの距離 ${d}`);
    for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) assert.notEqual(tileAt(s, s.camp.x + x, s.camp.z + z), RIVER);
    assert.ok(foeMen(s) >= 24, `敵 ${foeMen(s)} 人`);
    assert.equal(s.units.length, 2);
  }
});
test('25 秒までに最初の攻めが来て、70 秒までに城の近くで戦いになる', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const s = newGame(seed); let raid = 0, near = 0;
    run(s, 70, () => {
      if (!raid && s.foes.some((f) => !f.guard && !f.goal)) raid = s.time;
      if (!near && s.foes.some((f) => !f.goal && Math.hypot(f.x - CENTER, f.z - CENTER) < 9)) near = s.time;
    });
    assert.ok(raid > 0 && raid <= 25, `seed ${seed}: 攻め ${raid}`);
    assert.ok(near > 0, `seed ${seed}: 城の近くに来ない`);
  }
});
test('総攻撃は 200 人をこえる', () => {
  const s = newGame(3); s.wave.n = WAVE.totalEvery - 1; s.wave.timer = 0.01; tick(s, 0.05);
  assert.ok(foeMen(s) >= 200, `${foeMen(s)} 人`);
});
test('敵の陣を攻め落とすと物資が入り、しばらくすると別の陣ができる', () => {
  const s = newGame(4); s.wave.timer = s.wave.convoy = 1e9;
  s.foes.length = 0;
  s.res.gold = 0; s.camp.hp = 30;
  order(s, s.units[0].id, { cmd: 'charge', goal: 'camp' });
  run(s, 40);
  assert.equal(s.camp, null);
  assert.ok(s.res.gold > 0);
  run(s, WAVE.campBack + 1);
  assert.ok(s.camp);
});
test('陣を守る敵は、近づくまで動かない', () => {
  const s = newGame(5); s.wave.timer = s.wave.convoy = 1e9;
  const g = s.foes.filter((f) => f.guard).map((f) => [f, f.x, f.z]);
  run(s, 20);
  for (const [f, x, z] of g) assert.ok(Math.hypot(f.x - x, f.z - z) < 1);
});
test('味方は石垣を通り抜けず、門を通る', () => {
  const s = newGame(6); s.wave.timer = s.wave.convoy = 1e9; s.foes.length = 0; s.camp = null; s.campTimer = 1e9;
  s.res = { rice: 9999, wood: 9999, stone: 9999, gold: 9999 };
  for (let d = -4; d <= 4; d++) for (const [x, z] of [[d, -4], [d, 4], [-4, d], [4, d]]) place(s, x === -4 && z === 0 ? 'gate' : 'wall', CENTER + x, CENTER + z);
  const u = s.units[0]; u.x = CENTER + 2; u.z = CENTER + 2;
  order(s, u.id, { cmd: 'move', x: CENTER + 7, z: CENTER + 1 });
  let gate = false;
  run(s, 25, () => {
    const b = s.buildings.find((v) => v.x === Math.round(u.x) && v.z === Math.round(u.z));
    assert.notEqual(b?.type, 'wall', '石垣の中にいる');
    if (b?.type === 'gate') gate = true;
  });
  assert.ok(gate); assert.ok(Math.hypot(u.x - CENTER - 7, u.z - CENTER - 1) < 1);
});
test('出口がまったく無くても、味方は動ける', () => {
  const s = newGame(6);
  assert.ok(Number.isFinite(fieldTo(s, CENTER + 8, CENTER).cost[CENTER * SIZE + CENTER]));
});
test('同じ側の部隊は重ならない', () => {
  const s = newGame(8); s.foes.length = 0; s.camp = null; s.wave.timer = s.wave.convoy = s.campTimer = 1e9;
  const [a, b] = s.units; a.x = b.x = a.tx = b.tx = CENTER + 4; a.z = b.z = a.tz = b.tz = CENTER + 4;
  run(s, 5);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.9);
});
test('地面: 川と堀は低く、城のまわりは平ら、外は山', () => {
  const s = newGame(9);
  s.res.gold = 99; place(s, 'moat', CENTER + 5, CENTER + 5);
  assert.ok(heightAt(s, CENTER + 5, CENTER + 5) < -0.25);
  for (let z = 8; z < 28; z++) { let low = 0; for (let x = 0; x < 9; x += 0.25) low = Math.min(low, heightAt(s, x, z)); assert.ok(low < -0.15, `川の底 z=${z} ${low}`); }
  assert.ok(Math.abs(heightAt(s, CENTER + 2, CENTER + 3)) < 0.05);
  assert.ok(heightAt(s, SIZE + 40, CENTER) > 3);
});
test('前の版の保存も読める（陣や部隊の項目が無くてもこわれない）', () => {
  const mem = new Map(), store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  save(newGame(2), store);
  const d = JSON.parse(mem.get('shogun-save-v1'));
  delete d.camp; delete d.campTimer; d.foes = [{ id: 5, kind: 'ashigaru', x: 3, z: 3, hp: 50, maxHp: 50, speed: 1.1 }];
  mem.set('shogun-save-v1', JSON.stringify(d));
  const s = load(store);
  assert.ok(s); run(s, 30);
  assert.ok(s.camp && Number.isFinite(s.res.rice));
});
test('長く遊んでも、数が壊れない（敵の数に上限）', () => {
  const s = newGame(11); s.res = { rice: 1e4, wood: 1e4, stone: 1e4, gold: 1e4 }; upgrade(s); upgrade(s);
  place(s, 'barracks', CENTER + 3, CENTER); recruit(s, 'yumi');
  s.buildings[0].hp = s.buildings[0].maxHp = 1e9;
  run(s, 600, () => { if (s.captives.length) s.captives.length = 0; });
  assert.ok(foeMen(s) <= WAVE.maxMen + 60);
  for (const o of [...s.units, ...s.foes]) assert.ok(Number.isFinite(o.x + o.z + o.hp), JSON.stringify(o));
  assert.ok(FOE.taisho);
  assert.equal(tileAt(s, CENTER, CENTER + 3), GRASS);
});
