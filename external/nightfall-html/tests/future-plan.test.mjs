import test from 'node:test';
import assert from 'node:assert/strict';
import { CAP, GROUND, SIGN_TALL, SIGN_WIDE, TINTS, carAt, cellsNear, clearSky, droneAt, hash, oldBlocks, planCity, slowOne, spotted } from '../addons/future-plan.js';

// 本物の街と同じ大きさのビル（幅 15.5〜17.5・奥行 18〜20・屋上 −10〜14）
const cell = (i, j) => (i === 0 && j === 0 ? null : { x: i * 24, z: j * 26, w: 15.5 + hash(i, j, 90) * 2, d: 18 + hash(i, j, 91) * 2, y: -10 + hash(i, j, 92) * 24, park: hash(i, j, 93) < 0.05, kind: hash(i, j, 94) < 0.05 ? 'roof' : null });
const plan = (stage, o = {}) => planCity({ x: 10, z: -20, stage, cell, ...o });

test('段階ごとに増える: 1 = 道の線と少しの看板、2 = 広告、3 = ビルのふち、5 = ガラスの壁', () => {
  const n = [0, 1, 2, 3, 4, 5].map((s) => { const p = plan(s); return [p.lines.length, p.signs.length, p.walls.length]; });
  assert.deepEqual(n[0], [0, 0, 0]); assert.ok(n[1][0] > 100 && n[1][1] > 2 && n[1][1] < 20 && n[1][2] === 0); assert.ok(n[2][1] > n[1][1] * 2 && n[2][1] > 15 && n[2][0] === n[1][0]); assert.ok(n[3][0] > n[2][0] * 2 && n[3][2] === 0); assert.ok(n[5][2] > 100);
});
test('数の上限・色と絵の番号・数字が正しい。何度作っても同じ。「少ない」は減り、「なし」は 0', () => {
  const p = plan(5); assert.ok(p.lines.length <= CAP.line && p.signs.length <= CAP.sign && p.walls.length <= CAP.wall); for (const l of [p.lines, p.signs, p.walls]) for (const q of l) assert.ok(q.every(Number.isFinite), String(q));
  for (const q of p.lines) assert.ok(q[6] < TINTS.length && q[4] > 0 && [0, 1, 2].includes(q[3])); for (const q of p.signs) assert.ok(q[6] >= 0 && q[6] < SIGN_WIDE + SIGN_TALL && q[4] > 1 && q[5] > 1); assert.deepEqual(plan(5), p);
  const f = plan(5, { show: 'few' }), o = plan(5, { show: 'off' }); assert.ok(f.lines.length < p.lines.length * 0.5 && f.walls.length < p.walls.length); assert.equal(o.lines.length + o.signs.length + o.walls.length, 0);
});
test('広告は、道を歩く人の頭より上。屋上を走る人の頭より上', () => { for (const q of plan(5).signs) { assert.ok(q[1] - q[5] / 2 > GROUND + 3, `低い ${q}`); if (q[7]) { const c = cell(Math.round(q[0] / 24), Math.round(q[2] / 26)); assert.ok(q[1] - q[5] / 2 > c.y + 3.5); } } });
test('ビルの線は壁の外側。ビルが無い所には、ふちの線を出さない', () => { const p = planCity({ x: 0, z: 0, stage: 3, cell: () => null }); assert.equal(p.lines.length + p.signs.length, 0); });
test('高速道路: 両側の手すりが光る。2 マス幅の片方だけで作る', () => { const p = planCity({ x: 0, z: 0, stage: 1, cell: () => null, road: (i) => (i === 0 || i === 1 ? { v: true, h: false } : null) }); const rows = cellsNear(0, 0, 130).filter((c) => c[0] === 0 && c[2] <= 112).length; assert.equal(p.lines.length, rows * 2); assert.ok(p.lines.every((l) => Math.abs(Math.abs(l[0] - 12) - 16.55) < 1e-9)); });
test('空の車: いつもまわりにいる。いちばん高い屋上（16）より上で、小道の真上。飛び飛びにならない', () => {
  for (let n = 0; n < 44; n++) for (let t = 0; t < 40; t += 3.7) { const c = carAt(n, t, 100, -300); assert.ok(Math.abs(c.x - 100) < 190 && Math.abs(c.z + 300) < 190, JSON.stringify(c)); assert.ok(c.y > 20, '高さ'); const off = (Math.abs(Math.sin(c.yaw)) < 0.5 ? c.x - 12 : c.z - 13) / (Math.abs(Math.sin(c.yaw)) < 0.5 ? 24 : 26); assert.ok(Math.abs(off - Math.round(off)) < 0.11, '小道の上 ' + off); const d = carAt(n, t + 0.05, 100, -300); if (c.edge > 0.2 && d.edge > 0.2) assert.ok(Math.hypot(c.x - d.x, c.z - d.z) < 2); }
  const a = carAt(9, 5, 0, 0), b = carAt(9, 5, 3, 3); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.01 || a.edge < 0.3, 'プレイヤーが歩いても、車は一緒に動かない');
});
test('空の車は、集落と大きな場所の上で消える', () => { const box = [{ x0: 0, x1: 50, z0: 0, z1: 50 }]; assert.equal(clearSky(box, 25, 25), 0); assert.equal(clearSky(box, 60, 25), 0); assert.equal(clearSky(box, 200, 25), 1); const m = clearSky(box, 71, 25); assert.ok(m > 0 && m < 1); });
test('ドローン: 頭の上で、近すぎず遠すぎず', () => { for (let k = 0; k < 4; k++) for (let t = 0; t < 60; t += 1.3) { const [x, y, z] = droneAt(k, t); assert.ok(y > 5 && y < 9); const r = Math.hypot(x, z); assert.ok(r > 6 && r < 12); } });
test('印と、しびれさせる敵: 近い順。倒れた敵・ボスは選ばない', () => {
  const at = (x, o = {}) => ({ p: { x, y: 0, z: 0 }, type: 'walker', ...o }), l = [at(25), at(5, { dead: true }), at(8, { type: 'runner' }), at(3, { boss: true }), at(12), at(40)], p = { x: 0, y: 0, z: 0 };
  assert.deepEqual(spotted(l, p).map((a) => a.p.x), [3, 8, 12, 25]); assert.equal(spotted(l, p, 2).length, 2); assert.equal(slowOne(l, p).p.x, 12); assert.equal(slowOne([], p), null);
});
test('最初の屋上の道のビル: 深い箱だけを選ぶ。はしごのある面には、ガラスを付けない', () => {
  const sol = [{ x: -7.1, X: 7.1, z: -190, Z: -172, y: -48, Y: -8 }, { x: 16, X: 31, z: 0, Z: 18, y: -19, Y: 8 }, { x: 0, X: 2, z: 0, Z: 2, y: -40, Y: 0 }], b = oldBlocks(sol, [{ x: 7.4, z: -180, nx: 1, nz: 0 }, { x: 60, z: 0, nx: 1, nz: 0 }]);
  assert.equal(b.length, 1); assert.equal(b[0].bare, 'E'); const p = planCity({ x: 12, z: -180, stage: 5, cell: () => null, extra: b }); assert.equal(p.walls.length, 3); assert.ok(p.lines.length >= 8); assert.equal(planCity({ x: 900, z: 0, stage: 5, cell: () => null, extra: b }).walls.length, 0);
});
