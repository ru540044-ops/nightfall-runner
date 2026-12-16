import test from 'node:test';
import assert from 'node:assert/strict';
import { createSettings, sanitize, DEFAULTS, SETTINGS_KEY } from '../../src/core/settings.js';
import { DIFFICULTY } from '../../src/config/difficulty.js';
import { fakeStorage } from '../story/helpers.mjs';

test('既定値・範囲外・壊れたデータでも安全な設定になる', () => {
  assert.deepEqual(sanitize(null), DEFAULTS); assert.deepEqual(sanitize('x'), DEFAULTS);
  const s = sanitize({ difficulty: 'nightmare', lookSens: 99, volume: -3, hints: 'yes', tutorialDone: true });
  assert.equal(s.difficulty, 'normal'); assert.equal(s.lookSens, 2.5); assert.equal(s.volume, 0); assert.equal(s.hints, true); assert.equal(s.tutorialDone, true);
  const st = fakeStorage(); st.setItem(SETTINGS_KEY, '{bad json'); assert.deepEqual(createSettings(st).data, DEFAULTS);
});
test('設定は保存・復元され、変更時だけ通知される', () => {
  const st = fakeStorage(), ev = [];
  let a = createSettings(st, (n, d) => ev.push([n, d.key, d.value]));
  assert.equal(a.set('difficulty', 'hard'), true); assert.equal(a.set('difficulty', 'hard'), false);
  a.set('volume', 0.3); a.set('lookSens', 1.8);
  assert.deepEqual(ev.map((e) => e[1]), ['difficulty', 'volume', 'lookSens']);
  const b = createSettings(st); assert.equal(b.get('difficulty'), 'hard'); assert.equal(b.get('volume'), 0.3); assert.equal(b.get('lookSens'), 1.8);
  b.reset(); assert.deepEqual(createSettings(st).data, DEFAULTS);
});
test('ストレージが使えなくても動く', () => {
  const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } };
  const s = createSettings(broken); assert.equal(s.set('volume', 0.5), true); assert.equal(s.get('volume'), 0.5);
  assert.doesNotThrow(() => createSettings(undefined));
});
test('難易度プリセットは easy < normal < hard の順で厳しくなる', () => {
  const { easy, normal, hard } = DIFFICULTY;
  for (const k of ['bio', 'dmg', 'count']) assert.ok(easy[k] < normal[k] && normal[k] < hard[k], k);
  assert.ok(easy.safeRegen > normal.safeRegen && normal.safeRegen > hard.safeRegen);
  assert.equal(normal.bio, 1); assert.equal(normal.dmg, 1);
});
test('画質設定: 既定は auto、不正値は auto に戻る', () => {
  assert.equal(DEFAULTS.quality, 'auto');
  assert.equal(sanitize({ quality: 'ultra' }).quality, 'auto');
  for (const q of ['auto', 'low', 'mid', 'high']) assert.equal(sanitize({ quality: q }).quality, q);
  const st = fakeStorage(), a = createSettings(st); a.set('quality', 'high'); assert.equal(createSettings(st).get('quality'), 'high');
});
