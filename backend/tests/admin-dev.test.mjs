import test from 'node:test';
import assert from 'node:assert/strict';
import { diffTune, pickTune, cleanName, loadPresets, savePreset, deletePreset, applicable } from '../admin/public/js/dev/presets.js';
import { createRing, stats } from '../admin/public/js/dev/ring.js';
import { originOf, createBridge } from '../admin/public/js/dev/bridge.js';

const SPEC = [['run', '走る', 5, 16, 0.1, 'move'], ['jump', 'ジャンプ', 4, 12, 0.1, 'move']];
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('プリセット: 差分・保存・削除・範囲に収める', () => {
  const base = { run: 9.8, jump: 7.7 }, cur = { run: 12, jump: 7.7 };
  assert.deepEqual(diffTune(cur, base, SPEC).map((d) => d.key), ['run']);
  assert.deepEqual(diffTune(base, base, SPEC), []);
  assert.deepEqual(pickTune({ run: 1, jump: 2, junk: 3, name: 'x' }, SPEC), { run: 1, jump: 2 });
  const s = mem(); assert.equal(savePreset(s, '  はや<い>  ', cur), 'はやい'); assert.equal(savePreset(s, '   ', cur), null);
  assert.deepEqual(loadPresets(s).はやい, cur); deletePreset(s, 'はやい'); assert.deepEqual(loadPresets(s), {});
  assert.deepEqual(applicable({ run: 999, jump: 'x', other: 1 }, SPEC), [['run', 16]]);
  assert.deepEqual(applicable(null, SPEC), []);
  s.setItem('nr-admin-presets', '{壊れた'); assert.deepEqual(loadPresets(s), {}); s.setItem('nr-admin-presets', '[1]'); assert.deepEqual(loadPresets(s), {});
  assert.equal(cleanName('a'.repeat(99)).length, 24);
});
test('リング: 古いものから捨てる・統計', () => {
  const r = createRing(3); [1, 2, 3, 4].forEach((v) => r.push(v)); assert.deepEqual(r.list(), [2, 3, 4]); assert.equal(r.last(), 4); r.clear(); assert.equal(r.size, 0);
  assert.deepEqual(stats([]), { min: 0, max: 0, avg: 0 }); assert.deepEqual(stats([2, 4, 6]), { min: 2, max: 6, avg: 4 });
});
test('接続先 URL: https かローカルだけ', () => {
  assert.equal(originOf('https://nightfall-runner.ru540044.workers.dev/NIGHTFALL-RUNNER.html?dev=0'), 'https://nightfall-runner.ru540044.workers.dev');
  assert.equal(originOf('http://127.0.0.1:4377/x'), 'http://127.0.0.1:4377');
  for (const bad of ['javascript:alert(1)', 'http://evil.example.com', 'data:text/html,x', 'x', '']) assert.equal(originOf(bad), '', bad);
});
test('通信: 送り先の URL と相手を確かめ、返事を待つ。他からのメッセージは無視する', async () => {
  const handlers = []; const sent = []; const frameWin = { postMessage: (m, o) => sent.push([m, o]) };
  const win = { addEventListener: (t, f) => handlers.push(f), removeEventListener: () => {} };
  const got = []; const b = createBridge({ frame: { contentWindow: frameWin }, gameUrl: 'https://g.example.com/x', win, on: { state: (s) => got.push(s), log: (m) => got.push(m) }, timeoutMs: 50 });
  const emit = (data, origin, source) => handlers.forEach((f) => f({ data, origin, source }));
  const p = b.send({ cmd: 'ping' }); assert.equal(sent[0][1], 'https://g.example.com'); assert.equal(sent[0][0].nr, 'admin');
  emit({ nr: 'admin-ack', id: 'zzz', ok: true }, 'https://g.example.com', frameWin);   // 別の id: 無視
  emit({ nr: 'admin-ack', id: sent[0][0].id, ok: true, msg: 'pong' }, 'https://evil.com', frameWin);   // 別の URL: 無視
  emit({ nr: 'admin-ack', id: sent[0][0].id, ok: true, msg: 'pong' }, 'https://g.example.com', {});   // 別のウィンドウ: 無視
  emit({ nr: 'admin-ack', id: sent[0][0].id, ok: true, msg: 'pong' }, 'https://g.example.com', frameWin);
  assert.equal((await p).msg, 'pong');
  emit({ nr: 'admin-state', fps: 60 }, 'https://g.example.com', frameWin); emit({ nr: 'admin-state', fps: 1 }, 'https://evil.com', frameWin); assert.deepEqual(got, [{ nr: 'admin-state', fps: 60 }]);
  assert.equal(b.connected, true);
  const t = await b.send({ cmd: 'ping' }); assert.equal(t.ok, false); assert.match(t.msg, /返事/);   // 返事が来ない → 失敗として返る
});
