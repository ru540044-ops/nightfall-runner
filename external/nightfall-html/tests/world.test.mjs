// 日本のマップ（設計・配置・行き来の決まり）
import test from 'node:test';
import assert from 'node:assert/strict';
import { reviveAt, FARE, JP, SPLIT_X, boardable, boxAt, chunkIn, isJpChunk, worldAt } from '../addons/world-list.js';
import { A0, A1, AVE_H, AVE_V, B0, B1, BANK, TOWN_PADS, ZONES, chunkCell, isRiver, jpPads, kindOf, lotOf, railCell, zoneOf } from '../addons/jp-plan.js';
import { BOUNDS, NEW } from '../addons/city-bounds.js';
import { createJpBuild } from '../addons/jp-build.js';
import { JP_SITES } from '../addons/site-list3.js';
import { cityParts } from '../addons/city-build.js';
import { generateLayout, siteBox } from '../addons/layout.js';
import { signCells, signQuad, signRows } from '../addons/city-signs.js';
import { splitBig } from '../addons/jp-marks.js';
import { GATES, createWorld } from '../addons/world-main.js';
import { JP_FAR, jpFarAt, jpHills, skyline } from '../addons/jp-far.js';

test('日本: 今の街とは重ならず、広さは約 3 km 四方', () => {
  assert.ok(BOUNDS.x1 < SPLIT_X && SPLIT_X < JP.x0); const w = JP.x1 - JP.x0, d = JP.z1 - JP.z0; assert.ok(w > 2800 && w < 3100 && d > 2800 && d < 3100, `${w} × ${d}`);
  assert.equal(worldAt(0), 'home'); assert.equal(worldAt(BOUNDS.x1), 'home'); assert.equal(worldAt(JP.x0), 'jp'); assert.equal(boxAt(4116), JP); assert.equal(boxAt(-500).x1, BOUNDS.x1);
});
test('日本: 区画の読み込みは、今の街の範囲を変えない', () => {
  for (let n = -60; n < 48; n++) for (let t = -60; t < 60; t++) assert.equal(chunkIn(n, t, NEW.i, NEW.j), !(Math.abs(n * 2 + 0.5) > NEW.i + 0.5 || Math.abs(t * 2 + 0.5) > NEW.j + 0.5), `${n},${t}`);
  let jp = 0; for (let n = 48; n < 130; n++) for (let t = -40; t < 40; t++) if (chunkIn(n, t, NEW.i, NEW.j)) { jp++; assert.ok(isJpChunk(n, t)); } assert.equal(jp, 62 * 58);   // 東西 124 マス ÷ 2、南北は端のマスが半分ずつ入る
  assert.deepEqual(chunkCell(86, 0), [0, 0]);
});
test('日本: 飛行機に乗れる時・乗れない時', () => {
  const s = { to: 'jp', at: 'home', deep: false, chased: false, driving: false, jet: false, yen: FARE, free: false };
  assert.deepEqual([boardable(s).ok, boardable(s).cost], [true, FARE]); assert.equal(boardable({ ...s, jet: true, yen: 0 }).cost, 0); assert.equal(boardable({ ...s, free: true, yen: 0 }).ok, true);
  for (const bad of [{ yen: FARE - 1 }, { deep: true }, { chased: true }, { driving: true }, { at: 'jp' }, { to: 'mars' }]) { const r = boardable({ ...s, ...bad }); assert.equal(r.ok, false, JSON.stringify(bad)); assert.ok(r.msg); }
});
test('日本: 見どころ 10 か所と拠点 16 か所。拠点は歩ける所にある', () => {
  assert.equal(ZONES.length, 10); assert.equal(TOWN_PADS.length, 6); const pads = jpPads(); assert.equal(pads.length, 16);
  for (const q of ZONES) { assert.ok(q.a0 > A0 + 1 && q.a1 < A1 - 1 && q.b0 > B0 && q.b1 < B1, q.id); for (const o of ZONES) if (o !== q) assert.ok(q.a1 < o.a0 || o.a1 < q.a0 || q.b1 < o.b0 || o.b1 < q.b0, `${q.id} と ${o.id} が重なる`); assert.ok(q.pad[0] > q.u0 - 40 && q.pad[0] < q.u1 + 40 && q.pad[1] > q.v0 - 40 && q.pad[1] < q.v1 + 40, q.id); }
  const B = createJpBuild(), solid = new Map(); const near = (p) => { const n = Math.floor((p.x + 12) / 48), t = Math.floor((p.z + 13) / 52), k = n + ',' + t; if (!solid.has(k)) solid.set(k, B.chunk(n, t).list.filter((s) => s.t === 'solid')); return solid.get(k); };
  for (const p of pads) for (const s of near(p)) assert.ok(Math.abs(s.x - p.x) > s.w / 2 + 0.6 || Math.abs(s.z - p.z) > s.d / 2 + 0.6 || s.y - s.h / 2 > 2.4 || s.y + s.h / 2 < 0.4, `拠点 ${p.x},${p.z} に壁 ${JSON.stringify(s)}`);
});
test('日本: 建物の土地は道にはみ出さない・川の上に家は無い・環状線は切れない', () => {
  for (let a = A0 + 2; a < A1 - 1; a++) for (let b = B0 + 1; b < B1; b++) { const k = kindOf(a, b); if (isRiver(b)) assert.ok(k === 'river' || k === 'zone', `${a},${b} ${k}`); if (k !== 'zone' && k !== 'river') { const [u0, u1, v0, v1] = lotOf(a, b).r; assert.ok(u1 - u0 > 3.5 && v1 - v0 > 5, `${a},${b} ${u1 - u0} × ${v1 - v0}`); } if (railCell(a, b) && zoneOf(a, b)) assert.equal(zoneOf(a, b).id, 'station'); }
  assert.ok(BANK[1] - BANK[0] > 30); assert.ok(AVE_V.includes(0) && AVE_H.includes(0));
});
test('日本: 区画は何回作っても同じ・部品の数に上限・壊れた数が無い', () => {
  const B = createJpBuild(), C = createJpBuild(); let most = 0; for (let a = -60; a < 60; a += 6) for (let b = -54; b < 54; b += 6) { const n = (a + 172) / 2, t = b / 2, p = B.chunk(n, t), q = C.chunk(n, t); assert.equal(JSON.stringify(p.list), JSON.stringify(q.list), `${n},${t}`); most = Math.max(most, p.list.length); for (const s of p.list) for (const k of ['x', 'y', 'z', 'w', 'h', 'd']) if (s[k] !== undefined) assert.ok(Number.isFinite(s[k]), `${s.t} ${k}`); }
  assert.ok(most < 2200, String(most));
});
test('日本: 遠くの景色（山・ビルの影）', () => {
  const h = jpHills(); assert.equal(h.pos.length, h.col.length); assert.equal(h.mark.length / 4, h.pos.length / 3); assert.ok(h.pos.every(Number.isFinite)); const s = skyline(); assert.ok(s.length > 300 && s.length < 2000, String(s.length));
  assert.equal(new Set(JP_FAR.map((p) => p.id)).size, JP_FAR.length); for (const q of ZONES) assert.equal(jpFarAt((q.u0 + q.u1) / 2 + 4116, (q.v0 + q.v1) / 2 - 13).id, q.id);
});
test('日本: 目印の大きい物は、近くの分だけ読めるように切り分ける', () => {
  const one = splitBig([{ t: 'box', x: 0, y: 1, z: 0, w: 100, h: 2, d: 60 }]); assert.equal(one.length, 6); assert.ok(Math.abs(one.reduce((q, p) => q + p.w * p.d, 0) - 6000) < 1e-6); assert.equal(splitBig([{ t: 'box', x: 0, y: 1, z: 0, w: 100, h: 2, d: 6, r: [0, 1, 0] }]).length, 1);
  const L = createJpBuild().landmarks(); for (const p of L.P.out.list) if (p.t === 'solid') assert.ok(Math.max(p.w, p.d) <= 48.001, JSON.stringify(p)); assert.ok(L.loot.length >= 25, String(L.loot.length)); assert.ok(L.lifts.length >= 6);
});
test('日本: 飛行機の受付は、どちらの国でも壁や地面に埋まらない', () => {
  const g = GATES.jp, B = createJpBuild(), n = Math.floor((g.x + 12) / 48), t = Math.floor((g.z + 13) / 52); for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) for (const s of B.chunk(n + i, t + k).list) if (s.t === 'solid' && s.y + s.h / 2 > 0.4 && s.y - s.h / 2 < 2.2) for (const o of [0, 3.4]) assert.ok(Math.abs(s.x - g.x - o) > s.w / 2 + 0.5 || Math.abs(s.z - g.z - o) > s.d / 2 + 0.5, `受付に壁 ${JSON.stringify(s)}`);
});
test('日本: 人の住む町 4 か所。マスと世界の場所が合い、日本の建物や目印と重ならない', () => {
  assert.equal(JP_SITES.length, 4); const B = createJpBuild(), deco = cityParts().list.filter((p) => p.x > SPLIT_X); assert.ok(deco.length > 200);
  for (const s of JP_SITES) {
    const b = siteBox(s); for (let a = s.a0; a <= s.a1; a++) for (let k = s.b0; k <= s.b1; k++) assert.equal(kindOf(a, k), 'town', s.id); assert.equal(b.x0, s.a0 * 24 + 4116); assert.equal(b.z0, s.b0 * 26 - 13);
    const n0 = Math.floor((b.x0 + 12) / 48), n1 = Math.floor((b.x1 + 12) / 48), t0 = Math.floor((b.z0 + 13) / 52), t1 = Math.floor((b.z1 + 13) / 52);
    for (let n = n0; n <= n1; n++) for (let t = t0; t <= t1; t++) for (const p of B.chunk(n, t).list) if (p.t === 'solid' && p.y + p.h / 2 > 0.4) assert.ok(p.x + p.w / 2 < b.x0 + 0.5 || p.x - p.w / 2 > b.x1 - 0.5 || p.z + p.d / 2 < b.z0 + 0.5 || p.z - p.d / 2 > b.z1 - 0.5, `${s.id} の中に ${JSON.stringify(p)}`);
    for (const p of deco) for (const k of ['x', 'y', 'z']) if (p[k] !== undefined) assert.ok(Number.isFinite(p[k])); assert.ok(generateLayout(s).store && generateLayout(s).homes.length >= 6, s.id + ' 店と家');
  }
  assert.equal(cityParts().loot.filter((c) => c.x > SPLIT_X).length, 0, '日本の物資箱は、日本の数に入れる');
});
test('倒れた後: 倒れた国の中で起きる。最後に寄った拠点がその国に無ければ、日本はいちばん近い拠点・今の街は今まで通り', () => {
  const home = [{ x: 0, y: 1, z: 0 }, { x: 300, y: 1, z: 0 }], jp = [{ x: 4000, y: -18, z: 0 }, { x: 5000, y: -18, z: 0 }], pads = [...home, ...jp];
  assert.equal(reviveAt(pads, 1, { x: 250, z: 9 }), home[1]); assert.equal(reviveAt(pads, -1, { x: 250, z: 9 }), null); assert.equal(reviveAt(pads, 2, { x: 250, z: 9 }), null, '日本の拠点では起きない');
  assert.equal(reviveAt(pads, 3, { x: 4100, z: 9 }), jp[1]); assert.equal(reviveAt(pads, 1, { x: 4100, z: 9 }), jp[0]); assert.equal(reviveAt(pads, -1, { x: 4900, z: 9 }), jp[1]);
  assert.equal(reviveAt(pads, -1, null), null, '最初からやり直す時は、今まで通り'); assert.equal(reviveAt(pads, 0, null), home[0]);
});
test('保存: 日本にいたまま閉じたら、次は日本の空港から始まる。今の街に帰っていれば、今まで通り', () => {
  const start = (saved) => { const m = { 'nr-world-v1': saved }, W = createWorld({ three: {}, builder: {}, doc: {}, win: {} }), P = { p: { x: 0, y: 0, z: 6, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, yaw: 0 }; W.boot({ G: { player: P }, X: { scene: () => null, deepOn: () => false }, storage: { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }, give() {} }); return { P, W, m }; };
  assert.ok(start('{"jp":1,"at":"jp"}').P.p.x > SPLIT_X); assert.equal(start('{"jp":1,"at":"home"}').P.p.x, 0); assert.equal(start('{"jp":1}').P.p.x, 0); assert.equal(start('こわれた').P.p.x, 0);
});
test('目印の看板: 駅・空港・城・寺などの名前が、日本の中に置かれ、向きと大きさが正しい', () => {
  const L = createJpBuild().landmarks().P.out.signs; assert.ok(L.length >= 9, String(L.length)); for (const t of ['星 渡 駅', 'あさひ空港', '月影城', '夕凪寺', '日の出電波塔', 'みさき朝市']) assert.ok(L.some((s) => s.text === t), t);
  for (const s of L) assert.ok(s.x > JP.x0 && s.x < JP.x1 && s.z > JP.z0 && s.z < JP.z1 && s.w > 2, s.text); const rows = signRows(L), { at } = signCells(L); assert.ok(rows >= 1 && rows <= 4); L.forEach((s, k) => { for (const [u, v] of signQuad(s, at[k], rows).uv) assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1); });
});
