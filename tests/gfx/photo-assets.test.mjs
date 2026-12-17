import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { PHOTO_SETS, PHOTO_SKY, FACADE_DETAIL, photoFile } from '../../src/gfx/tex/photo-manifest.js';

const pub = (f) => new URL(`../../public/${f}`, import.meta.url);
test('マニフェストの全ファイルが public/tex に存在する（色・法線・AO/粗さ・空）', () => {
  for (const name of Object.keys(PHOTO_SETS)) for (const k of ['d', 'n', 'a']) assert.ok(existsSync(pub(photoFile(name, k))), `${name}_${k}`);
  assert.ok(existsSync(pub(PHOTO_SKY.file)), 'sky');
});
test('壁の重ね質感は定義済みの質感を指し、強さは 0..1', () => {
  for (const [kind, [name, amt]] of Object.entries(FACADE_DETAIL)) { assert.ok(PHOTO_SETS[name], kind); assert.ok(amt >= 0 && amt <= 1); }
});
test('素材の合計容量は 2MB 以内（配信サイズの予算）', () => {
  let total = statSync(pub(PHOTO_SKY.file)).size;
  for (const name of Object.keys(PHOTO_SETS)) for (const k of ['d', 'n', 'a']) total += statSync(pub(photoFile(name, k))).size;
  assert.ok(total < 2 * 1024 * 1024, `${(total / 1024) | 0}KB`);
});
