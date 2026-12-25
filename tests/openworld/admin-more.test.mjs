// 管理者 2: 自分の力・街で起こす事・CMD を探す・時間と雪・いつでも開く店
import test from 'node:test';
import assert from 'node:assert/strict';
import { COMMANDS, GROUPS, parse, run, search, usable } from '../../openworld/src/admin/commands.js';
import { MORE, YOMI } from '../../openworld/src/admin/commands-more.js';
import { LONG, TRAIN, festivalPlan, paradePath, streetNear } from '../../openworld/src/admin/event-rules.js';
import { remember } from '../../openworld/src/admin/panel.js';
import { heading } from '../../openworld/src/admin/power.js';
import { SHOW, rope } from '../../openworld/src/admin/shapes.js';
import { bustle, createClock } from '../../openworld/src/core/clock.js';
import { createPolice } from '../../openworld/src/life/police.js';
import { createSolids } from '../../openworld/src/world/solids.js';
import { SHOP, isOpen } from '../../openworld/src/play/shops.js';
import { fill } from '../../openworld/src/play/wallet.js';
import { createWalker } from '../../openworld/src/player/walker.js';
import { KINDS, shapeOf } from '../../openworld/src/render/shower.js';
import { ALWAYS } from '../../openworld/src/world/always.js';
import { civicOpen } from '../../openworld/src/world/civic/sites.js';
import { funOpen } from '../../openworld/src/world/fun/sites.js';
import { createKit } from '../../openworld/src/world/home/kit.js';
import { createMesher } from '../../openworld/src/world/jp/mesh.js';
import { LANDS } from '../../openworld/src/world/lands.js';

const spy = () => new Proxy({ calls: [] }, { get: (o, k) => (k === 'calls' ? o.calls : k === 'places' ? () => ['駅前'] : k === 'carName' ? (n) => n : (...a) => { o.calls.push([k, ...a]); return 'ok'; }) });
const flat = { push: () => false, ground: () => 0, ceiling: () => 1e9 };

test('CMD は 60 個以上。全部に読み方があり、組は決まった名前だけ', () => { const n = Object.keys(COMMANDS); assert.ok(n.length >= 60, String(n.length)); for (const k of n) { assert.ok(GROUPS.includes(COMMANDS[k].g), k); assert.ok(YOMI[k], `${k} の読み方`); } for (const g of GROUPS) assert.ok(usable('creator', g).length, g); });
test('新しいコマンド: 変な入力と、階級の足りない人は断る', async () => {
  const A = spy(), C = { tier: 'creator', link: {}, A }; for (const s of ['/fly', '/fly yes', '/size 9', '/size 0', '/gravity -1', '/firework bomb', '/firework __proto__', '/time 61', '/paint', '/paint constructor', '/boost 9', '/fans 0', '/fans 1.5', '/snow 1', '/ui maybe', '/freeze']) { const r = await run(s, C); assert.equal(r.ok, false, s); assert.ok(r.text.length > 2, s); } assert.equal(A.calls.length, 0);
  for (const k of Object.keys(MORE)) { const q = MORE[k].quick[0][1], r = await run(`/${k} ${q}`, { tier: null, link: {}, A }); assert.equal(r.ok, false, k); } assert.equal(A.calls.length, 0); assert.equal((await run('/ufo', { tier: 'petit', link: {}, A })).ok, false); assert.equal((await run('/confetti', { tier: 'petit', link: {}, A })).ok, true);
});
test('探す: 名前・日本語・ひらがなで見つかり、使えない物は出ない', () => { const A = spy(), has = (t, n, tier = 'creator') => search(tier, t, A).some(([k]) => k === n); assert.ok(has('花火', 'firework')); assert.ok(has('はなび', 'firework')); assert.ok(has('/fire', 'firework')); assert.ok(has('そら', 'fly')); assert.ok(has('ゆき', 'snow') || has('雪', 'snow')); assert.ok(!has('UFO', 'ufo', 'petit')); assert.equal(search('creator', 'ぬるぽがっ', A).length, 0); assert.equal(search(null, '花火', A).length, 0); });
test('最近使った物: 新しい順・同じ物は 1 つ・8 個まで', () => { const L = []; for (let i = 0; i < 12; i++) remember(L, '/hour ' + (i % 10)); assert.equal(L.length, 8); assert.equal(L[0], '/hour 1'); assert.equal(new Set(L).size, 8); assert.equal(parse(L[0]).name, 'hour'); });
test('飛ぶ向き: 見ている方へ。少し下を見ただけなら水平', () => { const near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, `${a} ${b}`)); near(heading(0, 0, 0, 1, 0), [0, 0, -1]); near(heading(Math.PI / 2, 0, 0, 1, 0), [-1, 0, 0]); near(heading(0, -0.2, 0, 1, 0), [0, 0, -1]); assert.ok(heading(0, -0.9, 0, 1, 0)[1] < -0.5); assert.ok(heading(0, 0.9, 0, 1, 0)[1] > 0.5); near(heading(0, 0, 0, 0, 1), [0, 1, 0]); for (let i = 0; i < 40; i++) { const h = heading(i, Math.sin(i) * 1.5, Math.cos(i), Math.sin(i * 2), (i % 3) - 1); assert.ok(Math.hypot(...h) <= 1.000001 && h.every(Number.isFinite)); } });
test('体の大きさ・重力・壁ぬけ・丈夫さ', () => {
  const go = (o, sec = 2, f = () => {}) => { const p = Object.assign(createWalker(o.solids || flat, [0, 0, 0, 0]), o.set), top = { y: 0 }; for (let t = 0; t < sec; t += 1 / 60) { p.step(1 / 60, o.mx ?? 0, o.mz ?? 1, !!o.run, o.jump && t < 0.02); top.y = Math.max(top.y, p.y); f(p); } return Object.assign(p, { top: top.y }); };
  assert.ok(go({ set: { size: 4 } }).z > go({}).z * 1.7); assert.ok(go({ set: { size: 0.4 } }).z < go({}).z); assert.ok(go({ jump: true, mz: 0, set: { grav: 0.17 } }, 5).top > go({ jump: true, mz: 0 }).top * 4);
  const wall = { ...flat, push: (q, r, a, b, hit) => { if (q.z > 1) { q.z = 1; hit[0] = 0; hit[1] = -1; hit[2] = 1; return true; } return false; } }; assert.ok(go({ solids: wall }).z <= 1); assert.ok(go({ solids: wall, set: { ghost: true } }).z > 2);
  const drop = (tough) => { const p = createWalker(flat, [0, 30, 0, 0]); p.on = false; p.tough = tough; let hurt = false; for (let t = 0; t < 4; t += 1 / 60) { p.step(1 / 60, 0, 0, false, false); if (p.act === 'down') hurt = true; } assert.equal(p.y, 0); return hurt; }; assert.equal(drop(false), true); assert.equal(drop(true), false);
});
test('時間の速さ・止まった時計・雪', () => {
  const run2 = (rate) => { const c = createClock({ hour: 10, rnd: () => 0.5 }); c.rate = rate; for (let i = 0; i < 600; i++) c.step(0.1); return c.hour - 10; }; assert.ok(Math.abs(run2(1) - 0.5) < 0.01); assert.ok(Math.abs(run2(10) - 5) < 0.05); assert.equal(run2(0), 0); const long = createClock({ hour: 10, rnd: () => 0.5 }); long.rate = 60; for (let i = 0; i < 60; i++) long.step(1); assert.ok(long.hour >= 0 && long.hour < 24 && long.day === 2, `${long.hour} ${long.day}`);
  const c = createClock({ hour: 10, rnd: () => 0.5 }); c.snow = true; assert.equal(c.name, '雪'); assert.equal(c.weather, 'cloudy'); for (let i = 0; i < 9000; i++) c.step(0.1); assert.equal(c.w.snow, 1); assert.equal(c.name, '雪'); assert.ok(c.w.rain < 0.01); c.set('rain'); assert.equal(c.snow, false); assert.equal(c.name, '雨'); c.snow = false; for (let i = 0; i < 600; i++) c.step(0.1); assert.equal(c.w.snow, 0); assert.ok(bustle(12) > 0);
});
test('店をいつでも開ける: オンの間だけ、夜中も開く', () => { assert.equal(ALWAYS.on, false); const shut = () => [...Object.keys(SHOP).map((k) => isOpen(k, 4.5)), funOpen('bowl', 5), civicOpen('post', 3)]; const a = shut(); assert.ok(a.filter((v) => !v).length > 4, String(a)); ALWAYS.on = true; try { assert.ok(shut().every(Boolean)); } finally { ALWAYS.on = false; } assert.deepEqual(shut(), a); });
test('花火の形: 長さはおよそ 1・数は決めたとおり', () => { for (const k of KINDS) { const L = shapeOf(k, 90, () => 0.5); assert.equal(L.length, 90); for (const [x, y, z] of L) { const d = Math.hypot(x, y, z); assert.ok(Number.isFinite(d) && d < 1.35, `${k} ${d}`); } } });
test('お祭りとパレード: 広い道の上だけ。屋台は車道の端・まん中は空く', () => {
  for (const name of ['jp', 'us']) { const R = LANDS[name]().roads; let n = 0; for (const [x, z] of [[0, 0], [300, 200], [-400, 350], [700, -300]]) {
    const S = streetNear(R, x, z); if (!S) continue; n++; assert.ok(S.w >= 2); const [u, v] = S.of(...S.at(31, -2)); assert.ok(Math.abs(u - 31) < 1e-6 && Math.abs(v + 2) < 1e-6); const Q = festivalPlan(S); assert.ok(Q.stalls.length >= 14 && Q.ropes.length >= 5, `${name} ${Q.stalls.length}`); for (const q of Q.stalls) { const [, w] = S.of(q.x, q.z); assert.ok(Math.abs(w) < S.half && Math.abs(w) > S.half - 1.6); } for (const q of Q.solids) assert.ok(Number.isFinite(q)); assert.equal(Q.solids.length % 6, 0); assert.equal(Q.lamps.length % 6, 0);
    const [a, b] = paradePath(R, S); assert.ok(b - a > 40, `${name} ${a} ${b}`); assert.ok(b - a < 200); } assert.ok(n >= 2, name); }
  assert.ok(TRAIN.length > 24 && TRAIN.every(([s]) => s <= LONG)); assert.ok(TRAIN.filter((q) => q[2].startsWith('float')).length === 3);
});
test('街で起こす事の形は、こわれていない', () => { for (const [n, f] of [...Object.entries(SHOW), ['rope jp', rope(7, true)], ['rope us', rope(7, false)]]) { const M = createMesher(0, 0); M.at(0, 0, 0, 0); f(createKit(M, M, { wood: 0x6a4830, dark: 0x1c1f24 }, () => 0.5)); const P = M.done().pos; assert.ok(P.length > 60 && P.every(Number.isFinite), n); } });
test('姿を消すと、警察は見失う。見えている間は、逃げ切れない', () => {
  const land = LANDS.jp(), go = (hid) => { const so = createSolids(land.floor), p = createPolice(land, so, { rnd: () => 0.4 }), me = { x: land.start[0], y: 0, z: land.start[2], v: 0, car: false, hid: false }; p.report(2, 0.1); for (let t = 0; t < 60; t += 1 / 30) { if (p.units.some((u) => u.see)) me.hid = hid; const e = p.step(1 / 30, me); if (e && e !== 'chase') return e; } return null; };
  assert.equal(go(false), 'busted'); assert.equal(go(true), 'lost');
});
test('お気に入りの保存: 前のセーブにも足せて、こわれた中身は捨てる', () => { const go = (cmd) => fill({ homes: [], ...(cmd === undefined ? {} : { cmd }) }).cmd; assert.deepEqual(go(), { fav: [], last: [] }); assert.deepEqual(go({ fav: ['fly', 3, null], last: 'x' }), { fav: ['fly'], last: [] }); assert.deepEqual(go(5), { fav: [], last: [] }); assert.notEqual(go().fav, go().fav); });
