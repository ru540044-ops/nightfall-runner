import test from 'node:test';
import assert from 'node:assert/strict';
import { Biter } from '../../src/enemies/biter.js';
import { NightHunter } from '../../src/enemies/night-hunter.js';
import { Collision } from '../../src/world/collision.js';

const scene = { add() {} };
function world(walls = []) {
  const col = new Collision(); col.add(-50, -1, -50, 50, 0, 50); for (const w of walls) col.add(...w);
  return col;
}
function ctxOf(col, player) {
  return { player, eye: [player.x, player.y + 1.6, player.z], collision: col, safezones: { contains: () => false }, night: false, inSafe: false, chaseActive: true, chaseLevel: 0, mods: {}, despawnDelay: 4, hitPlayer() {} };
}
const run = (e, ctx, sec) => { for (let t = 0; t < sec; t += 1 / 60) e.update(1 / 60, ctx); };

test('壁で塞がれても回り込んでプレイヤーに近づく', () => {
  const col = world([[-4, 0, 5, 4, 3, 6]]); // 幅 8m の壁
  const player = { x: 0, y: 0, z: 14 }, ctx = ctxOf(col, player), e = new Biter(scene);
  e.spawn(0, 0, 0); e.state = 'chase';
  run(e, ctx, 20);
  assert.ok(Math.hypot(player.x - e.x, player.z - e.z) < 3, `距離 ${Math.hypot(player.x - e.x, player.z - e.z).toFixed(1)}`);
});
test('登れない高さのプレイヤーの真下で粘り続けたら諦めて索敵をやめる', () => {
  const col = world([[-5, 0, 5, 5, 8, 15]]); // 高さ 8m の建物
  const player = { x: 0, y: 8, z: 10 }, ctx = ctxOf(col, player), e = new Biter(scene);
  e.spawn(0, 0, 2); e.state = 'chase';
  run(e, ctx, 10);
  assert.equal(e.state, 'idle'); assert.ok(e.calm > 0, '諦めた直後は calm');
  const calmBefore = e.calm; run(e, ctx, 2); assert.equal(e.state, 'idle', 'calm の間は再追跡しない'); assert.ok(e.calm < calmBefore);
});
test('増援(hunt)は諦めず、ハンターは壁を登って追いつく', () => {
  const col = world([[-5, 0, 5, 5, 8, 15]]);
  const player = { x: 0, y: 8, z: 10 }, ctx = ctxOf(col, player);
  const b = new Biter(scene); b.spawn(0, 0, 2); b.state = 'chase'; b.hunt = true; run(b, ctx, 10); assert.equal(b.state, 'chase');
  const h = new NightHunter(scene); h.spawn(0, 0, 2); run(h, ctx, 8); assert.ok(h.y > 7, `y=${h.y.toFixed(1)}`);
});
