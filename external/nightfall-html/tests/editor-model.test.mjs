import test from 'node:test';
import assert from 'node:assert/strict';
import { createModel } from '../editor/model.js';
import { SAMPLE, LIMITS, validate } from '../addons/map-schema.js';

test('屋上は 1m グリッドに吸着し、同じ位置では置き換わる', () => {
  const m = createModel();
  m.place('roof', 3.4, -7.6, { top: 4, w: 6, d: 6 });
  assert.deepEqual(m.map.blocks[0], { kind: 'roof', x: 3, z: -8, w: 6, d: 6, top: 4 });
  m.place('roof', 3.2, -7.9, { top: 10, w: 4, d: 4 });
  assert.equal(m.map.blocks.length, 1);
  assert.equal(m.map.blocks[0].top, 10);
});

test('障害物は厚み h を持ち、屋上とは別物として共存する', () => {
  const m = createModel();
  m.place('roof', 0, 0, { top: 2 }); m.place('obstacle', 0, 0, { top: 3.2, w: 1.5, d: 1.5, h: 1.2 });
  assert.equal(m.map.blocks.length, 2);
  assert.equal(m.map.blocks[1].h, 1.2);
});

test('湧き・アイテム・UV の y は足元の屋上の高さを自動で拾う', () => {
  const m = createModel();
  assert.equal(m.surfaceAt(50, 50), -18);
  m.place('roof', 0, 0, { top: 4, w: 8, d: 8 });
  m.place('spawn', 1, 1, { type: 'walker' }); m.place('item', -1, 2, { type: 'bandage' }); m.place('uv', 0, 0, { r: 5 });
  assert.equal(m.map.spawns[0].y, 4); assert.equal(m.map.items[0].y, 4); assert.equal(m.map.uv[0].y, 4);
  m.place('item', 40, 40, { type: 'screw' });
  assert.equal(m.map.items[1].y, -18);
});

test('消すツールは手前（アイテム→湧き→UV→障害物→屋上）から消す', () => {
  const m = createModel();
  m.place('roof', 0, 0, { top: 2, w: 8, d: 8 }); m.place('obstacle', 0, 0, { top: 3, w: 2, d: 2 });
  m.place('item', 0, 0, { type: 'medkit' });
  assert.equal(m.erase(0, 0), 'items'); assert.equal(m.erase(0, 0), 'obstacle'); assert.equal(m.erase(0, 0), 'roof');
  assert.equal(m.erase(0, 0), null);
});

test('件数の上限を超えるとエラーを返し、置き換えは上限でも通る', () => {
  const m = createModel();
  for (let i = 0; i < LIMITS.uv; i++) assert.equal(m.place('uv', i * 3, 0, { r: 2 }).ok, true);
  assert.equal(m.place('uv', 500, 0, { r: 2 }).ok, false);
  assert.equal(m.place('uv', 0, 0, { r: 9 }).ok, true);
  assert.equal(m.map.uv.length, LIMITS.uv);
});

test('undo / redo は 1 操作ずつ戻り、新しい操作で redo が消える', () => {
  const m = createModel();
  m.place('roof', 0, 0, {}); m.place('roof', 10, 0, {});
  assert.equal(m.counts().blocks, 2);
  assert.equal(m.undo(), true); assert.equal(m.counts().blocks, 1);
  assert.equal(m.redo(), true); assert.equal(m.counts().blocks, 2);
  m.undo(); m.place('roof', 20, 0, {});
  assert.equal(m.canRedo(), false);
  assert.equal(m.erase(999, 999), null); // 何も消えない操作は履歴を増やさない
});

test('書き出し→読み込みで同じマップに戻り、ゲーム側の検証も通る', () => {
  const a = createModel(); assert.equal(a.load(SAMPLE).ok, true);
  const json = a.toJSON(); const b = createModel(); assert.equal(b.load(json).ok, true);
  assert.deepEqual(b.map, a.map);
  assert.equal(validate(json).ok, true); assert.deepEqual(validate(json).warnings, []);
});

test('壊れた JSON は現在のマップを変えず、不正な要素は捨てる', () => {
  const m = createModel(); m.place('roof', 0, 0, {});
  const r = m.load('{oops'); assert.equal(r.ok, false); assert.equal(m.counts().blocks, 1);
  const r2 = m.load({ version: 1, blocks: [{ kind: 'x' }, { kind: 'roof', x: 1, z: 1 }], spawns: [{ type: 'dragon' }] });
  assert.equal(r2.ok, true); assert.equal(m.counts().blocks, 1); assert.equal(m.counts().spawns, 0); assert.ok(r2.warnings.length >= 2);
});

test('全消去は名前を残して undo で戻せる', () => {
  const m = createModel(); m.setName('テスト'); m.place('roof', 0, 0, {});
  m.clearAll(); assert.equal(m.counts().blocks, 0); assert.equal(m.map.name, 'テスト');
  m.undo(); assert.equal(m.counts().blocks, 1);
});
