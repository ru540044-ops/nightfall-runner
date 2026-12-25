// 本物の街の目印: 形が壊れていない・重さ・場所・データの建物をどける・当たり判定・橋の高さ・描く側の片付け
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CITY = fileURLToPath(new URL('../../external/nightfall-html/release/city/', import.meta.url)), W = (p) => import('../../openworld/src/' + p);
const open = async (u) => { const b = readFileSync(u); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), json: async () => JSON.parse(b) }; };
const { createStore } = await W('world/real/store.js'), { BEND } = await W('world/bend.js'), { MARKS, buildMark, cutHouses, farMarks, keepHeight, markArts, markForms } = await W('world/real/marks/index.js'), { createJp } = await W('world/jp/index.js'), { createUs } = await W('world/us/index.js'), { deckOf } = await W('world/real/decks.js'), { local, BOUNDS } = await W('world/real/geo.js'), { createLandmarks } = await W('render/landmarks.js');
const IDS = ['tokyo', 'newyork'], ST = {}, SH = { tokyo: createJp().shapes, newyork: createUs().shapes }; for (const id of IDS) { ST[id] = createStore(CITY, id, open); await ST[id].open(); }
const use = (id) => BEND.use(id), find = (id, m) => MARKS[id].findIndex((q) => q.id === m);

test('目印: 名前が重ならず、街の中にあり、近い形・遠い形とも壊れた点が無くて軽い', () => {
  for (const id of IDS) {
    use(id); const B = BOUNDS[id], b = Object.values(B); assert.equal(new Set(MARKS[id].map((m) => m.id)).size, MARKS[id].length); let far = 0;
    MARKS[id].forEach((m, i) => { assert.ok(m.at[0] > b[0] && m.at[0] < b[2] && m.at[1] > b[1] && m.at[1] < b[3], m.id); assert.ok((m.name || m.small) && m.near >= 100, m.id); const N = buildMark(id, i, true, SH[id]), F = buildMark(id, i, false, SH[id]); for (const g of [N, F]) if (g) { assert.ok(g.pos.every(Number.isFinite), m.id); assert.equal(g.pos.length / 3, g.ext.length / 4); assert.ok(Math.max(...g.idx.slice(0, 3000)) < g.pos.length / 3); } assert.ok(N.tris < 34000, `${m.id} 近 ${N.tris}`); assert.equal(!F, !!m.tiny, m.id); if (F) { assert.ok(F.tris < N.tris, m.id); far += F.tris; } });
    assert.ok(far < 27000, `${id} 遠くの合計 ${far}`);
  }
});
test('目印: 本物の場所と高さに立っている', () => {
  const T = { tokyo: [['tower', 139.7454, 35.6586, 333], ['tree', 139.8107, 35.7101, 634], ['kaminarimon', 139.7963, 35.7111, 12], ['station', 139.7661, 35.6812, 46], ['diet', 139.7449, 35.6759, 65], ['dome', 139.7519, 35.7056, 56]], newyork: [['liberty', -74.0445, 40.6892, 93], ['empire', -73.9857, 40.7484, 443], ['chrysler', -73.9754, 40.7516, 319], ['wtc', -74.0134, 40.7127, 541], ['flatiron', -73.9897, 40.7411, 87]] };
  for (const id of IDS) { use(id); for (const [m, lon, lat, h] of T[id]) { const i = find(id, m), q = MARKS[id][i], [x, z] = local(id, lon, lat), g = buildMark(id, i, true, SH[id]); let top = -1e9; for (let k = 1; k < g.pos.length; k += 3) top = Math.max(top, g.pos[k]); top -= BEND.high(...q.at); assert.ok(Math.hypot(q.at[0] - x, q.at[1] - z) < 60, `${m} 場所 ${Math.hypot(q.at[0] - x, q.at[1] - z).toFixed(0)}`); assert.ok(Math.abs(top - h) < h * 0.09 + 3, `${m} 高さ ${top.toFixed(0)} / ${h}`); } }
});
test('データの建物: 目印と重なる物だけ、どけるか低くする', async () => {
  for (const id of IDS) { use(id); let out = 0; for (const m of MARKS[id]) for (const c of m.cut || []) { const n = Math.floor(c.x / 48), t = Math.floor(c.z / 52); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const q = await ST[id].chunk(n + i, t + j); if (q) { const k = cutHouses(id, q.b); out += q.b.length - k.length; for (const b of k) assert.ok(b.h <= q.b.find((o) => o.rings === b.rings).h); } } if (c.trim) assert.ok(keepHeight(id, c.x, c.z, 900, 0) <= c.trim); } assert.ok(out > 8, id + out); assert.equal(keepHeight(id, 123, 9999, 40), 40); }
});
test('当たり判定: 目印の中には入れず、門の下と、鳥居の間は通れる', () => {
  const hit = (id, x, z, y) => markForms(id).some((f) => { if (y < f.y0 || y > f.y1) return false; const r = f.rings[0]; let s = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) s = !s; return s; });
  use('tokyo'); const T = Object.fromEntries(MARKS.tokyo.map((m) => [m.id, m])); for (const m of ['station', 'diet', 'budokan', 'hondo', 'dome', 'tower']) assert.ok(hit('tokyo', ...T[m].at, BEND.high(...T[m].at) + 2.5), m); for (const m of ['kaminarimon', 'hozomon', 'torii']) assert.ok(!hit('tokyo', ...T[m].at, BEND.high(...T[m].at) + 1.6), m);
  use('newyork'); const N = Object.fromEntries(MARKS.newyork.map((m) => [m.id, m])); assert.ok(hit('newyork', ...N.liberty.at, BEND.high(...N.liberty.at) + 2)); assert.ok(!hit('newyork', ...N.arch.at, BEND.high(...N.arch.at) + 1.6));
});
test('タイムズスクエア: 塔に光る画面が付いていて、絵は街の表にある', async () => { use('newyork'); const all = markArts('newyork'), a = all.filter(([k]) => /^(screen|bb)/.test(k)); assert.ok(a.length >= 8, String(a.length)); assert.ok(all.every((q) => q.slice(1, 6).every(Number.isFinite))); for (const [k, x, y, z, w, h] of a) { assert.match(k, /^(screen[01]|bb[0-3])$/); assert.ok([x, y, z, w, h].every(Number.isFinite) && w > 2 && h > 1.5 && y > 3); } assert.equal(farMarks('newyork', SH.newyork).length, MARKS.newyork.length); });
test('橋: 路面は塔より低く水より高い。とても短い切れ端は、針のようにのびない', async () => {
  for (const id of IDS) { use(id); for (const m of MARKS[id].filter((q) => q.deck)) { const u = Math.cos(m.yaw / 57.29578), v = -Math.sin(m.yaw / 57.29578), H = []; for (const s of [0, ...m.towers]) { const x = m.at[0] + u * s, z = m.at[1] + v * s; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const d of ((await ST[id].chunk(Math.floor(x / 48) + i, Math.floor(z / 52) + j))?.d || []).map(deckOf)) if (d.kind === 'road' && Math.hypot(d.x - x, d.z - z) < 24) H.push(d.h0); } assert.ok(H.length > 4, m.id); assert.ok(Math.min(...H) > 18 && Math.max(...H) < m.top - 20, `${m.id} ${Math.min(...H)}〜${Math.max(...H)}`); } }
  for (const [r, h] of [[[0, 0, 0, 0], [40, 41]], [[0, 0, 0.1, 0], [40, 44]]]) { const d = deckOf(['road', 7, 3, r, h]); assert.equal(d.h0, d.h1); } const d = deckOf(['road', 7, 3, [0, 0, 20, 0], [40, 41]]); assert.deepEqual([d.h0, d.h1], [40, 41]);
});
test('描く側: 近づいたら細かい形を頼み、届いたら取りかえ、離れたら捨てる', () => {
  let live = 0; const scene = { add() { live++; }, remove() { live--; } }, surface = { mesh: () => ({ visible: true, geometry: { dispose() {} } }) }, asked = [], L = createLandmarks(scene, surface, (i) => asked.push(i)); L.show([{ x: 0, z: 0, near: 200, seen: 1000, pack: {} }, { x: 5000, z: 0, near: 200, seen: 1e9, pack: null }], [1]); assert.deepEqual(L.arts, [1]); assert.equal(live, 1);
  L.update(500, 0); assert.deepEqual(asked, []); assert.ok(L.list[0].far.visible); L.update(1500, 0); assert.ok(!L.list[0].far.visible); L.update(100, 0); assert.deepEqual(asked, [0]); assert.ok(L.list[0].far.visible); L.add(0, {}); L.update(100, 0); assert.ok(L.list[0].close.visible && !L.list[0].far.visible); L.update(260, 0); assert.ok(!L.list[0].close.visible && L.list[0].far.visible); L.update(400, 0); assert.equal(L.list[0].close, null); L.clear(); assert.equal(live, 0); assert.deepEqual(L.arts, []);
});
