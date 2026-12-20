// ゲーム内の「/」コマンド（純ロジック）。解析・階級の目安・命令の検証・サーバー呼び出しの形
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLine, isKnown, COMMANDS, helpLines, parseBanArgs, runLine } from '../addons/cmd-slash.js';
import { validate } from '../addons/admin-bridge-core.js';
import { TIER_ORDER, rankOf } from '../addons/cmd-core.js';
import { NEED } from '../../../backend/shared/ingame-cmd.js';

const mkCtx = (tier, extra = {}) => ({ tier, exec: (m) => { const v = validate({ nr: 'admin', ...m }); if (!v.ok) throw new Error(v.why); return v.cmd.type; }, online: () => null, near: () => [], ...extra });
const fakeOnline = (log, reply = { ok: true, status: 200, message: 'ok' }) => ({ online: { call: async (method, path, body) => { log.push({ method, path, body }); return reply; } } });

test('入力の解析: 「/」で始まる行だけ・空白でそろえる・大文字小文字は気にしない・長すぎは拒否', () => {
  assert.deepEqual(parseLine('/Ban  abc12345   spam '), { name: 'ban', args: ['abc12345', 'spam'] });
  for (const bad of ['', '  ', 'ban x', '/', '/   ', null, undefined, '/' + 'a'.repeat(201)]) assert.equal(parseLine(bad), null, String(bad));
  assert.equal(isKnown('ban'), true); assert.equal(isKnown('__proto__'), false); assert.equal(isKnown('constructor'), false); assert.equal(isKnown('toString'), false);
});
test('他の人に効くコマンドの目安の階級は、サーバーの表と同じ（サーバーが本番の判定）', () => {
  for (const [c, need] of Object.entries(NEED)) assert.equal(COMMANDS[c].min, rankOf(need), `/${c}`);
});
test('階級が足りないコマンドは実行されない・一覧は階級ごとに増える・階級なしは何も使えない', async () => {
  const n = (t) => helpLines(t).length; let prev = 0;
  for (const t of TIER_ORDER) { assert.ok(n(t) >= prev, t); prev = n(t); }
  assert.ok(n('creator') > n('petit'));
  const r = await runLine('/god on', mkCtx('petit')); assert.equal(r.ok, false); assert.match(r.text, /以上で使えます/);
  assert.equal((await runLine('/ban abc12345', mkCtx('full'))).ok, false);
  assert.equal((await runLine('/help', mkCtx('petit'))).ok, true);
  assert.equal((await runLine('/help', mkCtx(null))).ok, false, '階級なしは使えない（ボタンも出ない）');
  assert.equal((await runLine('/zzz', mkCtx('creator'))).ok, false);
  assert.equal((await runLine('hello', mkCtx('creator'))).ok, false);
});
test('端末のコマンドは、管理サイトと同じ検証を通る命令になる。範囲外は断る', async () => {
  const C = mkCtx('creator'), ok = async (l) => assert.equal((await runLine(l, C)).ok, true, l), ng = async (l) => assert.equal((await runLine(l, C)).ok, false, l);
  for (const l of ['/hour 23', '/hour -1', '/hp 50%', '/hp 1', '/lv 50', '/lv 1', '/hpmax 0', '/hpmax 100000', '/screws -500', '/rope', '/rope 20', '/god on', '/god off', '/heal', '/clear', '/freeze', '/thaw',
    '/spawn walker', '/spawn runner 10', '/tp 100 -200', '/tp start', '/deep', '/deep 2', '/surface', '/time 0.5', '/time pause', '/time resume']) await ok(l);
  for (const l of ['/hour 25', '/hour x', '/hp 0', '/hp 100001', '/hp 0%', '/hp 101%', '/lv 0', '/lv 51', '/lv 1.5', '/hpmax -1', '/screws x', '/rope 21', '/god', '/god yes', '/spawn', '/spawn ../x', '/spawn walker 11', '/tp 1', '/tp 3000 0', '/deep 3', '/time 5', '/time 0.1']) await ng(l);
});
test('/ban の引数: 理由と期間は順不同・重複や不明は断る', () => {
  assert.deepEqual(parseBanArgs(['abc12345']), { target: 'abc12345' });
  assert.deepEqual(parseBanArgs(['abc12345', 'spam', '7']), { target: 'abc12345', reason: 'spam', days: 7 });
  assert.deepEqual(parseBanArgs(['abc12345', '30', 'exploit']), { target: 'abc12345', reason: 'exploit', days: 30 });
  assert.deepEqual(parseBanArgs(['abc12345', 'perm']), { target: 'abc12345', days: 'perm' });
  for (const a of [[], ['x', 'spam', 'abuse'], ['x', '1', '3'], ['x', '2'], ['x', 'kick'], ['x', '__proto__']]) assert.ok(parseBanArgs(a).error, a.join(' '));
});
test('サーバー経由のコマンド: 送る中身は決まった形だけ。階級は送らない。結果の文を返す', async () => {
  const log = [], C = mkCtx('head', { online: () => fakeOnline(log, { ok: true, status: 200, message: '○○ を BAN した' }) });
  let r = await runLine('/ban abc12345 spam 3', C); assert.equal(r.ok, true); assert.equal(r.text, '○○ を BAN した');
  assert.deepEqual(log[0], { method: 'POST', path: '/api/cmd', body: { cmd: 'ban', target: 'abc12345', reason: 'spam', days: 3 } });
  assert.ok(!('tier' in log[0].body) && !('rank' in log[0].body), '階級は送らない');
  await runLine('/who abc12345', C); assert.deepEqual(log[1].body, { cmd: 'who', target: 'abc12345' });
  r = await runLine('/ban', C); assert.equal(r.ok, false); r = await runLine('/who a b', C); assert.equal(r.ok, false); assert.equal(log.length, 2, '形が悪い入力は送らない');
  r = await runLine('/unban abc12345', C); assert.equal(r.ok, false, 'ヘッドadmin は解除の目安に届かない'); assert.equal(log.length, 2);
  r = await runLine('/unban abc12345', { ...C, tier: 'creator' }); assert.equal(r.ok, true); assert.equal(log[2].body.cmd, 'unban');
  const off = mkCtx('head', { online: () => null }); r = await runLine('/ban abc12345', off); assert.equal(r.ok, false); assert.match(r.text, /オンライン/);
  const err = mkCtx('head', { online: () => fakeOnline([], { ok: false, status: 403, error: 'not_lower', message: '自分より低い階級の人にしか使えません' }) });
  r = await runLine('/ban abc12345', err); assert.equal(r.ok, false); assert.equal(r.text, '自分より低い階級の人にしか使えません');
});
test('/who の結果の文・/near・/id', async () => {
  const C = mkCtx('head', { online: () => fakeOnline([], { ok: true, status: 200, id: '12345678-aaaa', info: { id: '12345678-aaaa-bbbb', name: 'テスト', tierName: 'プチ管理者', banned: true } }), near: () => [{ id: 'abcdef12-0000', name: 'とおる' }] });
  let r = await runLine('/who x1234567', C); assert.match(r.text, /テスト（12345678）階級: プチ管理者 \/ BAN 中/);
  r = await runLine('/near', C); assert.match(r.text, /とおる（abcdef12）/); r = await runLine('/id', C); assert.match(r.text, /12345678-aaaa/);
  assert.equal((await runLine('/near', mkCtx('head'))).text, '近くに誰もいません');
});

test('家と yen のコマンド: 階級があれば無料で使える・引数を検証する・機能表にも出る', async () => {
  const ctx = mkCtx('petit');
  assert.equal((await runLine('/home', ctx)).ok, true);
  for (const t of ['s', 'm', 'l', 'tower', 'shelter', 'secure']) assert.equal((await runLine('/house ' + t, ctx)).ok, true, t);
  for (const bad of ['/house', '/house x', '/house s m', '/yen', '/yen 0', '/yen -5', '/yen 1.5', '/yen abc', '/yen 100000000000', '/yen set', '/yen set -1', '/yen set 100000000000', '/yen 5 6', '/house castle']) assert.equal((await runLine(bad, ctx)).ok, false, bad);
  for (const good of ['/yen 1', '/yen 3000000000', '/yen 99999999999', '/yen set 0', '/yen set 99999999999']) assert.equal((await runLine(good, ctx)).ok, true, good);
  assert.equal((await runLine('/home', mkCtx(null))).ok, false, '階級なしは使えない');
  assert.ok(helpLines('petit').some((l) => l.startsWith('/yen')) && helpLines('petit').some((l) => l.startsWith('/home')));
});
test('コマンドセンターのボタン: 家と yen は追加分として渡り、命令は管理窓口の検証を通る', async () => {
  const { HOME_FEATURES } = await import('../addons/cmd-feat-home.js');
  const { featuresFor, GROUPS } = await import('../addons/cmd-core.js');
  assert.equal(new Set(HOME_FEATURES.map((f) => f.id)).size, HOME_FEATURES.length);
  for (const f of HOME_FEATURES) { assert.ok(GROUPS.includes(f.group), f.id); const v = validate({ nr: 'admin', ...f.msg }); assert.equal(v.ok, true, f.id + ' ' + v.why); }
  assert.ok(featuresFor('petit', HOME_FEATURES).some((f) => f.id === 'home-go') && featuresFor('petit', HOME_FEATURES).some((f) => f.id === 'yen-1k'));
  assert.equal(featuresFor('petit', HOME_FEATURES).some((f) => f.id === 'yen-100m'), false, '大きい額は上の階級'); assert.ok(HOME_FEATURES.some((f) => f.id === 'home-secure') && HOME_FEATURES.some((f) => f.id === 'yen-3b'));
  assert.ok(featuresFor('admin', HOME_FEATURES).some((f) => f.id === 'yen-100m'));
});
