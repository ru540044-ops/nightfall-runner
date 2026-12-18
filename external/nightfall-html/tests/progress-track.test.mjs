import test from 'node:test';
import assert from 'node:assert/strict';
import { createTracker } from '../addons/progress-track.js';

function world() {
  const w = { agents: [], deep: false, roots: [], dayv: 1, hp: 100 };
  w.G = { gear: { data: () => ({ scrap: w.scrap | 0, weapons: new Array(w.weapons | 0) }) }, level: { lv: 1 }, player: { p: { x: 0, z: 0 } }, get hp() { return w.hp; } };
  w.X = { agents: () => w.agents, deepOn: () => w.deep, deepApi: () => ({ roots: w.roots }) };
  w.s = createTracker({ G: w.G, X: w.X, day: () => w.dayv }); return w;
}
test('最初は基準を作るだけ（増分なし）、あとは増えた分だけ', () => {
  const w = world(); w.scrap = 10; const d0 = w.s(0.1); assert.equal(d0.screws, undefined);
  w.scrap = 60; w.weapons = 2; w.G.level.lv = 3; const d = w.s(0.1);
  assert.equal(d.screws, 50); assert.equal(d.weapons, 2); assert.equal(d.levelUps, 2);
});
test('撃破: 倒れた敵を 1 回だけ数える・大型は別に数える', () => {
  const w = world(); w.s(0.1); const a = { dead: false, type: 'walker' }, b = { dead: false, type: 'giant' }; w.agents = [a, b];
  assert.equal(w.s(0.1).kills, undefined); a.dead = true; b.dead = true;
  const d = w.s(0.1); assert.equal(d.kills, 2); assert.equal(d.bigKills, 1); assert.equal(w.s(0.1).kills, undefined);
});
test('消えただけ（gone で HP が残っている）の敵は撃破にしない', () => {
  const w = world(); w.s(0.1); w.agents = [{ dead: true, gone: true, hp: 5, type: 'walker' }]; assert.equal(w.s(0.1).kills, undefined);
});
test('地下: 入った瞬間 1 回、居る間の秒数、根が点いた分', () => {
  const w = world(); w.s(0.1); w.deep = true; w.roots = [{ on: false }, { on: false }];
  const d = w.s(0.5); assert.equal(d.deepEnters, 1); assert.equal(d.deepSeconds, 0.5);
  w.roots[0].on = true; w.roots[1].on = true; const e = w.s(0.5); assert.equal(e.rootsLit, 2); assert.equal(e.deepEnters, undefined);
});
test('距離: 歩いた分は数え、瞬間移動（ワープ）は数えない', () => {
  const w = world(); w.s(0.1); w.G.player.p.x = 3; assert.equal(w.s(0.5).distance, 3); w.G.player.p.x = 500; assert.equal(w.s(0.5).distance, undefined);
});
test('夜を生き延びる: 夜になって朝が来たときに 1 回。死んでいたら数えない', () => {
  const w = world(); w.s(0.1); w.dayv = 0.1; w.s(0.1); w.dayv = 1; assert.equal(w.s(0.1).nights, 1); w.s(0.1); w.dayv = 0.1; w.s(0.1); w.dayv = 1; w.hp = 0; assert.equal(w.s(0.1).nights, undefined);
});
test('ダメージ: HP が減ったら 1 回', () => { const w = world(); w.s(0.1); w.hp = 80; assert.equal(w.s(0.1).hits, 1); w.hp = 80.2; assert.equal(w.s(0.1).hits, undefined); });
