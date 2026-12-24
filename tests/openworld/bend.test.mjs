// 道の曲がりと坂: 往復のずれ・つなぎ目・形を切った後のぴったり感
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBend, BEND } from '../../openworld/src/world/bend.js';
import { bendPack } from '../../openworld/src/world/bend-mesh.js';
import { createMesher } from '../../openworld/src/world/jp/mesh.js';
import { pack } from '../../openworld/src/world/chunk.js';
import { LANDS } from '../../openworld/src/world/lands.js';

const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
for (const id of ['jp', 'us']) {
  test(`${id}: 決まりの座標と見える座標を往復しても、1 cm もずれない`, () => {
    const B = createBend().use(id), r = rnd(7), o = {}, q = {}; for (let i = 0; i < 4000; i++) { const x = (r() - 0.5) * 9600, z = (r() - 0.5) * 9600; B.to(x, 1, z, o); B.back(o.x, o.z, q); assert.ok(Math.hypot(q.x - x, q.z - z) < 0.01, `${x},${z}`); B.un(o, q); assert.ok(Math.abs(q.y - 1) < 0.01); }
  });
  test(`${id}: まん中は、まっすぐで平ら。急に折れたり、つぶれたりしない`, () => {
    const B = createBend().use(id), o = {}; for (const [x, z] of [[0, 0], [120, -90], [-160, 140]]) { B.to(x, 0, z, o); assert.ok(Math.hypot(o.x - x, o.y, o.z - z) < 0.05); }
    for (let x = -1480; x <= 1480; x += 40) for (let z = -1480; z <= 1480; z += 40) { const J = B.slope(x, z), d = J[0] * J[3] - J[1] * J[2]; assert.ok(d > 0.6 && d < 1.5, `面積 ${x},${z} ${d}`); assert.ok(Math.hypot(J[4], J[5]) < 0.16, `坂 ${x},${z} ${Math.hypot(J[4], J[5])}`); }
  });
  test(`${id}: 家の中（高い所）は曲げない`, () => { const B = createBend().use(id), o = B.to(900, 500, 900, {}); assert.deepEqual([o.x, o.y, o.z], [900, 500, 900]); assert.equal(B.yaw(900, 500, 900, 1), 1); });
  test(`${id}: 空港と線路のまわりは、まっすぐで水平`, () => { const L = LANDS[id](), B = createBend().use(id), [x, z, len] = L.air.run, a = B.to(x - len * 0.45, 0, z, {}), b = B.to(x + len * 0.45, 0, z, {}); assert.ok(Math.abs(a.y - b.y) < 0.02 && Math.abs(b.x - a.x - len * 0.9) < 0.02 && Math.abs(a.z - b.z) < 0.02); });
}
test('ねらい: まっすぐな世界への変換と、その逆が合う', () => { const B = createBend().use('jp'), r = rnd(3), q = {}, o = {}; for (let i = 0; i < 500; i++) { const m = { x: (r() - 0.5) * 2600, y: 1.6, z: (r() - 0.5) * 2600 }, p = { x: m.x + (r() - 0.5) * 160, y: 1.2, z: m.z + (r() - 0.5) * 160 }; B.near(m, p, q); B.far(m, q, o); assert.ok(Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) < 0.02); } });
test('区画の形: 切ってから曲げても、面積・裏表・切れ目が正しい', () => {
  BEND.use('jp'); const cx = 900, cz = 640, M = createMesher(cx, cz).at(cx, 0, cz); M.box(0, 0, 0, 48, 0.2, 52, 0xffffff, 0); const cut0 = M.tris * 3; M.box(3, 9, -4, 14, 18, 12, 0x888888, 0); const g = pack(M), area = (p, i, a) => { const [A, B, C] = [0, 1, 2].map((k) => { const v = i[a + k] * 3; return [p[v], p[v + 1], p[v + 2]]; }), u = B.map((v, k) => v - A[k]), w = C.map((v, k) => v - A[k]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
  const top = (h, from, to) => { let s = 0; for (let a = from; a < to; a += 3) { const v = area(h.pos, h.idx, a); if (v[1] > 0) s += v[1] / 2; } return s; }; const b = bendPack(g, cx, cz, [cut0]); assert.ok(b.cuts[0] > 0 && b.cuts[0] < b.idx.length); assert.ok(b.tris > g.tris); const J = BEND.slope(cx, cz), k = J[0] * J[3] - J[1] * J[2]; assert.ok(Math.abs(top(b, 0, b.cuts[0]) / (top(g, 0, cut0) * k) - 1) < 0.03);
  for (let a = 0; a < b.idx.length; a += 3) { const v = area(b.pos, b.idx, a), i = b.idx[a] * 4; assert.ok(v[0] * b.nor[i] + v[1] * b.nor[i + 1] + v[2] * b.nor[i + 2] >= -1e-3, '裏返った面'); }
  const o = {}; for (let i = 0; i < b.pos.length; i += 3) { BEND.un({ x: b.pos[i] + b.wx, y: b.pos[i + 1], z: b.pos[i + 2] + b.wz }, o); assert.ok(Math.abs(o.x - cx) < 24.1 && Math.abs(o.z - cz) < 26.1 && o.y > -0.2 && o.y < 18.1); }
});
