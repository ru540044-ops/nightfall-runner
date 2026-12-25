// 駅: ホームの場所と形・停車する駅・入口・改札の部屋・待つ人・案内の文
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { createCrowd } from '../../openworld/src/life/crowd.js';
import { createPlatformCrowd, doorsOf, floorOf, inHole } from '../../openworld/src/life/platform-crowd.js';
import { createRailLines } from '../../openworld/src/life/rail-line.js';
import { createReact } from '../../openworld/src/life/react.js';
import { VOICE, timeText } from '../../openworld/src/play/rail/voice.js';
import { LANDS } from '../../openworld/src/world/lands.js';
import { createRealSolids } from '../../openworld/src/world/real/solid.js';
import { createStore } from '../../openworld/src/world/real/store.js';
import { BEND } from '../../openworld/src/world/bend.js';
import { buildRoom } from '../../openworld/src/world/home/build.js';
import { gateForm, gatesOf } from '../../openworld/src/world/real/gate.js';
import { createPlatformIndex } from '../../openworld/src/world/real/platform-index.js';
import { EDGE, EVERY, boardsOf, exitOf, layPlatforms, locate, onDeck, platformsOf, spot } from '../../openworld/src/world/real/platform.js';
import { createSolids } from '../../openworld/src/world/solids.js';
import { STATION_ROOMS } from '../../openworld/src/world/station/plans.js';

const CITY = new URL('../../external/nightfall-html/release/city/', import.meta.url).pathname, KEEP = {}, load = (id) => (KEEP[id] ||= JSON.parse(gunzipSync(readFileSync(`${CITY}${id}/rail.bin`)).toString())), IDS = ['tokyo', 'newyork'];
const open = async (u) => { const b = readFileSync(u); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), json: async () => JSON.parse(b.toString()) }; }; for (const id of IDS) await createStore(CITY, id, open).open();   // 土地の高さを読む
const lay = (id) => { BEND.use(id); return layPlatforms(id, load(id)); };

test('ホームの表: 数・長さ・幅・名前がそろっている', () => {
  for (const id of IDS) { const L = lay(id), names = new Set(load(id).stations.map((s) => s[0])); assert.ok(L.length > 90, id); for (const p of L) { assert.ok(p.len >= 32 && p.len < 400, `${p.name} ${p.len}`); assert.ok(names.has(p.name), p.name); assert.ok(p.pts.every((q) => q.w >= 0.9 && q.w < 7), p.name); assert.ok(p.n < 7 || p.stair >= -1); } }
});
test('ホームの上の点は、もとの場所にもどる。線路の側はマイナス', () => {
  for (const id of IDS) for (const p of lay(id).filter((_, i) => i % 9 === 0)) for (const a of [3, p.len / 2, p.len - 3]) for (const d of [0.4, 1.2, -1]) { const o = spot(p, a, d, {}), q = locate(p, o.x, o.z, {}); assert.ok(q && Math.abs(q.d - d) < 0.12 && Math.abs(q.a - a) < 1, `${p.name} ${a} ${d} → ${q?.a} ${q?.d}`); assert.equal(onDeck(p, o.x, o.z), d > 0); }
});
test('電車は、ホームのまん中で止まり、名前もホームと同じ', () => {
  for (const id of IDS) { BEND.use(id); const data = load(id), L = lay(id), R = createRailLines(data, { high: BEND.high, plats: platformsOf(id) }); let n = 0; for (const p of L) { const q = R.loops[p.k].stops.find((s) => s.plat === p.i); if (!q) continue; n++; assert.equal(q.name, p.name); assert.ok(Math.abs(q.s - (p.s0 + p.len / 2)) < 1, p.name); } assert.ok(n > L.length * 0.95, `${id} ${n}/${L.length}`); }
});
test('次の電車: 着くまでの秒が減っていき、着いたら「停車中」', () => {
  BEND.use('tokyo'); const R = createRailLines(load('tokyo'), { high: BEND.high, plats: platformsOf('tokyo') }), i = R.loops.flatMap((L) => L.stops).find((q) => q.plat !== undefined).plat; let a = R.next(i); assert.ok(a && a.sec > 0); let here = false, bad = 0; for (let k = 0; k < 9000 && !here; k++) { R.step(0.1); const b = R.next(i); if (b.t === a.t && b.m > a.m + 0.5) bad++; a = b; here = b.here; } assert.ok(here); assert.equal(bad, 0); assert.equal(timeText({ here: true }, false, false)[0], '停車中'); assert.equal(timeText({ sec: 10 }, false, false)[0], 'まもなく'); assert.equal(timeText(null, false, true)[0], '見合わせ');
});
test('見合わせの間は、止まった電車が出ない。急ブレーキで止まる', () => {
  BEND.use('newyork'); const R = createRailLines(load('newyork'), { high: BEND.high, plats: platformsOf('newyork') }), t = R.trains.find((q) => q.stops.length > 3); for (let k = 0; k < 4000 && !(t.wait > 0); k++) R.step(0.1); assert.ok(t.wait > 0); R.hold(t.route, 60); const s = t.s; for (let k = 0; k < 500; k++) R.step(0.1); assert.equal(t.s, s); R.open(t.route); for (let k = 0; k < 400; k++) R.step(0.1); assert.ok(t.s > s + 20); t.halt = 5; const v = t.v, s1 = t.s; for (let k = 0; k < 200 && t.v > 0; k++) R.step(0.05); assert.ok(t.s - s1 < (v * v) / 5.8 + 2);
});
test('階段の口は、ホームの上にある。看板も駅ごとにある', () => {
  for (const id of IDS) for (const p of lay(id)) { const e = exitOf(p); assert.ok(e.d > 0.3 && e.d < e.w, `${p.name} ${e.d}/${e.w}`); assert.ok(e.a > 0 && e.a < p.len); if (p.n > 9) { const B = boardsOf(p); assert.ok(B.length, p.name); if (p.n > 15) assert.ok(B.some((b) => b.t === 'name') && B.some((b) => b.t === 'next'), p.name); } }
});
test('入口: 全部のホームに行ける・入口の前は建物の中でない', () => {
  for (const id of IDS) { const L = lay(id), G = gatesOf(id), on = new Set(G.flatMap((g) => g.on)); let miss = 0; for (const p of L) if (!on.has(p.i)) miss++; assert.ok(miss <= 6, `${id} 入口の無いホーム ${miss}`); for (const g of G) { assert.ok(g.on.every((i) => L[i].name === g.name), g.name); const f = gateForm(g, BEND.high); assert.ok(f.y1 > f.y0 + 3 && Math.hypot(g.front[0] - g.x, g.front[1] - g.z) > 3); } }
});
test('ホームの形: こわれた数が無く、当たり判定が床の高さ', () => {
  for (const id of IDS) { BEND.use(id); const X = createPlatformIndex(id, load(id), BEND.high); for (const p of X.list.filter((_, i) => i % 11 === 0)) { const n = Math.floor(p.x / 48), t = Math.floor(p.z / 52); const F = X.forms(n, t); assert.ok(F.length, p.name); assert.ok(F.every((f) => f.rings[0].every(Number.isFinite) && (f.thick > 0 || f.y1 > f.y0))); } }
});
test('床: 全部のホームで、どこを歩いても下に落ちない。島のまん中に、上がれない段が無い', () => {
  for (const id of IDS) {
    BEND.use(id); const X = createPlatformIndex(id, load(id), BEND.high), S = createRealSolids(() => -60, BEND.high), seen = new Set(), o = {}; for (const p of X.list) for (let j = 0; j < p.n - 1; j++) { const c = spot(p, (j + 0.5) * EVERY, 1, o), n = Math.floor(c.x / 48), t = Math.floor(c.z / 52), k = n + ',' + t; if (!seen.has(k)) { seen.add(k); S.add(k, [], X.forms(n, t)); } }
    let n = 0; const bad = []; for (const p of X.list) for (let i = 0; i < p.len * 2 - 2; i++) { const a = 0.5 + i * 0.5; /* 8 m ごとの切れ目の上も通る */ const w = spot(p, a, 0, o).w, isle = o.isle; for (const d of [0.15, w * 0.35, w * 0.7, isle ? w + 0.12 : w - 0.2]) { const q = spot(p, a, d, o), y = q.y - BEND.high(q.x, q.z), g = S.ground(q.x, q.z, y + 0.46); n++; if (Math.abs(g - y) > 0.3) bad.push(`${p.name} ${p.i} a=${a.toFixed(1)} d=${d.toFixed(2)} ${(g - y).toFixed(2)}`); } }
    assert.ok(n > 40_000); assert.ok(bad.length < n * 0.0005, `${id} ${bad.length}/${n}\n${bad.slice(0, 12).join('\n')}`);
  }
});
test('改札の部屋: 入口から、改札を通って、階段まで歩ける', () => {
  for (const k of ['jp', 'us']) {
    const L = STATION_ROOMS[k], h = buildRoom(L, L.tone, [100, 500, 200], 't' + k), S = createSolids(() => 0); S.add('h', h.solids); for (const v of h.solid.pos) assert.ok(Number.isFinite(v)); assert.ok(h.solid.pos.length / 9 < 30_000); assert.ok(L.bulbs.length <= 8); const [dx, , dz] = h.door, pts = [], seen = new Set(), q = [[0, 0]];
    while (q.length) { const [i, j] = q.pop(), key = i + ',' + j; if (seen.has(key)) continue; seen.add(key); const p = { x: dx + i * 0.2, z: dz + j * 0.2 }; if (p.x < 100 || p.x > 100 + L.w || p.z < 200 || p.z > 200 + L.d || S.push({ ...p }, 0.25, 500.45, 501.7)) continue; pts.push(p); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + c]); }
    for (const [a, x, z, t] of L.spots) { assert.ok(t); assert.ok(Math.min(99, ...pts.map((p) => Math.hypot(p.x - 100 - x, p.z - 200 - z))) < 0.6, `${k} ${a}`); }
  }
});
test('待つ人: 子どもはいない・階段の穴とふちに立たない・電車が着くと乗り降りする', () => {
  BEND.use('tokyo'); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const L = lay('tokyo'), P = L.find((p) => p.name === '秋葉原' && p.stair > 0), roads = LANDS.jp().roads, crowd = createCrowd(roads, { cap: 0, rnd, land: 'jp' }), react = createReact({ hit() {}, foe: () => ({ ok: false }) }), C = createPlatformCrowd({ crowd, react, rnd }), m = spot(P, P.len / 2, 1.5, {}), me = { x: m.x, z: m.z }, t = { id: 1, long: 201, wait: 0, halt: 0, last: 0 }; let here = false; const env = { player: { x: 1e9, z: 0, r: 0 }, cars: [], walkY: () => 0 }, run = (sec) => { for (let k = 0; k < sec * 20; k++) { crowd.step(0.05, me.x, me.z, env); C.step(0.05, me, [P], 14, () => ({ t, here, sec: 30 })); if (here) t.wait -= 0.05; } };
  run(3); assert.ok(C.count >= 9, C.count); for (const p of C.men) { assert.ok(!p.kind.startsWith('kid')); const q = locate(P, p.x, p.z, {}); assert.ok(q.d > 0.9 && q.d < q.w, `${q.d}`); assert.ok(!inHole(P, q.a, q.d, q.w)); assert.ok(Math.abs(p.y - floorOf(P, q.a, q.d)) < 0.05); } assert.ok(doorsOf(P, 201).length > 20);
  here = true; t.wait = 20; let inn = 0, out = 0; for (let k = 0; k < 18; k++) { run(0.5); inn = Math.max(inn, C.men.filter((p) => p.st.mode === 'in').length); out = Math.max(out, C.men.filter((p) => p.st.mode === 'out').length); } assert.ok(inn > 1 && out > 1, `${inn} ${out}`); for (const p of C.men) { const q = locate(P, p.x, p.z, {}); assert.ok(q.d > 0, '線路の側にいる'); } C.lost(); assert.equal(crowd.list.length, 0);
});
test('案内の文: 会社の名前は出ない', () => {
  const q = { no: 3, route: '山手線', way: '東京', name: '秋葉原' }; for (const k of ['jp', 'us']) for (const f of Object.values(VOICE[k])) { const s = typeof f === 'function' ? f(q) : f; assert.ok(s.length > 5 && !/undefined|JR|東京メトロ|都営|MTA/.test(s), s); } void EDGE; void EVERY;
});
