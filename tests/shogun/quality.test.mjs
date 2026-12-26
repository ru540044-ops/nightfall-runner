import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuality } from '../../shogun/src/render/quality.js';

function run(fps, seconds) {
  globalThis.window = { devicePixelRatio: 3 };
  const ratios = [], sky = { sun: { castShadow: true, shadow: { mapSize: { set() {} }, map: null } } }, nature = { parts: { grass: { mesh: { visible: true } } } };
  const q = createQuality({ setPixelRatio: (r) => ratios.push(r) }, sky, nature);
  for (let t = 0; t < seconds; t += 1 / fps) q.watch(1 / fps);
  delete globalThis.window;
  return { q, ratios, sky, nature };
}
test('画質: 低電力モード（30 fps）では落とさない', () => { const r = run(30, 60); assert.equal(r.q.level, 0); assert.equal(r.ratios[0], 2); });
test('画質: 本当に重い時は、段々と軽くして止まる', () => { const r = run(15, 60); assert.equal(r.q.level, 5); assert.equal(r.nature.parts.grass.mesh.visible, false); assert.equal(r.sky.sun.castShadow, false); });
