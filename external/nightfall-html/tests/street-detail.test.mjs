// 街の部品・集落の表面: 差し込み口が three のシェーダーに実在すること、材質ごとの鍵、触らない材質
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { detail, kit } from '../addons/street-detail.js'; import { field, paint, SIZE } from '../addons/street-noise.js';
const chunk = (n) => fs.readFileSync(new URL(`../../../node_modules/three/src/renderers/shaders/ShaderLib/${n}.glsl.js`, import.meta.url), 'utf8'), amt = { value: 0 }, ph = { value: null };
const run = (m) => { const s = { uniforms: {}, vertexShader: chunk('meshphysical').split('export const fragment')[0], fragmentShader: chunk('meshphysical').split('export const fragment')[1] }; m.onBeforeCompile(s); return s; };

test('差し込み: 3 か所すべてに入り、強さと絵は共有の uniform', () => {
  const m = detail({ metalness: 0 }, amt, ph), s = run(m); assert.equal(s.uniforms.nrSa, amt); assert.equal(s.uniforms.nrSm, ph);
  assert.match(s.vertexShader, /nrSu=vec4\(sa/); assert.match(s.vertexShader, /#define NR_TILE 0\.4167/); assert.match(s.fragmentShader, /#define NR_WOOD -1\.0/); assert.match(s.fragmentShader, /float wood=/); assert.match(s.fragmentShader, /roughnessFactor\+nrSr/); assert.doesNotMatch(s.fragmentShader, /#ifdef USE_INSTANCING/, '画素側には定義されない名前');
});
test('鍵: 作り方が違う材質は別の鍵（シェーダーの取り違えを防ぐ）', () => {
  const k = (m, w) => detail(m, amt, ph, w).customProgramCacheKey(); assert.equal(new Set([k({ metalness: 0 }), k({ metalness: 0.65 }), k({ metalness: 0 }, 1), k({ metalness: 0 }, 0)]).size, 4); assert.equal(k({ metalness: 0 }, 1), k({ metalness: 0.1 }, 1));
});
test('集落の部品表: 絵は繰り返しにする。ガラス・水・光る物は触らない', () => {
  const set = { wood: { metalness: 0, map: {} }, sack: { metalness: 0 }, glass: { metalness: 0.4 }, uv: { metalness: 0 }, water: {}, flame: {} }; assert.equal(kit(set, amt, ph), set); assert.equal(set.wood.map.wrapS, 1000); assert.ok(set.wood.onBeforeCompile && set.sack.onBeforeCompile);
  for (const k of ['glass', 'uv', 'water', 'flame']) assert.equal(set[k].onBeforeCompile, undefined, k); assert.match(run(set.wood).fragmentShader, /NR_WOOD 1\.0/);
});
test('元の絵: 0〜1 に均等・はっきりした濃淡・端と端がつながる', () => {
  const g = field(4, 4, 5, 23), n = g.length, part = (t) => g.filter((v) => v < t).length / n; for (const t of [0.25, 0.5, 0.75]) assert.ok(Math.abs(part(t) - t) < 0.03, t + ' ' + part(t)); let seam = 0, inside = 0; for (let y = 0; y < SIZE; y++) { seam += Math.abs(g[y * SIZE] - g[y * SIZE + SIZE - 1]); inside += Math.abs(g[y * SIZE + 100] - g[y * SIZE + 101]); } assert.ok(seam < inside * 2.5 + 1, `${seam} ${inside}`);
  const px = paint(); assert.equal(px.length, SIZE * SIZE * 4); assert.equal(px[3], 255);
});
