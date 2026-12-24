// 管理者: 階級の表・コマンド・オンラインの窓口・服の形
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COMMANDS, GROUPS, banOf, parse, run, usable } from '../../openworld/src/admin/commands.js';
import { apiOf, createLink, safeApi } from '../../openworld/src/admin/link.js';
import { DRESS, NAMES, TIERS, bodyOf, formal, partsOf, rankOf } from '../../openworld/src/admin/tiers.js';
import { measure } from '../../openworld/src/admin/body.js';
import { dressOf } from '../../openworld/src/admin/dress.js';
import { MODELS } from '../../openworld/src/cars/models.js';
import { NEW_CARS, RENT, USED } from '../../openworld/src/play/data.js';
import { createDrive } from '../../openworld/src/player/drive.js';
import * as server from '../../backend/shared/tiers.js';

const memo = (v) => ({ v, getItem() { return this.v; }, setItem(k, x) { this.v = x; } }), ID = JSON.stringify({ id: 'p1', token: 't1' }), reply = (d, status = 200) => async () => ({ status, json: async () => d });
const spy = () => new Proxy({ calls: [] }, { get: (o, k) => (k === 'calls' ? o.calls : k === 'places' ? () => ['駅前'] : k === 'carName' ? (n) => n : (...a) => { o.calls.push([k, ...a]); return 'ok'; }) });

test('階級の並びと名前は、サーバーと同じ', () => { const list = server.TIERS.map((t) => (typeof t === 'string' ? t : t.id)); assert.deepEqual(TIERS, list); for (const t of TIERS) { assert.ok(DRESS[t] && NAMES[t] && bodyOf(t).length === 3); } assert.equal(rankOf(null), 0); assert.equal(rankOf('nobody'), 0); assert.equal(partsOf('creator').length, 9); assert.equal(formal('manA'), 'suit'); assert.equal(formal('ladyB'), 'ladyB'); });
test('階級のない人は、何も実行できない', async () => { const A = spy(); for (const n of Object.keys(COMMANDS)) { const r = await run(`/${n} 1`, { tier: null, link: {}, A }); assert.equal(r.ok, false); } assert.equal(A.calls.length, 0); });
test('階級が足りないコマンドは断る・足りれば動く', async () => { const A = spy(), link = { id: 'p1' }; assert.equal((await run('/yen 100', { tier: 'full', link, A })).ok, false); assert.equal(A.calls.length, 0); assert.equal((await run('/yen 100', { tier: 'head', link, A })).ok, true); assert.deepEqual(A.calls, [['yen', 100, false]]); assert.ok(usable('petit').length >= 6); assert.equal(usable('creator').length, Object.keys(COMMANDS).length); for (let i = 1; i < 9; i++) assert.ok(usable(TIERS[i]).length >= usable(TIERS[i - 1]).length); });
test('ボタンは全部、正しい引数になっている', async () => { const A = spy(); for (const [n, c] of Object.entries(COMMANDS)) { assert.ok(GROUPS.includes(c.g) && c.min >= 1 && c.min <= 9 && c.use.startsWith('/' + n)); for (const [, a] of (typeof c.quick === 'function' ? c.quick(A) : c.quick) || []) { const r = await run(`/${n} ${a}`, { tier: 'creator', link: {}, A }); assert.ok(r.ok, `/${n} ${a}: ${r.text}`); } } });
test('変な入力は、使い方を返す', async () => { const A = spy(), C = { tier: 'creator', link: {}, A }; for (const s of ['/hour 25', '/hour abc', '/yen -5', '/yen 1e9', '/speed 99', '/car ufo', '/car __proto__', '/weather constructor', '/land fr', '/tp 1', '/wanted 0', '/day 0', '/safe', '/who', '/unban a b']) { const r = await run(s, C); assert.equal(r.ok, false, s); assert.match(r.text, /使い方/); } for (const s of ['hour 3', '/', '/nope', '/constructor', '/__proto__']) assert.equal((await run(s, C)).ok, false, s); assert.equal(A.calls.length, 0); assert.equal(parse('／help').name, 'help'); });
test('BAN はサーバーへ送るだけ（決めるのはサーバー）', async () => { const sent = [], link = { id: 'p1', cmd: async (b) => { sent.push(b); return { ok: false, message: '自分より上の人です' }; } }; const r = await run('/ban abc123 spam 7', { tier: 'head', link, A: {} }); assert.equal(r.text, '自分より上の人です'); assert.deepEqual(sent, [{ cmd: 'ban', target: 'abc123', reason: 'spam', days: 7 }]); assert.ok(banOf(['x', 'zzz']).error); assert.ok(banOf([]).error); assert.equal(banOf(['x', 'perm']).days, 'perm'); });
test('オンライン: 階級はサーバーの返事だけで決まる', async () => {
  const L = createLink({ api: Promise.resolve('https://a.example'), fetchFn: reply({ ok: true, now: 1, tier: 'grand', ban: null }), storage: memo(ID) }); await L.ask(); assert.equal(L.tier, 'grand'); assert.equal(L.state, 'on');
  const B = createLink({ api: 'https://a.example', fetchFn: reply({ ok: true, now: 1, tier: 'grand', ban: { until: null } }), storage: memo(ID) }); await B.ask(); assert.equal(B.tier, null); assert.equal(B.state, 'ban');
  const N = createLink({ api: 'https://a.example', fetchFn: () => { throw new Error('呼ばない'); }, storage: memo(null) }); await N.ask(); assert.equal(N.state, 'none'); assert.equal(N.tier, null);
  const O = createLink({ api: 'https://a.example', fetchFn: async () => { throw new Error('切れた'); }, storage: memo(ID) }); await O.ask(); assert.equal(O.state, 'off'); assert.equal(O.tier, null); assert.equal(createLink({ api: '', fetchFn: null, storage: memo('こわれた') }).joined, false);
  let body; const J = createLink({ api: 'https://a.example', fetchFn: async (u, o) => { if (u.endsWith('register')) { body = o; return { status: 200, json: async () => ({ ok: true, id: 'n1', token: 'x' }) }; } return { status: 200, json: async () => ({ ok: true, now: 1, tier: null, ban: null }) }; }, storage: memo(null) }); await J.join(); assert.equal(J.id, 'n1'); assert.equal(body.body, '{}'); assert.equal(J.tier, null);
});
test('接続先は https だけ。URL での変更は手元だけ', () => { assert.equal(safeApi('http://evil.example'), ''); assert.equal(safeApi('javascript:1'), ''); assert.equal(apiOf({ api: 'https://a.example/x' }, '?nrapi=https://evil.example', 'game.example'), 'https://a.example'); assert.equal(apiOf({ api: 'https://a.example' }, '?nrapi=http://127.0.0.1:9', '127.0.0.1'), 'http://127.0.0.1:9'); });
test('管理者の車は、店では売っていない', () => { assert.ok(MODELS.royal.speed > Math.max(...Object.entries(MODELS).filter(([k]) => k !== 'royal' && k !== 'train').map(([, m]) => m.speed || 0))); for (const L of [NEW_CARS.jp, NEW_CARS.us, USED.map((q) => q[0]), RENT.jp.map((q) => q[0]), RENT.us.map((q) => q[0])]) assert.ok(!L.includes('royal')); });
test('服は、男の人にも女の人にも作れる（形がこわれない・軽い）', () => {
  const dir = new URL('../../openworld/public/people/', import.meta.url), info = JSON.parse(readFileSync(new URL('people.json', dir))); for (const kind of ['suit', 'ladyA', 'casual', 'sporty']) {
    const k = info.kinds[kind], b = readFileSync(new URL(kind + '.bin', dir)), buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); let o = 0; const take = (T, n) => { const a = new T(buf, o, n), q = a.byteLength; o += q + ((4 - (q % 4)) % 4); return a; }, v = take(Int16Array, k.n * 3); take(Uint16Array, k.n * 2); for (const t of k.tris) take(Uint16Array, t * 3); take(Int8Array, k.n * 4); const j = take(Uint8Array, k.n * 4), B = measure(Float32Array.from(v, (q) => (q / 32767) * k.ext), j, k);
    let last = 0; for (const t of TIERS) { const g = dressOf(t, B), n = g.pos.length / 3; assert.ok(g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite), `${kind} ${t}`); assert.ok(n < 65536 && g.idx.length / 3 < 26000, `${kind} ${t} ${g.idx.length / 3}`); assert.ok(g.idx.length > last); last = g.idx.length; assert.ok(g.hard <= g.idx.length && g.hard > 0); for (let i = 0; i < n; i++) assert.ok(Math.abs(g.pos[i * 3]) < 0.6 && g.pos[i * 3 + 1] > 0.1 && g.pos[i * 3 + 1] < k.h + 0.2 && g.bone[i * 4] <= 7); }
  }
});
test('いちばん速い車でも、うすい壁をすり抜けない', () => {
  const wall = { push(q, r, y0, y1, hit) { const d = q.z - 100; if (Math.abs(d) >= r + 0.05) return false; const n = d < 0 ? -1 : 1; q.z = 100 + n * (r + 0.05); hit[0] = 0; hit[1] = n; hit[2] = 1; return true; }, ground: () => 0 }, step = createDrive(wall);
  for (const dt of [1 / 60, 1 / 30, 1 / 20]) for (let z0 = 0; z0 < 6; z0 += 0.5) { const c = { model: MODELS.royal, x: 0, y: 0, z: 60 + z0, yaw: 0, vx: 0, vz: 111, steer: 0, roll: 0 }; let crash = 0; for (let t = 0; t < 1.5; t += dt) { step(c, { gas: 1, brake: 0, x: 0, hand: false }, dt); crash = Math.max(crash, c.crash); } assert.ok(c.z < 100 && crash > 20, `dt ${dt} z ${c.z}`); }
});
