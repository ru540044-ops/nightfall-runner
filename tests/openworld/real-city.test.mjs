// 本物の街（東京・ニューヨーク）: データが読める・形が正しい・当たり判定・重さ
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const CITY = fileURLToPath(new URL('../../external/nightfall-html/release/city/', import.meta.url));
globalThis.fetch = async (u) => { try { const b = readFileSync(u); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), json: async () => JSON.parse(b) }; } catch { return { ok: false, status: 404 }; } };
const { readCell } = await import('../../openworld/src/world/real/cell.js'), { createReal } = await import('../../openworld/src/world/real/build.js'), { area } = await import('../../openworld/src/world/real/poly.js'), { local, BOUNDS } = await import('../../openworld/src/world/real/geo.js');
const { createRealSolids } = await import('../../openworld/src/world/real/solid.js'), { FLOOR, NW, ND, STEP } = await import('../../openworld/src/world/real/ground.js'), { BEND } = await import('../../openworld/src/world/bend.js'), { createJp } = await import('../../openworld/src/world/jp/index.js'), { createUs } = await import('../../openworld/src/world/us/index.js');
const IDS = ['tokyo', 'newyork'], SRC = { tokyo: createReal('tokyo', CITY, createJp().shapes), newyork: createReal('newyork', CITY, createUs().shapes) }, SPOT = { tokyo: [[139.7005, 35.6595], [139.7655, 35.6812], [139.7965, 35.7112], [139.7313, 35.6605]], newyork: [[-73.9855, 40.758], [-74.0095, 40.7065], [-73.9665, 40.7805], [-73.9965, 40.7061]] };
const at = (id, p) => { const [x, z] = local(id, ...p); return [Math.floor(x / 48), Math.floor(z / 52), x, z]; };

test('データ: 一覧のマスが全部あり、最後まで読めて、輪の向きと高さが正しい', () => {
  for (const id of IDS) {
    const I = JSON.parse(readFileSync(CITY + id + '/index.json')), files = new Set(readdirSync(CITY + id)); assert.ok(I.cells.length > 400, id); let houses = 0, all = 0; for (const c of I.cells) assert.ok(files.has(c.replace(',', '_') + '.bin'), c);
    for (let k = 0; k < I.cells.length; k += 23) { const [i, j] = I.cells[k].split(',').map(Number), b = gunzipSync(readFileSync(`${CITY}${id}/${i}_${j}.bin`)), C = readCell(b, i * 480, j * 520); assert.equal(C.end, b.length, I.cells[k]); for (const q of C) { for (const [kind, ...r] of q.g) { assert.ok(kind, '地面の種類'); assert.ok(area(r[0]) > -3, '外側は左回り'); } for (const h of q.b) { all++; if (area(h.rings[0]) > 0) houses++; assert.ok(h.h >= h.y0 && h.h < 700 && h.low <= h.h + 0.01, JSON.stringify([h.h, h.low, h.y0])); } for (const d of q.d) for (const h of d[4]) assert.ok(h > -40 && h < 260, '高架の高さ ' + h); } }
    assert.ok(all > 5000 && houses === all, `${id} ${houses}/${all}`); assert.deepEqual(Object.values(BOUNDS[id]), [I.bounds[0], I.bounds[1], I.bounds[2], I.bounds[3]].map(Number));
  }
});
test('データの大きさ: 1 マス 70 KB・全部で 36 MB まで。出典の文がある', () => { let sum = 0; for (const id of IDS) for (const f of readdirSync(CITY + id)) { const n = statSync(CITY + id + '/' + f).size; sum += n; if (/^-?\d+_-?\d+\.bin$/.test(f)) assert.ok(n < 70000, `${id}/${f} ${n}`); } assert.ok(sum < 36e6, String(sum)); const t = readFileSync(CITY + 'LICENSE.txt', 'utf8'); for (const w of ['OpenStreetMap', 'ODbL', 'PLATEAU']) assert.ok(t.includes(w)); });
/** 壊れた点・裏返しの面を数える */
const check = (g, turn = true) => { let bad = 0, back = 0; for (const v of g.pos) if (!Number.isFinite(v)) bad++; if (turn) for (let i = 0; i < g.idx.length; i += 3) { const [a, b, c] = [g.idx[i], g.idx[i + 1], g.idx[i + 2]], p = (k, d) => g.pos[k * 3 + d], u = [0, 1, 2].map((d) => p(b, d) - p(a, d)), v = [0, 1, 2].map((d) => p(c, d) - p(a, d)), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[0] * g.nor[a * 4] + n[1] * g.nor[a * 4 + 1] + n[2] * g.nor[a * 4 + 2] < -1) back++; } return [bad, back]; };
test('区画: 壊れた点と裏返しの面が無く、三角は 4 万まで。看板は街の表にある絵だけ', async () => {
  for (const id of IDS) for (const p of SPOT[id]) { const [n, t] = at(id, p), c = await SRC[id].near(n, t); assert.ok(c.solid, id + p); const [bad, back] = check(c.solid); assert.equal(bad, 0); assert.ok(back <= c.solid.tris * 0.004, `${id} ${p} 裏 ${back}`); assert.ok(c.solid.tris < 40000); assert.equal(c.solid.pos.length / 3, c.solid.ext.length / 4); assert.equal(c.raster.length, NW * ND); for (const s of c.arts) assert.match(s[0], /^(h\d+|v\d+|screen[01]|w\d)$/); if (c.leaf) assert.equal(check(c.leaf, false)[0], 0); }
});
test('遠くの束: 16 区画の切れ目があり、近い所より軽い。にぎやかな所は大きな画面が残る', async () => {
  const [n, t] = at('newyork', SPOT.newyork[0]), f = await SRC.newyork.far(Math.floor(n / 4), Math.floor(t / 4)); assert.equal(f.cuts[0].length, 17); assert.ok(!f.leaf || f.cuts[1].length === 17); assert.equal(check(f.solid)[0], 0); assert.ok(f.solid.tris < 30000); let big = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) big += (await SRC.newyork.far(Math.floor(n / 4) + a, Math.floor(t / 4) + b)).arts.length; assert.ok(big > 25, '画面 ' + big);
  const s = await SRC.tokyo.horizon(7000); assert.ok(s.box.n > 6900 && s.box.n <= 7000, '目印の所の箱だけ、どける'); assert.equal(s.box.tint.length, s.box.n * 4); for (const v of s.pos) assert.ok(Number.isFinite(v));
});
test('当たり判定: 建物に入れない・壁の中からは出される・視線がさえぎられる・道には立てる', async () => {
  for (const id of IDS) {
    BEND.use(id); const [n, t] = at(id, SPOT[id][0]), R = new Map(), S = createRealSolids((x, z) => { const a = Math.floor(x / 48), b = Math.floor(z / 52), r = R.get(a + ',' + b); return r ? FLOOR[r[Math.floor((z - b * 52) / STEP) * NW + Math.floor((x - a * 48) / STEP)]] : 0; }, BEND.high); let house = null, walk = 0;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const c = await SRC[id].near(n + a, t + b); S.add(c.n + ',' + c.t, c.solids, c.forms); R.set(c.n + ',' + c.t, c.raster); for (const v of c.raster) if (v === 2) walk++; if (!house) house = (await SRC[id].store.chunk(n + a, t + b)).b.find((h) => area(h.rings[0]) > 250 && h.low > 12 && h.y0 < 1); }
    assert.ok(walk > 4000, '歩道がある'); const r = house.rings[0], m = [0, 0]; for (let i = 0; i < r.length; i += 2) { m[0] += (r[i] * 2) / r.length; m[1] += (r[i + 1] * 2) / r.length; }
    const i = 0, ex = r[2] - r[0], ez = r[3] - r[1], l = Math.hypot(ex, ez), nx = ez / l, nz = -ex / l, q = { x: (r[0] + r[2]) / 2 + nx * 0.1, z: (r[1] + r[3]) / 2 + nz * 0.1 }; void i; assert.ok(S.push(q, 0.35, 0.6, 1.7), '壁に当たる'); assert.ok(S.ray(q.x + nx * 6, 1.5, q.z + nz * 6, q.x - nx * 6, 1.5, q.z - nz * 6) < 1, '視線が止まる'); assert.ok(S.ground(m[0], m[1], 900, 0.2) > 8, '屋上に立てる');
  }
});
test('店の看板: 前がとなりの建物でふさがれた物は、ほとんど無い（入れない店を作らない）', async () => {
  const { nearShop, shopOf } = await import('../../openworld/src/play/shops.js');
  for (const id of IDS) { const land = id === 'tokyo' ? 'jp' : 'us', [n, t] = at(id, SPOT[id][0]), S = createRealSolids(() => 0.14, BEND.high), arts = []; BEND.use(id); for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) { const c = await SRC[id].near(n + a, t + b); S.add(c.n + ',' + c.t, c.solids, c.forms); arts.push(...c.arts); } const L = arts.filter((s) => s[2] < 6.6 && shopOf(land, s[0])); let shut = 0; for (const s of L) { const q = { x: s[1] + Math.sin(s[6]) * 1.3, z: s[3] + Math.cos(s[6]) * 1.3 }, m = { ...q }; if ((S.push(m, 0.3, 0.6, 1.6) && Math.hypot(m.x - q.x, m.z - q.z) > 0.8) || !nearShop(land, L, m.x, m.z, 0.14)) shut++; } assert.ok(L.length > 60 && shut < L.length * 0.07, `${id} ${shut}/${L.length}`); }
});
test('つり橋の塔: 路面の所があいていて、車が通れる。海の上の高い所に柱は無い。広い川は平ら', async () => {
  const { pylonForms, TOWER } = await import('../../openworld/src/world/real/pylon.js'), { deckOf, piers } = await import('../../openworld/src/world/real/decks.js'); BEND.use('newyork'); await SRC.newyork.store.open(); let n = 0;
  for (const [x, z] of [[-1674, 8354], [-1096, 8183], [2376, 3046]]) { const c = await SRC.newyork.near(Math.floor(x / 48), Math.floor(z / 52)), q = (await SRC.newyork.store.chunk(c.n, c.t)).b.filter((b) => b.use === TOWER); assert.ok(q.length, `塔 ${x},${z}`); const g = BEND.high(x, z); assert.ok(Math.abs(g) < 3, '足もと ' + g); const S = createRealSolids(() => -3.4, BEND.high); S.add('a', c.solids, c.forms); for (const b of q) { n++; assert.ok(b.y0 > 15 && b.h - b.y0 > 25); const r = b.rings[0]; let mx = 0, mz = 0; for (let i = 0; i < r.length; i += 2) { mx += (r[i] * 2) / r.length; mz += (r[i + 1] * 2) / r.length; } const p = { x: mx, z: mz }; assert.ok(!S.push(p, 1.2, b.y0 + 1.2, b.y0 + 3), '路面があいている'); assert.ok(pylonForms(b, BEND.high).length > 3); } }
  assert.ok(n >= 3); let posts = 0, water = 0, tall = 0; for (let i = -40; i < -10; i++) for (let j = 158; j < 172; j++) { const c = await SRC.newyork.store.chunk(i, j); if (!c) continue; for (const d of c.d.map(deckOf)) if (d.rank && BEND.high(d.x, d.z) < 0.6 && (d.h0 + d.h1) / 2 > 18) { tall++; posts += piers(d, true, BEND.high).length; } if (c.g.length === 1 && c.g[0][0] === 'water') { water++; assert.ok(Math.abs(BEND.high(i * 48 + 24, j * 52 + 26)) < 1.2, `水面 ${i},${j}`); } } assert.ok(tall > 10 && !posts && water > 30, [tall, posts, water].join());
});
test('建物をつらぬく高速道路: その高さだけ、壁が無い', async () => {
  BEND.use('tokyo'); const { gapOf } = await import('../../openworld/src/world/real/pylon.js'), { deckOf } = await import('../../openworld/src/world/real/decks.js'); let n = 0; for (const [x, z] of [[-4641, 2183], [2974, 3891], [-4435, -1201]]) { const a = Math.floor(x / 48), t = Math.floor(z / 52), L = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const c = await SRC.tokyo.store.chunk(a + i, t + j); if (c) L.push(c); } const D = L.flatMap((c) => c.d.map(deckOf)), S = createRealSolids(() => 0, BEND.high); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const c = await SRC.tokyo.near(a + i, t + j); S.add(c.n + ',' + c.t, c.solids, c.forms); } for (const b of L.flatMap((c) => c.b)) { const g = gapOf(b, D); if (!g) continue; for (const d of D) if (d.kind === 'road' && d.rank && Math.hypot(d.x - x, d.z - z) < 6) { n++; const y = (d.h0 + d.h1) / 2 - BEND.high(d.x, d.z); assert.ok(!S.push({ x: d.x, z: d.z }, 0.5, y + 1.3, y + 2.4), `${x},${z}`); } } } assert.ok(n > 0);
});
