// ゲーム内コマンドセンターと管理者の服装（純ロジック）。管理サイトの見本とゲーム側の表が一致すること
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIER_ORDER, GROUPS, rankOf, FEATURES, featuresFor, spawnFeatures, nextUnlock, byGroup, pushHist, unlocked } from '../addons/cmd-core.js';
import { OUTFIT_TIERS, STEP, PART_LABEL, partsOf, partsFor, LITE_PARTS } from '../addons/outfit-core.js';
import * as PREVIEW from '../../../backend/admin/public/js/outfit-preview.js';
import { TIERS as SERVER_TIERS } from '../../../backend/shared/tiers.js';
import { validate } from '../addons/admin-bridge-core.js';
import { messagesOf } from '../addons/cmd-build.js';
import { TUNE_RESET } from '../addons/cmd-feat-world.js';
import { ARMS_FEATURES } from '../addons/cmd-feat-arms.js';
import { readFileSync } from 'node:fs';
import { SPEC, DEFAULTS } from '../addons/tuning.js';

test('階級の並びはサーバーと同じ。階級なしは 0', () => {
  assert.deepEqual(TIER_ORDER, [...SERVER_TIERS]); assert.deepEqual(OUTFIT_TIERS, [...SERVER_TIERS]);
  assert.equal(rankOf(null), 0); assert.equal(rankOf('x'), 0); assert.equal(rankOf('petit'), 1); assert.equal(rankOf('creator'), 9);
});
test('機能は階級が上がるほど増え、減らない。階級なしは何も使えない', () => {
  assert.equal(featuresFor(null).length, 0); let prev = 0;
  for (const t of TIER_ORDER) { const n = featuresFor(t).length; assert.ok(n >= prev, t); prev = n; }
  assert.equal(featuresFor('creator').length, FEATURES.length);
  assert.ok(featuresFor('creator').some((f) => f.special === 'dev')); assert.ok(!featuresFor('over').some((f) => f.special === 'dev'), '開発ツールは Creator だけ');
  assert.ok(!featuresFor('head').some((f) => f.id === 'screws'), 'ネジは admin から'); assert.ok(featuresFor('admin').some((f) => f.id === 'screws'));
  assert.ok(!featuresFor('super').some((f) => f.id === 'god-on'), '無敵は grand から'); assert.ok(featuresFor('grand').some((f) => f.id === 'god-on'));
});
test('すべての機能の命令は、ゲームの窓口の検証を通る（命令の並び・位置から作る命令も）', () => {
  const ctx = { x: 10, y: 3, z: -20, yaw: 1.2 };
  for (const f of [...FEATURES, ...spawnFeatures(['walker', 'runner'])]) {
    if (f.special) continue;
    const list = messagesOf(f, ctx); assert.ok(list.length >= 1, f.id);
    for (const msg of list) assert.equal(validate({ nr: 'admin', ...msg }, SPEC).ok, true, `${f.id}: ${JSON.stringify(msg)}`);
  }
});
test('追加の 123 個: 数・重複なし・グループ・階級（1〜9）', () => {
  const added = FEATURES.slice(18); assert.equal(added.length, 123); assert.equal(FEATURES.length, 141);
  assert.equal(new Set(FEATURES.map((f) => f.id)).size, FEATURES.length, 'id は重ならない'); assert.equal(new Set(FEATURES.map((f) => f.label)).size, FEATURES.length, '表示名も重ならない');
  const by = {}; for (const f of added) by[f.group] = (by[f.group] || 0) + 1;
  assert.deepEqual(by, { 時刻: 13, 体力: 18, 持ち物: 8, 武器: 24, 敵: 12, '移動': 30, 調整: 14, 見た目: 4 });
  for (const f of FEATURES) { assert.ok(f.min >= 1 && f.min <= 9, f.id); assert.ok(GROUPS.includes(f.group), f.id); }
  for (const t of TIER_ORDER) assert.ok(featuresFor(t).length > 0, t);
  assert.ok(featuresFor('petit').length >= 10 && featuresFor('creator').length === 141);
});
test('管理者武器 16 種は階級 5 以上。ゲームに実在する武器だけ', () => {
  const known = new Set([...JSON.parse(readFileSync(new URL('../addons/weapons-extra.json', import.meta.url))).map((w) => w.key), ...JSON.parse(readFileSync(new URL('../addons/admin-boss-weapon.json', import.meta.url))).map((w) => w.key)]);
  const adminTypes = ['wallet', 'ropes', 'lens', 'watch', 'healrod', 'decoy', 'whistle', 'amulet', 'boots', 'gravorb', 'adminblade', 'rod', 'gatling', 'nuke', 'jet', 'tank'];
  for (const t of adminTypes) { const f = ARMS_FEATURES.find((x) => x.id === `w-${t}`); assert.ok(f, t); assert.ok(f.min >= 5, `${t} は階級 5 以上`); assert.ok(known.has(t), `${t} はゲームにある`); }
  for (const f of ARMS_FEATURES) if (f.msg.what === 'weapon') assert.ok(known.has(f.msg.value), f.id);
  assert.ok(!featuresFor('head').some((f) => f.id === 'w-nuke') && featuresFor('creator').some((f) => f.id === 'w-nuke'), '核ミサイルは Creator だけ');
});
test('「調整を元に戻す」の値は、ゲームの既定値と同じ。位置から動く命令は向きどおり', () => {
  for (const [k, v] of Object.entries(TUNE_RESET)) assert.equal(DEFAULTS[k], v, k);
  const reset = FEATURES.find((f) => f.id === 'tune-reset'); assert.equal(messagesOf(reset).length, Object.keys(TUNE_RESET).length);
  const c = { x: 0, y: 5, z: 0, yaw: 0 }, fwd = messagesOf(FEATURES.find((f) => f.id === 'fwd-30'), c)[0], up = messagesOf(FEATURES.find((f) => f.id === 'up-30'), c)[0];
  assert.ok(Math.abs(fwd.x) < 1e-9 && Math.abs(fwd.z + 30) < 1e-9, '向き 0 の前は z がマイナス'); assert.equal(up.y, 35);
});
test('敵の出現: 変な名前は出さない。8 種まで', () => {
  assert.equal(spawnFeatures(['a b', '../x', 'ok_1']).length, 1); assert.equal(spawnFeatures(Array.from({ length: 20 }, (_, i) => `k${i}`)).length, 8); assert.deepEqual(spawnFeatures(null), []);
  assert.ok(spawnFeatures(['walker']).every((f) => f.min === 5));
});
test('グループ分け・次の階級の案内・履歴', () => {
  assert.ok(byGroup(featuresFor('creator')).every((g) => g.items.length > 0)); assert.deepEqual(nextUnlock('creator'), null); assert.equal(nextUnlock(null), null);
  assert.equal(nextUnlock('petit').tier, 'normal'); assert.ok(nextUnlock('petit').count >= 1);
  let h = []; for (let i = 0; i < 30; i++) h = pushHist(h, `a${i}`, new Date(2026, 0, 1, 9, 5, 7)); assert.equal(h.length, 20); assert.match(h[0], /^09:05:07  a29$/);
  assert.equal(unlocked('admin', { min: 5 }), true); assert.equal(unlocked('full', { min: 5 }), false);
});
test('服装: 階級が上がるほど増える。Creator だけコート・目・大きな光輪。マントはコートと入れ替わる', () => {
  assert.deepEqual(partsOf(null), []); let prev = 0;
  for (const t of OUTFIT_TIERS) { const n = partsOf(t).length; assert.ok(n >= prev - 1, t); prev = n; }
  for (const t of OUTFIT_TIERS.slice(0, -1)) for (const p of ['coat', 'eyes', 'bigHalo']) assert.ok(!partsOf(t).includes(p), `${t} は ${p} を着ない`);
  const c = partsOf('creator'); for (const p of ['coat', 'eyes', 'bigHalo', 'ring', 'halo']) assert.ok(c.includes(p)); assert.ok(!c.includes('cape'));
  assert.ok(partsOf('over').includes('cape')); for (const t of OUTFIT_TIERS) for (const p of partsOf(t)) assert.ok(PART_LABEL[p], p);
});
test('服装: 人が多いときは軽い部品だけ', () => {
  for (const p of partsFor('creator', true)) assert.ok(LITE_PARTS.includes(p)); assert.ok(partsFor('creator', true).length < partsFor('creator', false).length);
  assert.deepEqual(partsFor('petit', true), ['ring']);
});
test('管理サイトの見本の表は、ゲームの表と同じ', () => {
  assert.deepEqual(PREVIEW.OUTFIT_TIERS, OUTFIT_TIERS); assert.deepEqual(PREVIEW.STEP, STEP); assert.deepEqual(PREVIEW.PART_LABEL, PART_LABEL);
  for (const t of [...OUTFIT_TIERS, null, 'x']) assert.deepEqual(PREVIEW.partsOf(t), partsOf(t));
});
