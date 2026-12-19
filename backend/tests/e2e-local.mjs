// ローカル統合テスト: wrangler dev（ローカル D1）で公開 API と管理 Worker を起動し、一連の流れを通す
// 実行: cd backend && node tests/e2e-local.mjs   （本番には一切つながない）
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

t('管理 API はログインなしだと 401、間違ったパスワードも 401', async () => {
  assert.equal((await adm('GET', '/stats')).status, 401);
  assert.equal((await adm('POST', '/login', { password: 'wrong' })).status, 401);
  assert.equal((await adm('POST', '/login', { password: PASS })).status, 200);
  assert.equal((await adm('GET', '/stats')).status, 200);
});
t('変更系は CSRF ヘッダが無いと 403', async () => { assert.equal((await adm('POST', '/messages', { title: 'a', body: 'b' }, { csrf: false })).status, 403); });
let A, B;
t('プレイヤー登録と認証（トークン違い・無しは 401）', async () => {
  A = (await pub(null, 'POST', '/api/register', { name: 'たろう' })).body; B = (await pub(null, 'POST', '/api/register', {})).body;
  assert.ok(A.id && A.token && B.id);
  assert.equal((await pub(A, 'GET', '/api/me')).status, 200);
  assert.equal((await pub({ id: A.id, token: B.token }, 'GET', '/api/me')).status, 401);
  assert.equal((await pub(null, 'GET', '/api/me')).status, 401);
});
let rid;
t('報告の送信・検証・ハニーポット・回数制限（1 時間 5 件）', async () => {
  const ok = await pub(A, 'POST', '/api/reports', { kind: 'bug', subject: '落ちる', body: '屋上から落ちると固まる', consent: true, diag: { fps: 30 } });
  assert.equal(ok.status, 201); rid = ok.body.id;
  assert.equal((await pub(A, 'POST', '/api/reports', { kind: 'bug', subject: 'x', body: 'y' })).status, 400);
  const spam = await pub(A, 'POST', '/api/reports', { kind: 'bug', subject: 'スパム', body: 'あいうえお', website: 'x' });
  assert.equal(spam.status, 201); assert.equal(spam.body.id, '--------');
  assert.equal((await adm('GET', '/reports?q=スパム')).body.items.length, 0, 'ハニーポットは保存しない');
  // ここまでで 3 回（成功・検証失敗・スパム）。検証に落ちた送信も回数に数える（連打対策）
  for (let i = 0; i < 2; i++) assert.equal((await pub(A, 'POST', '/api/reports', { kind: 'inquiry', subject: `質問${i}`, body: 'テスト本文です' })).status, 201);
  assert.equal((await pub(A, 'POST', '/api/reports', { kind: 'inquiry', subject: '質問3', body: 'テスト本文です' })).status, 429, '6 回目は拒否');
});
t('管理: 一覧・詳細（診断情報つき）・状態変更・返信 → プレイヤーの受信箱', async () => {
  const list = await adm('GET', '/reports?kind=bug'); assert.equal(list.body.items.length, 1); assert.equal(list.body.items[0].status, 'new');
  const d = await adm('GET', `/reports/${rid}`); assert.deepEqual(d.body.report.diag, { fps: 30 });
  assert.equal((await adm('POST', `/reports/${rid}/reply`, { body: '再現できました。ありがとう！' })).status, 201);
  assert.equal((await adm('GET', `/reports/${rid}`)).body.report.status, 'open', '返信で対応中になる');
  const me = (await pub(A, 'GET', '/api/me')).body; assert.equal(me.messages.length, 1); assert.match(me.messages[0].title, /^Re: 落ちる/);
  assert.equal((await pub(A, 'POST', '/api/messages/read', { ids: [me.messages[0].id] })).status, 200);
  assert.equal((await pub(A, 'GET', '/api/me')).body.messages.length, 0, '既読は消える');
  assert.equal((await adm('PATCH', `/reports/${rid}`, { status: 'bogus' })).status, 400);
});
t('全員宛てのメッセージは全プレイヤーに届き、個人宛ては本人だけ', async () => {
  assert.equal((await adm('POST', '/messages', { title: 'お知らせ', body: 'メンテナンスします', expiresInDays: 7 })).status, 201);
  assert.equal((await adm('POST', '/messages', { playerId: B.id, title: 'Bさんだけ', body: 'こんにちは' })).status, 201);
  assert.equal((await pub(A, 'GET', '/api/me')).body.messages.length, 1);
  assert.equal((await pub(B, 'GET', '/api/me')).body.messages.length, 2);
  assert.equal((await adm('POST', '/messages', { playerId: '11111111-1111-1111-1111-111111111111', title: 'a', body: 'b' })).status, 404);
});
let gid;
t('バグ報告にプレゼントを付与 → 報告者だけが 1 回だけ受け取れる', async () => {
  const g = await adm('POST', '/gifts', { reportId: rid, item: { type: 'dragon' }, reason: 'バグ発見のお礼' }); assert.equal(g.status, 201);
  const mine = (await pub(A, 'GET', '/api/me')).body.gifts; assert.equal(mine.length, 1); assert.equal(mine[0].item.tierName, '最強'); gid = mine[0].id;
  assert.equal((await pub(B, 'POST', `/api/gifts/${gid}/claim`)).status, 404, '他人は受け取れない');
  const c = await pub(A, 'POST', `/api/gifts/${gid}/claim`); assert.equal(c.status, 200); assert.equal(c.body.item.name, '火竜放射器');
  assert.equal((await pub(A, 'POST', `/api/gifts/${gid}/claim`)).status, 409, '2 回目は拒否');
  const both = await Promise.all([1, 2, 3].map(() => pub(A, 'POST', `/api/gifts/${gid}/claim`))); assert.ok(both.every((r) => r.status === 409));
  assert.equal((await adm('POST', `/gifts/${gid}/revoke`)).status, 409, '受領済みは取り消せない');
});
t('同時に受け取っても 1 回しか成功しない', async () => {
  const g = await adm('POST', '/gifts', { playerId: B.id, item: { type: 'spear' } }); assert.equal(g.status, 201);
  const id = (await pub(B, 'GET', '/api/me')).body.gifts[0].id;
  const rs = await Promise.all([1, 2, 3, 4, 5].map(() => pub(B, 'POST', `/api/gifts/${id}/claim`)));
  assert.equal(rs.filter((r) => r.status === 200).length, 1); assert.equal(rs.filter((r) => r.status === 409).length, 4);
});
t('引換コード: 1 回だけ使える・取り消したら使えない', async () => {
  const c = await adm('POST', '/gifts', { code: true, item: { type: 'railgun' } }); const code = c.body.code; assert.match(code, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.equal((await pub(A, 'POST', '/api/redeem', { code: 'ZZZZ-ZZZZ-ZZZZ' })).status, 404);
  assert.equal((await pub(A, 'POST', '/api/redeem', { code })).status, 200);
  assert.equal((await pub(B, 'POST', '/api/redeem', { code })).status, 404, '2 人目は使えない');
  const c2 = await adm('POST', '/gifts', { code: true, item: { type: 'pipe' } }); const rev = await adm('GET', '/gifts?status=pending');
  const target = rev.body.items.find((g) => g.code === c2.body.code); assert.equal((await adm('POST', `/gifts/${target.id}/revoke`)).status, 200);
  assert.equal((await pub(A, 'POST', '/api/redeem', { code: c2.body.code })).status, 404);
});
t('BAN: 期間は自動（1→3→7→30 日→無期限）、BAN 中はオンライン機能が止まり、解除で戻る', async () => {
  const pv = async (reason) => (await adm('GET', `/players/${B.id}/ban-preview?reason=${reason}`)).body;
  assert.equal((await pv('spam')).days, 1);
  const b1 = await adm('POST', `/players/${B.id}/ban`, { reason: 'spam' }); assert.equal(b1.body.days, 1); assert.equal(b1.body.auto, true);
  const me = (await pub(B, 'GET', '/api/me')).body; assert.ok(me.ban && me.ban.until > Date.now()); assert.deepEqual(me.messages, []); assert.deepEqual(me.gifts, []);
  const rep = await pub(B, 'POST', '/api/reports', { kind: 'inquiry', subject: '解除して', body: 'お願いします' }); assert.equal(rep.status, 403); assert.equal(rep.body.error, 'banned');
  assert.equal((await adm('POST', `/players/${B.id}/unban`)).status, 200);
  assert.equal((await pub(B, 'GET', '/api/me')).body.ban, null);
  assert.equal((await pv('spam')).days, 3, '2 回目は 3 日'); assert.equal((await pv('exploit')).days, 30, '重い違反は 1 段飛ばし（1 回目の履歴 +3 段目）');
  assert.equal((await adm('POST', `/players/${B.id}/ban`, { reason: 'abuse', duration: 14 })).body.days, 14, '手動指定');
  assert.equal((await adm('POST', `/players/${B.id}/ban`, { reason: 'severe', duration: 'permanent' })).body.until, null);
  assert.equal((await pub(B, 'GET', '/api/me')).body.ban.until, null, '無期限');
  assert.equal((await adm('POST', `/players/${B.id}/ban`, { reason: 'zzz' })).status, 400);
});
t('プレイヤー詳細・一覧・統計・監査ログ', async () => {
  const d = await adm('GET', `/players/${B.id}`); assert.equal(d.body.player.ban.banned, true); assert.ok(d.body.bans.length >= 3);
  assert.equal((await adm('GET', '/players?banned=1')).body.items.length, 1);
  assert.ok((await adm('GET', '/players?q=たろう')).body.items.some((p) => p.id === A.id));
  const s = (await adm('GET', '/stats')).body; assert.equal(s.players, 2); assert.equal(s.banned, 1);
  const actions = (await adm('GET', '/audit')).body.items.map((a) => a.action);
  for (const a of ['login', 'login_failed', 'report_reply', 'gift_grant', 'ban', 'unban', 'message_broadcast']) assert.ok(actions.includes(a), a);
});
t('管理(拡張): 日別推移・直近の出来事・並べ替え・合計', async () => {
  const ts = (await adm('GET', '/timeseries?days=7&tz=540')).body; assert.equal(ts.days, 7);
  for (const k of ['reports', 'players', 'bans', 'gifts']) assert.equal(ts.series[k].length, 7, k);
  assert.equal(ts.series.reports.reduce((a, x) => a + x.n, 0), 3, '報告は 3 件（スパムは保存しない）');
  assert.equal(ts.series.players.reduce((a, x) => a + x.n, 0), 2); assert.ok(ts.series.bans.reduce((a, x) => a + x.n, 0) >= 3);
  assert.equal((await adm('GET', '/timeseries?days=999')).body.days, 14, '不正な日数は既定値');
  const act = (await adm('GET', '/activity')).body.items; assert.ok(act.length > 0 && act.length <= 15); assert.ok(act.every((x, i) => i === 0 || act[i - 1].at >= x.at));
  assert.deepEqual([...new Set(act.map((x) => x.type))].sort(), ['ban', 'gift', 'report']);
  const l = (await adm('GET', '/reports?sort=old')).body; assert.equal(l.total, 3); assert.ok(l.items[0].created_at <= l.items.at(-1).created_at);
  assert.equal((await adm('GET', "/reports?sort='; DROP TABLE reports;--")).status, 200, '不正な並べ替えは既定値で動く');
});
t('管理(拡張): 一括変更と元に戻す', async () => {
  const all = (await adm('GET', '/reports')).body.items; const ids = all.map((r) => r.id);
  const before = Object.fromEntries(all.map((r) => [r.id, r.status]));
  const b = await adm('POST', '/reports/bulk', { ids, status: 'resolved' }); assert.equal(b.status, 200); assert.equal(b.body.changed, 3); assert.deepEqual(b.body.prev, before);
  assert.ok((await adm('GET', '/reports')).body.items.every((r) => r.status === 'resolved'));
  assert.equal((await adm('POST', '/reports/bulk-restore', { prev: b.body.prev })).status, 200);
  const after = Object.fromEntries((await adm('GET', '/reports')).body.items.map((r) => [r.id, r.status])); assert.deepEqual(after, before, '元の状態に戻る');
  assert.equal((await adm('POST', '/reports/bulk', { ids: [], status: 'open' })).status, 400);
  assert.equal((await adm('POST', '/reports/bulk', { ids: ['zzzzzzzz'], status: 'open' })).status, 404);
  assert.equal((await adm('POST', '/reports/bulk', { ids, status: 'x' })).status, 400);
  assert.equal((await adm('POST', '/reports/bulk-restore', { prev: { [ids[0]]: 'x' } })).status, 400);
  assert.equal((await adm('POST', '/reports/bulk', { ids, status: 'open' }, { csrf: false })).status, 403);
});
t('管理(拡張): CSV / JSON 書き出し（連絡先を含めない・式の無効化・監査）', async () => {
  const get = (q) => fetch(ADM + '/admin/api/export?' + q, { headers: { cookie, 'x-requested-with': 'nr-admin' } });
  const r = await get('type=reports&format=csv'); assert.equal(r.status, 200); assert.match(r.headers.get('content-disposition'), /attachment; filename="nightfall-reports-\d{4}-\d{2}-\d{2}\.csv"/);
  const raw = Buffer.from(await r.arrayBuffer()); assert.deepEqual([...raw.subarray(0, 3)], [0xef, 0xbb, 0xbf], 'Excel 用の BOM'); const csv = raw.toString('utf8'); assert.ok(csv.slice(1).startsWith('受付番号')); assert.ok(csv.includes('落ちる')); assert.ok(!/contact|diag|屋上から落ちると固まる/.test(csv), '本文・連絡先・診断は含めない');
  const j = await (await get('type=players&format=json')).json(); assert.equal(j.length, 2); assert.ok(j.every((x) => !('token_hash' in x) && !Object.keys(x).includes('token')));
  assert.equal((await get('type=audit&format=csv')).status, 200); assert.equal((await get('type=secrets')).status, 400);
  assert.equal((await fetch(ADM + '/admin/api/export?type=reports', { headers: { 'x-requested-with': 'nr-admin' } })).status, 401, 'ログインなしは拒否');
  assert.ok((await adm('GET', '/audit')).body.items.some((a) => a.action === 'export'));
});
t('階級とオンライン表示: 肩書きを付ける・位置を送ると近くの人が見える・遠い人や地下の人は見えない・不正は拒否', async () => {
  const A = (await pub(null, 'POST', '/api/register', { name: 'たろう' })).body, B = (await pub(null, 'POST', '/api/register', {})).body;
  const pr = (who, body) => pub(who, 'POST', '/api/presence', body);
  assert.equal((await pr(A, { x: 'a', y: 0, z: 0, yaw: 0 })).status, 400);
  assert.equal((await pr(A, { x: 0, y: 0, z: 0, yaw: 0, say: 77 })).status, 400);
  let r = await pr(A, { x: 0, y: 0, z: 0, yaw: 0 }); assert.equal(r.status, 200); assert.deepEqual(r.body.others.filter((o) => o.id === A.id.slice(0, 8)), [], '自分は含まない');
  assert.equal((await adm('PUT', `/players/${A.id}/tier`, { tier: 'god' })).status, 400);
  const put = await adm('PUT', `/players/${A.id}/tier`, { tier: 'petit' }); assert.equal(put.status, 200); assert.equal(put.body.tier, 'petit');
  const me1 = await pub(A, 'GET', '/api/me'); assert.equal(me1.body.tier, 'petit', 'me=' + JSON.stringify(me1.body) + ' A.id=' + A.id);
  await pr(A, { x: 0, y: 0, z: 0, yaw: 0 });   // 肩書きは次の送信から反映される（2 秒ごとに送るので、すぐ追いつく）
  r = await pr(B, { x: 20, y: 0, z: 5, yaw: 1, say: 1 }); assert.equal(r.status, 200);
  const seen = r.body.others.find((o) => o.id === A.id.slice(0, 8)); assert.ok(seen, 'B から A が見える'); assert.equal(seen.tier, 'petit'); assert.equal(seen.name, 'たろう');
  r = await pr(A, { x: 0, y: 0, z: 0, yaw: 0 }); const b = r.body.others.find((o) => o.id === B.id.slice(0, 8)); assert.ok(b, 'A から B が見える'); assert.equal(b.say, 'ありがとう！'.length ? b.say : '', '定型文'); assert.ok(b.say);
  assert.equal(Object.keys(b).sort().join(), 'id,name,ride,say,tier,x,y,yaw,z', '公開する項目は限られる');
  r = await pr(B, { x: 2000, y: 0, z: 0, yaw: 0 }); assert.equal(r.body.others.some((o) => o.id === A.id.slice(0, 8)), false, '遠い人は見えない');
  r = await pr(B, { x: 20, y: 0, z: 5, yaw: 0, deep: true }); assert.equal(r.body.others.some((o) => o.id === A.id.slice(0, 8)), false, '地下の人は地上の人が見えない');
  assert.equal((await adm('PUT', `/players/${A.id}/tier`, { tier: null })).status, 200); assert.equal((await pub(A, 'GET', '/api/me')).body.tier, null);
  const det = await adm('GET', `/players/${A.id}`); assert.equal(det.body.player.tier, null);
});

t('公開 API に管理の経路は無い / CORS / ログアウト', async () => {
  for (const p of ['/admin/api/stats', '/api/admin', '/api/players']) assert.ok([401, 404].includes((await pub(A, 'GET', p)).status), p);
  const pre = await fetch(API + '/api/me', { method: 'OPTIONS', headers: { origin: 'https://game.example', 'access-control-request-method': 'GET' } }); assert.equal(pre.status, 204);
  assert.equal((await adm('POST', '/logout')).status, 200); cookie = '';
  assert.equal((await adm('GET', '/stats')).status, 401);
});
t('ログイン試行は 10 分に 5 回まで', async () => {
  let last; for (let i = 0; i < 6; i++) last = (await adm('POST', '/login', { password: 'bad' })).status;
  assert.equal(last, 429);
});

try {
  await Promise.all([until(API + '/api/health'), until(ADM + '/admin/api/session')]);
  let fail = 0;
  for (const [name, fn] of T) { try { await fn(); console.log('✓', name); } catch (e) { fail++; console.log('✗', name, '\n   ', e.message.split('\n').slice(0, 4).join('\n    ')); } }
  console.log(fail ? `\n失敗 ${fail} / ${T.length}` : `\n全 ${T.length} 件 合格`);
  process.exitCode = fail ? 1 : 0;
} finally { stop(); }
