// 新しい乗り物 3 台: 数字・形・広げる判定・中の部屋（動ける・ベッドに届く・はみ出さない）
import test from 'node:test'; import assert from 'node:assert/strict';
import { TABLE, INFO, isNew, keyOf, kmh, fitsGarage, axes, local, gap, fit, widthOf, actions } from '../addons/ride-table.js';
import { SHAPES, bake } from '../addons/ride-view.js';
import { cabinPlan, rackSlots } from '../addons/ride-cabin-plan.js';
import { MATS } from '../addons/home-mats.js';
import { loadGarage, normalize } from '../addons/garage-logic.js';
import { validate } from '../addons/admin-bridge-core.js';

const size = (type) => { const S = SHAPES[type]; let lo = [9, 9, 9], hi = [-9, -9, -9], tris = 0; const eat = (o, dx = 0, dy = 0, dz = 0) => { for (const g of Object.values(o)) { tris += g.tris; for (let i = 0; i < g.pos.length; i += 3) { const p = [g.pos[i] + dx, g.pos[i + 1] + dy, g.pos[i + 2] + dz]; p.forEach((v, k) => { assert.ok(Number.isFinite(v)); lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); }); } } }; eat(bake(S.body)); for (const w of S.wheels) eat(bake(w.make), w.x, w.y, w.z); return { lo, hi, tris, d: hi.map((v, k) => v - lo[k]) }; };

test('速さ・値段は約束どおり（要塞 180 km・スーパーカー 320 km・ジェット 400 km）', () => {
  assert.deepEqual([kmh('super'), kmh('fort'), kmh('jet')], [320, 180, 400]); assert.deepEqual([INFO.super.yen, INFO.fort.yen, INFO.jet.yen], [800000, 1500000, 3000000]);
  for (const [k, t] of Object.entries(TABLE)) for (const [n, v] of Object.entries(t)) if (Array.isArray(v)) { assert.equal(v.length, 3, k + n); assert.ok(v.every((x) => x === v[0])); }
  for (const f of ['speed', 'accel', 'turn', 'width', 'len', 'high', 'hurt', 'ram', 'cam']) for (const t of Object.values(TABLE)) assert.ok(Array.isArray(t[f]), f); for (const f of ['climb', 'lift']) assert.ok(TABLE.jet[f][1] > 0);
  assert.equal(TABLE.fort.width[0], 4, '走る時は 4 m（道の幅は 7〜10 m）'); assert.ok(!isNew('truck') && !isNew('toString'));
});
test('形: 大きさが表と合い、地面に付いていて、重すぎない', () => {
  for (const [type, max] of [['super', 15500], ['fort', 26000], ['jet', 12000]]) { const s = size(type), t = TABLE[type]; assert.ok(Math.abs(s.lo[1]) < 0.12, type + ' 地面 ' + s.lo[1]); assert.ok(Math.abs(s.d[2] - t.len[0]) < 1.2, type + ' 長さ ' + s.d[2]); assert.ok(s.tris < max, type + ' ' + s.tris); }
  assert.ok(Math.abs(size('jet').d[0] - 12) < 0.3, '翼の幅 12 m');
});
test('移動要塞: 広げると幅 18 m', () => {
  const S = SHAPES.fort.slides; assert.equal(S.length, 6); let hi = 0; for (const s of S) { const g = bake(s.make); for (const [c, o] of Object.entries(g)) if (c === 'paint' || c === 'matte') for (let i = 0; i < o.pos.length; i += 3) if (o.pos[i + 1] > 1.6 && o.pos[i + 1] < 3.2) hi = Math.max(hi, Math.abs(o.pos[i] + s.x1)); } assert.ok(Math.abs(hi * 2 - 18) < 0.4, String(hi * 2));
  const v = { type: 'fort', p: { x: 0, y: -18, z: 0 }, yaw: 0 }, wall = (x) => ({ x, X: x + 1, y: -18, Y: 0, z: -20, Z: 20 }); assert.deepEqual(fit(v, []), [3, 3]); assert.ok(Math.abs(widthOf([3, 3]) - 18) < 0.1);
  assert.deepEqual(fit(v, [wall(5), wall(-6)]), [1, 1], '10 m の道では 1 段ずつ'); assert.deepEqual(fit(v, [wall(3)]), [3, 0], '片側だけでも広がる'); assert.deepEqual(fit(v, [wall(9.2), wall(-10.3)]), [3, 3]); assert.deepEqual(fit(v, [{ ...wall(5), soft: true }]), [3, 3]); assert.deepEqual(fit(v, [{ x: -30, X: 30, y: -22, Y: -18, z: -30, Z: 30 }]), [3, 3], '地面は邪魔ではない'); assert.deepEqual(fit({ ...v, yaw: Math.PI / 2 }, [{ x: -20, X: 20, y: -18, Y: 0, z: -7, Z: -6 }]), [3, 1], '横向きでも左右を見る');
});
test('向き・近さ・ボタンの規則', () => {
  const v = { type: 'super', p: { x: 10, y: -18, z: 5 }, yaw: Math.PI / 2 }, a = axes(v.yaw); assert.ok(Math.abs(a.fx + 1) < 1e-9); assert.ok(Math.abs(local(v, 7, 5).v - 3) < 1e-9); assert.equal(gap(v, 10, 5), 0); assert.ok(Math.abs(gap(v, 10, 8) - 2) < 1e-9);
  const ids = (o) => actions({ stopped: true, deep: false, atHome: false, open: 0, ...o }).map((x) => x[0]); assert.deepEqual(ids({ type: 'fort' }), ['in', 'open']); assert.deepEqual(ids({ type: 'fort', atHome: true }), ['in']); assert.deepEqual(ids({ type: 'jet' }), ['in']); assert.deepEqual(ids({ type: 'super' }), ['seat']); assert.deepEqual(ids({ type: 'fort', stopped: false }), []); assert.deepEqual(ids({ type: 'fort', deep: true }), []); assert.deepEqual(ids({ type: 'car' }), []);
  assert.ok(fitsGarage('super') && fitsGarage('fort') && !fitsGarage('jet') && fitsGarage('truck'));
});
test('保存: 車庫の記録に新しい乗り物の鍵が残る。命令は 3 種だけ通す', () => {
  assert.deepEqual(normalize({ parked: [keyOf('super'), keyOf('fort')] }).parked, ['super.std', 'fort.std']); assert.deepEqual(loadGarage({ getItem: () => '{"parked":["fort.std"]}' }).parked, ['fort.std']);
  assert.ok(validate({ nr: 'admin', cmd: 'ride', kind: 'jet' }).ok); assert.ok(!validate({ nr: 'admin', cmd: 'ride', kind: 'tank' }).ok);
});
test('中の部屋: 材質は表にあり、はみ出さず、入口からベッド・棚・出口まで歩ける', () => {
  assert.equal(cabinPlan('fort').w, 18); assert.equal(cabinPlan('fort').beds.length, 4); assert.equal(rackSlots().length, 8);
  for (const type of ['fort', 'jet']) {
    const p = cabinPlan(type), W = p.w / 2, D = p.d / 2; for (const b of p.boxes) { assert.ok(b[6] === 'solid' || MATS[b[6]], b[6]); assert.ok(Math.abs(b[0]) + b[3] / 2 < W + 0.45 && Math.abs(b[2]) + b[5] / 2 < D + 0.45 && b[1] + b[4] / 2 < p.h + 0.45, type + JSON.stringify(b)); }
    const S = p.boxes.filter((b) => b[7] && b[1] + b[4] / 2 > 0.35 && b[1] - b[4] / 2 < 1.7), hit = (x, z) => S.some((b) => Math.abs(x - b[0]) < b[3] / 2 + 0.3 && Math.abs(z - b[2]) < b[5] / 2 + 0.3), k = (x, z) => x + ',' + z, g = 0.1, q = [[Math.round(p.spawn.x / g), Math.round(p.spawn.z / g)]], seen = new Set([k(...q[0])]);
    assert.ok(!hit(p.spawn.x, p.spawn.z), type + ' 入った所が塞がっている'); while (q.length) { const [x, z] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [x + a, z + b]; if (seen.has(k(...n)) || Math.abs(n[0] * g) > W || Math.abs(n[1] * g) > D || hit(n[0] * g, n[1] * g)) continue; seen.add(k(...n)); q.push(n); } }
    const reach = (o, r) => [...seen].some((s) => { const [x, z] = s.split(','); return Math.hypot(x * g - o.x, z * g - o.z) < r; }); for (const b of p.beds) assert.ok(reach(b, 1.6), type + ' ベッド ' + JSON.stringify(b)); assert.ok(reach(p.exit, 1.2), type + ' 出口'); assert.ok(reach(p.drive, 1.4), type + ' 運転席'); if (p.rack) assert.ok(reach(p.rack, 1.0), '棚');
  }
});
