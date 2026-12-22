import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeDog, furry, COATS, SHELLS, SHELL_DOGS } from '../addons/dogs-view.js';
import { patchLimbs, DOG_RIG, PERSON_RIG } from '../addons/limb-shader.js';

const E = JSON.parse(fs.readFileSync(new URL('../assets/dog/dog.json', import.meta.url)));
test('犬の形: 添字・重み・左右の対称・足が地面', () => {
  const d = decodeDog(E), n = d.pos.length / 3; assert.equal(n, E.n); assert.ok(Math.max(...d.idx) < n && d.idx.length / 3 < 2600); assert.equal(d.w.length, n * 4); assert.equal(d.k.length, n * 4); assert.ok([...d.pos, ...d.nor].every(Number.isFinite));
  let lo = 9, hi = -9, L = 0, R = 0, eye = 0; for (let i = 0; i < n; i++) { const y = d.pos[i * 3 + 1]; lo = Math.min(lo, y); hi = Math.max(hi, y); if (d.w[i * 4] > 0.5) R++; if (d.w[i * 4] < -0.5) L++; if (d.k[i * 4 + 3] > 0.5) eye++; }
  assert.ok(lo > -0.05 && lo < 0.03 && hi > 1.2 && hi < 1.5); assert.ok(Math.abs(L - R) < 0.35 * Math.max(L, R) && L > 20, `${L} ${R}`); assert.ok(eye > 60, '目と鼻'); assert.ok(JSON.stringify(E).length < 60000);
  assert.ok(SHELLS * SHELL_DOGS * E.tris < 50000, '毛の重ねが重い'); assert.equal(COATS.length, 3);
});
test('毛を重ねるのは、近い 3 匹まで', () => { assert.deepEqual(furry([9, 2, 5, 1, 6]), [3, 1, 2]); assert.deepEqual(furry([8, 9]), []); });
test('動きのシェーダー: 差し込み先がそろっていれば、姿勢と色の処理が入る', () => {
  for (const [k, a] of [[DOG_RIG, 'uTail'], [PERSON_RIG, 'uKnee']]) {
    const m = {}; patchLimbs(m, k, { uClock: {} }, { vary: 'varying float vZ;\n', varyMain: ' vZ = 1.;\n', frag: 'diffuseColor.r = vZ;' });
    const s = { uniforms: {}, vertexShader: 'void main() {\n#include <beginnormal_vertex>\n#include <begin_vertex>\n}', fragmentShader: '#include <map_fragment>\n#include <normal_fragment_begin>' }; m.onBeforeCompile(s);
    assert.ok(s.vertexShader.includes(a) && s.vertexShader.includes('nrPose(nrP, nrN)') && !s.vertexShader.includes('#include <begin_vertex>')); assert.ok(s.fragmentShader.includes('diffuseColor.r = vZ')); assert.ok(s.uniforms.uClock);
    assert.equal((s.vertexShader.match(/{/g) || []).length, (s.vertexShader.match(/}/g) || []).length);
  }
});
