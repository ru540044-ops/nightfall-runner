// 家の箱の形・材質の表・家具の選び方（純ロジック）
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bevelGeo, linRGB, patchSurface, patchModel } from '../addons/home-surface.js';
import { BATCHES, MATS, matOf } from '../addons/home-mats.js';
import { decodeModel, chooseItems } from '../addons/home-models.js';
import { bag, frame, roomFrame } from '../addons/lux-frame.js';

const MODELS = JSON.parse(fs.readFileSync(new URL('../assets/home/models.json', import.meta.url))), SURF = JSON.parse(fs.readFileSync(new URL('../assets/home/surfaces.json', import.meta.url)));

for (const [soft, v, t] of [[false, 24, 44], [true, 96, 108]]) test(`角の丸い箱（${soft ? 'やわらかい' : 'かたい'}）: 頂点と三角形の数・すき間がない・外を向いている`, () => {
  const g = bevelGeo(soft); assert.equal(g.pos.length / 3, v); assert.equal(g.idx.length / 3, t);
  const at = (i) => [0, 1, 2].map((k) => g.pos[i * 3 + k] + 0.1 * (g.nor[i * 3 + k] - 2 * g.pos[i * 3 + k])), edges = new Map(), id = (i) => at(i).map((x) => x.toFixed(3)).join();
  let vol = 0;
  for (let i = 0; i < g.idx.length; i += 3) {
    const [a, b, c] = [g.idx[i], g.idx[i + 1], g.idx[i + 2]], A = at(a), B = at(b), C = at(c);
    vol += (A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0])) / 6;
    for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = [id(p), id(q)].sort().join('|'); edges.set(k, (edges.get(k) || 0) + (id(p) < id(q) ? 1 : -1)); }
  }
  assert.ok([...edges.values()].every((n) => n === 0), '辺が必ず 2 枚の面で、逆向きに使われる（閉じている）'); assert.ok(vol > 0.9 && vol < 1, '体積 ' + vol);
});
test('材質: 名前はすべて実在の組。組の質感は用意してある。まとめ描きの組は 20 以内', () => {
  for (const [n, [b, c]] of Object.entries(MATS)) { assert.ok(BATCHES[b], n); assert.ok(c >= 0 && c <= 0xffffff, n); }
  for (const [n, b] of Object.entries(BATCHES)) if (b.tex) assert.ok(SURF[b.tex] && SURF[b.tex].length > 200, n);
  assert.ok(Object.keys(BATCHES).length <= 20); assert.deepEqual(matOf('ない名前'), MATS.wall); assert.ok(Math.abs(linRGB(0xffffff)[0] - 1) < 1e-9 && linRGB(0x808080)[0] < 0.23);
});
test('シェーダーの差し込み: 差し込み先の目印をすべて使い、質感の無い材質でも動く形', () => {
  const mat = {}, U = { uLo: {}, uHi: {}, uGlow: {}, uWin: {}, uTime: {} }; patchSurface(mat, U, { tileV: 1, aoV: 1, water: true });
  const s = { uniforms: {}, vertexShader: '#include <uv_vertex>\n#include <beginnormal_vertex>\n#include <begin_vertex>', fragmentShader: '#include <normal_fragment_maps>\n#include <aomap_fragment>' }; mat.onBeforeCompile(s);
  assert.ok(!s.vertexShader.includes('#include <begin_vertex>') && s.vertexShader.includes('#ifdef USE_MAP') && s.fragmentShader.includes('uTime') && s.fragmentShader.includes('nrIn')); assert.ok(s.uniforms.uLo && s.uniforms.uBev);
});
test('家具のデータ: 形が壊れていない・三角形は 1 種 2,700 以下・合計の容量は 1.5 MB 以内', () => {
  let size = 0;
  for (const [k, e] of Object.entries(MODELS)) {
    size += JSON.stringify(e).length; const d = decodeModel(e); assert.equal(d.pos.length, e.n * 3, k); assert.equal(d.idx.length, e.tris * 3, k); assert.equal(d.uv.length, e.n * 2, k); assert.equal(d.nor.length, e.n * 3, k);
    assert.ok(d.idx.every((i) => i < e.n), k); assert.ok(d.pos.every(Number.isFinite), k); assert.ok(e.tris > 60 && e.tris <= 2700, `${k} ${e.tris}`); assert.ok(e.box.every((v) => v > 0.01 && v < (k === 'tree' ? 4.2 : 3)), `${k} ${e.box}`);
  }
  assert.ok(size + JSON.stringify(SURF).length < 1.6e6, String(size));
});
test('家具の選び方: 同じ階だけ・近い順・三角形の上限を守る・同じ部屋を優先', () => {
  const it = (m, x, y, r = 0) => ({ m, x, y, z: 0, yaw: 0, s: 1, r }), T = { a: 100, b: 1000 };
  const items = [it('a', 5, 0), it('a', 1, 0), it('a', 1, 4.1), it('b', 2, 0), it('a', 90, 0), it('a', 3, 0, 1)];
  const r = chooseItems(items, { x: 0, y: 0, z: 0 }, T, { budget: 250, fh: 4 }); assert.deepEqual(r.list.map((i) => i.x), [1, 3]); assert.equal(r.tris, 200);
  assert.deepEqual(chooseItems(items, { x: 0, y: 0, z: 0 }, T, { budget: 250, fh: 4, roomOf: () => 0 }).list.map((i) => i.x), [1, 5]);
  assert.equal(chooseItems(items, { x: 0, y: 4.1, z: 0 }, T, { fh: 4 }).list.length, 1, '上の階では、上の階の物だけ');
});
test('ものさし: 90 度ごとの向きで、位置・幅と奥行・モデルの向きがそろって回る', () => {
  const B = bag(); for (let q = 0; q < 4; q++) frame(B, 10, 0, 20, q).box(0, 0, 1, 2, 1, 0.5, 'wood').put('sofa', 0, 0, 1);
  assert.deepEqual(B.boxes.map((b) => [Math.round(b[0]), Math.round(b[2]), b[3], b[5]]), [[10, 21, 2, 0.5], [11, 20, 0.5, 2], [10, 19, 2, 0.5], [9, 20, 0.5, 2]]);
  B.items.forEach((i, q) => { assert.ok(Math.abs(i.x - 10 - Math.sin(i.yaw)) < 1e-9 && Math.abs(i.z - 20 - Math.cos(i.yaw)) < 1e-9, '正面 +z の向き ' + q); });
  const C = bag(), R = roomFrame(C, { x0: 0, x1: 4, z0: 2, z1: 8, inner: 'n' }, 0, 0); R.box(0, 0, 1, 1, 1, 1, 'wood'); assert.deepEqual([C.boxes[0][0], C.boxes[0][2], R.w, R.d], [2, 7, 4, 6], '戸口が北の部屋は、南の壁が奥');
  const D = bag(); frame(D, 0, 0, 0, 1).at(0, 0, 2, 1).box(0, 0, 1, 1, 1, 2, 'wood'); assert.deepEqual([D.boxes[0][0], D.boxes[0][2]].map((v) => Math.round(v * 10) / 10), [2, -1], '入れ子の枠');
});
test('法線の安全策: 長さ 0 の法線で画面が真っ黒にならない（箱と家具の両方の計算に入っている）', () => {
  const src = 'varying vec3 vNormal;\n#include <normal_fragment_begin>\n#include <normal_fragment_maps>\n#include <aomap_fragment>\n#include <opaque_fragment>', vs = '#include <uv_vertex>\n#include <beginnormal_vertex>\n#include <begin_vertex>';
  const run = (patch) => { const m = {}, s = { uniforms: {}, vertexShader: vs, fragmentShader: src }; patch(m); m.onBeforeCompile(s); return s.fragmentShader; };
  for (const f of [run((m) => patchModel(m, {})), run((m) => patchSurface(m, {}, { tileV: { x: 1, y: 1 }, aoV: { x: 0, y: 0 } })), run((m) => patchSurface(m, {}, { tileV: { x: 1, y: 1 }, aoV: { x: 0, y: 0 }, water: true }))]) {
    assert.ok(f.indexOf('#define vNormal nrVN') >= 0 && f.indexOf('#define vNormal nrVN') < f.indexOf('#include <normal_fragment_begin>')); assert.ok(f.includes('normal = dot(normal, normal) > 1e-5')); assert.ok(f.includes('clamp(gl_FragColor.rgb')); }
});
