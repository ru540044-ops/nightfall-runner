// 血の跡: 絵の中身・壁の判定・置く／古くなる／消える
import test from 'node:test'; import assert from 'node:assert/strict';
import { paintCell, paintSheet, wallNear, createBlood, KINDS, CELL, COLS, ROWS, LIFE } from '../addons/blood-splat.js';
globalThis.ImageData ??= class { constructor(d, w, h) { Object.assign(this, { data: d, width: w, height: h }); } };
const kit = { Inst: class { constructor(g, m, n) { this.instanceMatrix = { array: new Float32Array(n * 16) }; this.instanceColor = null; this.cols = []; } setColorAt(i, c) { this.instanceColor ??= {}; c.toArray(this.cols, i * 3); } }, Plane: class { setAttribute() {} }, Std: class {}, Texture: class {}, Attr: class { constructor(a) { this.array = a; } } };
const doc = { createElement: () => ({ getContext: () => ({ putImageData() {} }) }) }, make = (o = {}) => createBlood({ three: kit, scene: { add() {} }, doc, rnd: () => 0.3, ...o });

test('絵: 丸い板ではない。まわりに粒があり、マスの縁には何も無い', () => {
  for (const [kind, ids] of Object.entries(KINDS)) for (const id of ids) { const c = paintCell(kind, 41 + id * 977); let on = 0; c.forEach((v, i) => { const x = i % CELL, y = (i / CELL) | 0; if (v > 127) { on++; assert.ok(x > 0 && y > 0 && x < CELL - 1 && y < CELL - 1, kind + ' がはみ出す'); } }); const part = on / c.length; assert.ok(part > 0.04 && part < 0.45, kind + ' ' + part.toFixed(3)); }
  // 飛び散った粒 = つながっていないかたまりの数
  const c = paintCell('pool', 41), seen = new Uint8Array(c.length); let parts = 0; for (let i = 0; i < c.length; i++) if (c[i] > 127 && !seen[i]) { parts++; const q = [i]; seen[i] = 1; while (q.length) { const k = q.pop(); for (const d of [1, -1, CELL, -CELL]) if (c[k + d] > 127 && !seen[k + d]) { seen[k + d] = 1; q.push(k + d); } } } assert.ok(parts >= 8, String(parts));
  const s = paintSheet(); assert.deepEqual([s.W, s.H], [COLS * CELL, ROWS * CELL]); assert.equal(Math.max(...Object.values(KINDS).flat()), COLS * ROWS - 1);
});
test('壁: 近くて高い壁だけ。金網・低い塀・柔らかい物・角の近くは選ばない', () => {
  const p = { x: 0, y: 0, z: 0 }, wall = { x: 1, X: 5, y: -4, Y: 9, z: -5, Z: 5 }; assert.deepEqual(wallNear(p, [wall]), { x: 1, z: 0, nx: -1, nz: 0 }); assert.deepEqual(wallNear(p, [{ x: -5, X: 5, y: -4, Y: 9, z: -4, Z: -0.5 }, wall]), { x: 0, z: -0.5, nx: 0, nz: 1 }, '近い方');
  for (const bad of [{ ...wall, x: 1.8 }, { ...wall, Y: 1.2 }, { ...wall, soft: true }, { ...wall, X: 1.2 }, { ...wall, z: -0.3 }, { ...wall, y: 1 }]) assert.equal(wallNear(p, [bad]), null, JSON.stringify(bad));
});
test('置く: 倒れた時は血だまり＋飛び散り＋壁。30 秒で消えて、描かなくなる', () => {
  const b = make({ solids: () => [{ x: 1, X: 5, y: -4, Y: 9, z: -5, Z: 5 }] }); assert.equal(b.mesh.visible, false); b.add({ x: 0, y: 0, z: 0 }, 2, 0x3d0506); assert.equal(b.live, 3); assert.equal(b.mesh.visible, true); b.add({ x: 0, y: 0, z: 0 }, 0.6, 0x3d0506); assert.equal(b.live, 4);
  assert.ok(b.mesh.instanceMatrix.array.every(Number.isFinite)); const wall = b.mesh.instanceMatrix.array.slice(32, 48); assert.ok(Math.abs(wall[8] + 1) < 1e-6 && wall[5] > 1.4, '壁のしぶきは立っている'); assert.ok(Math.abs(b.mesh.instanceMatrix.array[9] - 1) < 1e-6, '床は上向き');
  for (let t = 0; t < LIFE + 1; t += 0.5) b.tick(0.5); assert.equal(b.live, 0); b.tick(0.1); assert.equal(b.mesh.visible, false); for (let i = 0; i < 200; i++) b.add({ x: i, y: 0, z: 0 }, 2, 1); assert.ok(b.live <= 72); b.clear(); assert.equal(b.live, 0);
});
test('這いずりは引きずった跡を残す（ほかの敵・止まっている時・遠い時は残さない）', () => {
  const a = { type: 'crawler', p: { x: 0, y: 0, z: 0 } }, w = { type: 'walker', p: { x: 0, y: 0, z: 0 } }, far = { type: 'crawler', p: { x: 80, y: 0, z: 0 } }, b = make({ agents: () => [a, w, far], eye: () => ({ x: 0, y: 0, z: 0 }) }); for (let i = 0; i < 20; i++) b.tick(0.2); assert.equal(b.live, 0); for (let i = 0; i < 20; i++) { a.p.x += 0.2; w.p.x += 0.2; far.p.x += 0.2; b.tick(0.2); } assert.ok(b.live >= 4 && b.live <= 6, String(b.live));
});
