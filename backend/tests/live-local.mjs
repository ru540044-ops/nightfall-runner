// ライブ設定・イベント・お知らせの対象指定の統合テスト（ローカルの wrangler dev。本番には触れない）
// 実行: cd backend && node tests/live-local.mjs   （本番には一切つながない）
import { spawn, execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// ローカル宛ての通信はプロキシを通さない（サンドボックス環境対策）
process.env.NO_PROXY = '127.0.0.1,localhost'; process.env.no_proxy = '127.0.0.1,localhost';
const API = 'http://127.0.0.1:8787', ADM = 'http://127.0.0.1:8788';
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' };
const PASS = 'test-pass-123';
rmSync('.state', { recursive: true, force: true });
writeFileSync('admin/.dev.vars', `ADMIN_PASSWORD=${PASS}\nSESSION_SECRET=local-session-secret-for-tests-only-0123456789\n`);
execFileSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'nightfall', '--local', '--persist-to', '.state', '-c', 'api/wrangler.jsonc'], { env, stdio: 'ignore' });

// デバッグ用ポートが 2 つの起動で衝突しないよう分ける
const procs = [['api', 8787, 9331], ['admin', 8788, 9332]].map(([n, port, insp]) => spawn('npx', ['wrangler', 'dev', '-c', `${n}/wrangler.jsonc`, '--local', '--persist-to', '.state', '--port', String(port), '--inspector-port', String(insp), '--ip', '127.0.0.1'], { env, stdio: 'ignore', detached: true }));
const stop = () => procs.forEach((p) => { try { process.kill(-p.pid, 'SIGKILL'); } catch { /* 既に終了 */ } });
process.on('exit', stop);
const until = async (url, ms = 180000) => { const t = Date.now(); for (;;) { try { await fetch(url); return; } catch { if (Date.now() - t > ms) throw new Error('起動待ちタイムアウト ' + url); await new Promise((r) => setTimeout(r, 500)); } } };

let cookie = '';
const adm = async (method, path, body, opts = {}) => {
  const headers = { 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...(opts.csrf === false ? {} : { 'x-requested-with': 'nr-admin' }) };
  const r = await fetch(ADM + '/admin/api' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' });
  const sc = r.headers.get('set-cookie'); if (sc && sc.startsWith('nr_admin=') && !sc.startsWith('nr_admin=;')) cookie = sc.split(';')[0];
  return { status: r.status, body: await r.json().catch(() => null) };
};
const pub = async (p, method, path, body) => {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', ...(p ? { 'x-player-id': p.id, 'x-player-token': p.token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const T = []; const t = (name, fn) => T.push([name, fn]);
let A, B, C;
t('管理 API はログイン必須。変更系は CSRF ヘッダも必須', async () => {
  assert.equal((await adm('GET', '/live')).status, 401);
  assert.equal((await adm('POST', '/login', { password: PASS })).status, 200);
  assert.equal((await adm('PUT', '/live/config', { config: {} }, { csrf: false })).status, 403);
});
t('最初は全部 ×1。登録した人にも ×1 が届く', async () => {
  const r = (await adm('GET', '/live')).body;
  assert.deepEqual(r.config, { enemy: 1, drop: 1, exp: 1, screws: 1 });
  assert.ok(r.meta.kinds.screws2 && r.meta.range.enemy);
  A = (await pub(null, 'POST', '/api/register', { name: 'A' })).body; B = (await pub(null, 'POST', '/api/register', { name: 'B' })).body; C = (await pub(null, 'POST', '/api/register', { name: 'C' })).body;
  const me = (await pub(A, 'GET', '/api/me')).body;
  assert.deepEqual(me.live.mul, { enemy: 1, drop: 1, exp: 1, screws: 1 });
  assert.deepEqual(me.live.events, []);
});
t('倍率を保存すると全員に届く。範囲の外は丸められる', async () => {
  const w = await adm('PUT', '/live/config', { config: { enemy: 99, exp: 2, drop: 'abc', extra: 1 } });
  assert.equal(w.status, 200); assert.equal(w.body.config.enemy, 3); assert.equal(w.body.config.drop, 1);
  for (const p of [A, B]) { const me = (await pub(p, 'GET', '/api/me')).body; assert.equal(me.live.mul.enemy, 3); assert.equal(me.live.mul.exp, 2); }
  assert.equal((await adm('PUT', '/live/config', { config: 'x' })).status, 400);
  assert.equal((await adm('PUT', '/live/config', {})).status, 400);
});
let evId;
t('イベント: 全員向けと特定の人向け。終了すると消える', async () => {
  const bad = [[{ kind: 'nope', hours: 1 }, 400], [{ kind: 'exp2', hours: 0 }, 400], [{ kind: 'exp2', hours: 1, target: 'zzz' }, 400], [{ kind: 'exp2', hours: 1, target: '11111111-2222-3333-4444-555555555555' }, 404]];
  for (const [b, st] of bad) assert.equal((await adm('POST', '/live/events', b)).status, st, JSON.stringify(b));
  const all = await adm('POST', '/live/events', { kind: 'screws2', hours: 2 }); assert.equal(all.status, 201); evId = all.body.id;
  assert.equal((await adm('POST', '/live/events', { kind: 'lynel', hours: 1, target: A.id })).status, 201);
  const a = (await pub(A, 'GET', '/api/me')).body.live, b = (await pub(B, 'GET', '/api/me')).body.live;
  assert.equal(a.mul.screws, 3);                                   // 2 倍 × ライネル大量の 1.5 倍
  assert.equal(a.lynelRush, true); assert.equal(a.events.length, 2);
  assert.equal(b.mul.screws, 2); assert.equal(b.lynelRush, false); assert.equal(b.events.length, 1);
  assert.equal((await adm('POST', `/live/events/${evId}/stop`)).status, 200);
  assert.equal((await pub(B, 'GET', '/api/me')).body.live.events.length, 0);
  assert.equal((await adm('POST', `/live/events/${evId}/stop`)).status, 404);
});
t('お知らせ: 開始前は見えず、「登録から N 日以内」は新しい人だけ', async () => {
  const send = (b) => adm('POST', '/messages', { title: 't', body: 'b', ...b });
  assert.equal((await send({ startsInHours: 5 })).status, 201);
  assert.equal((await send({ startsInHours: -1 })).status, 400);
  assert.equal((await send({ newWithinDays: 0 })).status, 400);
  assert.equal((await send({ newWithinDays: 7, title: '新人向け' })).status, 201);
  const me = (await pub(A, 'GET', '/api/me')).body;
  assert.deepEqual(me.messages.map((m) => m.title), ['新人向け']);   // 5 時間後の分はまだ見えない
});
t('BAN 中の人にはライブ値を渡さない', async () => {
  assert.equal((await adm('POST', `/players/${C.id}/ban`, { reason: 'spam' })).status, 200);
  const me = (await pub(C, 'GET', '/api/me')).body;
  assert.ok(me.ban); assert.equal(me.live, null);
});
t('変更は監査ログに残る', async () => {
  const acts = (await adm('GET', '/audit')).body.items.map((x) => x.action);
  for (const a of ['live_config', 'live_event_add', 'live_event_stop']) assert.ok(acts.includes(a), a);
});

t('プレイヤー詳細: 時系列・運営メモ（保存・消去・監査）', async () => {
  await adm('POST', '/messages', { title: '個別', body: 'こんにちは', playerId: A.id });
  assert.equal((await adm('POST', '/gifts', { playerId: A.id, item: { type: 'spear' } })).status, 201);
  const d = (await adm('GET', `/players/${A.id}`)).body;
  assert.equal(d.note, ''); assert.equal(d.noteAt, null);
  assert.deepEqual(d.timeline.map((x) => x.type).sort(), ['gift', 'message']);
  assert.equal((await adm('PUT', `/players/${A.id}/note`, { note: '  常連さん  ' })).status, 200);
  assert.equal((await adm('GET', `/players/${A.id}`)).body.note, '常連さん');
  assert.equal((await adm('PUT', `/players/${A.id}/note`, {})).status, 400);
  assert.equal((await adm('PUT', '/players/11111111-2222-3333-4444-555555555555/note', { note: 'x' })).status, 404);
  assert.equal((await adm('PUT', `/players/${A.id}/note`, { note: '' })).status, 200);
  assert.equal((await adm('GET', `/players/${A.id}`)).body.note, '');
  assert.equal((await adm('PUT', `/players/${A.id}/note`, { note: 'x' }, { csrf: false })).status, 403);
  assert.ok((await adm('GET', '/audit?action=player_note')).body.items.length >= 2);
});
t('監査ログ: 種類・対象・期間で絞れる。変な値でも壊れない', async () => {
  const all = (await adm('GET', '/audit')).body;
  assert.ok(all.actions.includes('live_config') && all.actions.includes('player_note'));
  const only = (await adm('GET', '/audit?action=live_config')).body.items;
  assert.ok(only.length >= 1 && only.every((x) => x.action === 'live_config'));
  const byTarget = (await adm('GET', `/audit?target=${A.id.slice(0, 8)}`)).body.items;
  assert.ok(byTarget.length >= 1 && byTarget.every((x) => x.target.includes(A.id.slice(0, 8))));
  assert.equal((await adm('GET', '/audit?days=1')).body.items.length, all.items.length);
  for (const q of ["action=x'%20OR%201=1--", 'target=%25', 'days=abc', 'days=99999']) assert.equal((await adm('GET', '/audit?' + q)).status, 200, q);
  assert.equal((await adm('GET', "/audit?action=zzz_none")).body.items.length, 0);
});
t('集計: 種類別・受け取り率・BAN・遊んだ人数', async () => {
  await pub(A, 'POST', '/api/reports', { kind: 'bug', subject: '落ちる', body: '起動すると落ちます' });
  const s = (await adm('GET', '/summary')).body;
  assert.equal(s.ok, true);
  assert.equal(s.kinds.bug.n, 1); assert.equal(s.kinds.bug.pct, 100);
  assert.equal(s.gifts.total, 1); assert.equal(s.gifts.pending, 1); assert.equal(s.gifts.rate, 0);
  assert.equal(s.bansActive, 1); assert.equal(s.bansTotal, 1);
  assert.equal(s.players, 3); assert.equal(s.active7, 3); assert.equal(s.active7Pct, 100);
  assert.equal((await adm('GET', '/summary', undefined, { csrf: false })).status, 200);
});

try {
  await Promise.all([until(API + '/api/health'), until(ADM + '/admin/api/session')]);
  let fail = 0;
  for (const [name, fn] of T) { try { await fn(); console.log('✓', name); } catch (e) { fail++; console.log('✗', name, '\n   ', e.message.split('\n').slice(0, 4).join('\n    ')); } }
  console.log(fail ? `\n失敗 ${fail} / ${T.length}` : `\n全 ${T.length} 件 合格`);
  process.exitCode = fail ? 1 : 0;
} finally { stop(); }
