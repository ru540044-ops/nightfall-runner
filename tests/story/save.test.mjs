import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, advanceTo, fakeStorage } from './helpers.mjs';
import { createSaveStore, migrate, newState, SAVE_KEY } from '../../src/story/save.js';

test('セーブ → ロードで章・フラグ・サイド・ログが復元される', () => {
  const storage = fakeStorage();
  const a = setup(storage); a.story.begin({ fresh: true }); advanceTo(a, 4, { faction: 'iron' });
  a.story.acceptSide('uv_a'); a.bus.emit('interact', { id: 'uv_a', kind: 'uv' });
  a.story.acceptSide('lost_child'); a.bus.emit('log:found', { id: 'dia_first' });
  const b = setup(storage); const r = b.story.begin();
  assert.equal(r.restored, true);
  assert.equal(b.st().chapter, 4); assert.equal(b.st().flags.faction, 'iron');
  assert.ok(b.st().side.done.uv_a); assert.ok(b.st().side.active.lost_child);
  assert.ok(b.st().logs.dia_first); assert.equal(b.st().counters.gens, 1);
  assert.equal(b.story.perks().meleeDmg, 1.5, '支援は再計算される');
});
test('保存直後の進捗（目標インデックス）も復元される', () => {
  const storage = fakeStorage();
  const a = setup(storage); a.story.begin({ fresh: true });
  a.bus.emit('pickup', { index: 0 }); a.bus.emit('pickup', { index: 1 }); a.bus.emit('pickup', { index: 2 });
  const b = setup(storage); b.story.begin();
  assert.match(b.story.snapshot().objective.text, /UVゾーン/);
  assert.ok(b.story.isUsed('bat0'));
});
test('NEW GAME は保存を消す', () => {
  const storage = fakeStorage(); const a = setup(storage); a.story.begin({ fresh: true }); advanceTo(a, 3);
  const b = setup(storage); b.story.begin({ fresh: true });
  assert.equal(b.st().chapter, 1);
});
test('壊れた JSON・未知バージョン・容量エラーでも落ちない', () => {
  const storage = fakeStorage(); storage.setItem(SAVE_KEY, '{broken');
  assert.equal(createSaveStore(storage).load(), null);
  storage.setItem(SAVE_KEY, JSON.stringify({ v: 999, chapter: 3 }));
  assert.equal(createSaveStore(storage).load(), null);
  const full = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem() {} };
  assert.equal(createSaveStore(full).save(newState()), false);
  const s = setup(storage); assert.doesNotThrow(() => s.story.begin()); assert.equal(s.st().chapter, 1);
});
test('migrate は欠けたフィールドを補完する', () => {
  const m = migrate({ v: 1, chapter: 2 });
  assert.deepEqual(m.flags, { faction: null, jin: null, kana: null, final: null });
  assert.deepEqual(m.side, { active: {}, done: {}, seen: {} });
  assert.equal(migrate(null), null);
});
test('エンディング到達後も保存され、再開しても進行しない', () => {
  const storage = fakeStorage(); const a = setup(storage); a.story.begin({ fresh: true }); advanceTo(a, 7, { gens: 1 });
  a.story.choose('final', 'activate');
  const b = setup(storage); b.story.begin(); assert.equal(b.st().ended, 'sky_dawn');
});
