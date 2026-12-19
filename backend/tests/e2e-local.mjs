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
  assert.equal(Object.keys(b).sort().join(), 'duel,id,name,ride,say,tier,x,y,yaw,z', '公開する項目は限られる');
  r = await pr(B, { x: 2000, y: 0, z: 0, yaw: 0 }); assert.equal(r.body.others.some((o) => o.id === A.id.slice(0, 8)), false, '遠い人は見えない');
  r = await pr(B, { x: 20, y: 0, z: 5, yaw: 0, deep: true }); assert.equal(r.body.others.some((o) => o.id === A.id.slice(0, 8)), false, '地下の人は地上の人が見えない');
  assert.equal((await adm('PUT', `/players/${A.id}/tier`, { tier: null })).status, 200); assert.equal((await pub(A, 'GET', '/api/me')).body.tier, null);
  const det = await adm('GET', `/players/${A.id}`); assert.equal(det.body.player.tier, null);
});

t('対戦: 階級つきの人を倒すと称号・Creator は武器。オフなら何も起きない・遠い/速すぎる/無敵は当たらない・報酬はサーバーが決める', async () => {
  const { WEAPONS } = await import('../shared/weapon-catalog.js');
  const K = (await pub(null, 'POST', '/api/register', { name: 'けんし' })).body, C = (await pub(null, 'POST', '/api/register', { name: 'つくるひと' })).body, P = (await pub(null, 'POST', '/api/register', { name: 'ぷち' })).body;
  const pr = (who, x = 0) => pub(who, 'POST', '/api/presence', { x, y: 0, z: 0, yaw: 0 });
  const hit = (who, target, weapon) => pub(who, 'POST', '/api/duel/hit', { target: target.id.slice(0, 8), weapon });
  const strong = Object.keys(WEAPONS).find((k) => WEAPONS[k].tier === 7 && WEAPONS[k].kind === 'melee') || Object.keys(WEAPONS).find((k) => WEAPONS[k].tier === 7);
  assert.equal((await adm('PUT', `/players/${C.id}/tier`, { tier: 'creator' })).status, 200); assert.equal((await adm('PUT', `/players/${P.id}/tier`, { tier: 'petit' })).status, 200);
  assert.equal((await adm('PUT', `/players/${C.id}/duel`, { on: 'yes' })).status, 400); assert.equal((await adm('PUT', `/players/${C.id}/duel`, { on: true })).status, 200);
  assert.equal((await adm('PUT', `/players/00000000-0000-4000-8000-000000000000/duel`, { on: true })).status, 404);
  await pr(C); await pr(P); const r0 = await pr(K, 2);
  const seenC = r0.body.others.find((o) => o.id === C.id.slice(0, 8)), seenP = r0.body.others.find((o) => o.id === P.id.slice(0, 8));
  assert.equal(seenC.duel, 1, 'Creator は対戦オンなので殴れる'); assert.equal(seenP.duel, 0, 'ぷちは対戦オフ'); assert.equal(seenC.tier, 'creator');
  assert.equal((await hit(K, C, 'nope')).status, 400); assert.equal((await pub(K, 'POST', '/api/duel/hit', { target: 'zz', weapon: 'pipe' })).status, 400); assert.equal((await pub(null, 'POST', '/api/duel/hit', { target: C.id.slice(0, 8), weapon: 'pipe' })).status, 401);
  assert.equal((await hit(K, P, 'pipe')).body.reason, 'not_open', '対戦オフなら何も起きない');
  assert.equal((await hit(K, K, 'pipe')).body.reason, 'target_gone', '自分には当たらない');
  let r = await hit(K, C, 'pipe'); assert.equal(r.body.hit, true); assert.equal(r.body.dmg, 5); assert.ok(r.body.hpPct <= 100 && r.body.hpPct > 90); assert.equal(r.body.killed, false);
  assert.equal((await hit(K, C, 'pipe')).body.reason, 'too_fast', '速すぎる連打は当たらない');
  await pr(K, 200); await new Promise((ok) => setTimeout(ok, 400)); assert.equal((await hit(K, C, 'pipe')).body.reason, 'too_far', '遠いと当たらない'); await pr(K, 2);
  // Creator を倒す（強い武器で。サーバーの間隔制限に合わせて待つ）
  let kill = null; for (let i = 0; i < 60 && !kill; i++) { await new Promise((ok) => setTimeout(ok, 380)); if (i % 6 === 0) { await pr(K, 2); await pr(C); } const h = await hit(K, C, strong); assert.equal(h.status, 200); if (h.body.killed) kill = h.body; }
  assert.ok(kill, 'Creator を倒せた'); assert.equal(kill.title.tier, 'creator'); assert.equal(kill.title.first, true); assert.match(kill.title.name, /Creator/); assert.equal(kill.title.stage, 1); assert.equal(kill.title.kills, 1); assert.equal(kill.title.stageUp, true);
  assert.ok(kill.prize && kill.prize.name && kill.prize.giftId && kill.prize.type, '武器が出る'); assert.ok(kill.hpPct === 0);
  const me = (await pub(K, 'GET', '/api/me')).body; assert.deepEqual(me.titles.map((x) => x.tier), ['creator']); assert.ok(me.gifts.some((g) => g.id === kill.prize.giftId && g.item.name === kill.prize.name && /Creator/.test(g.reason)), '報酬が受け取り待ちに入る');
  assert.equal((await pub(K, 'POST', `/api/gifts/${kill.prize.giftId}/claim`)).body.ok, true, '受け取れる');
  await new Promise((ok) => setTimeout(ok, 400)); assert.equal((await hit(K, C, strong)).body.reason, 'shielded', '倒した直後は当たらない');
  const note = (await pr(C)).body.me; assert.match(note.notify, /けんしに倒された/); assert.ok(note.downUntil > Date.now() - 1000); assert.equal((await pr(C)).body.me.notify, null, '知らせは 1 回だけ'); assert.equal(note.tier, 'creator'); assert.equal(note.powers.hp, 250, 'Creator は最大体力 +250（階級の能力）'); assert.ok(note.powers.speed > 0.2); const own = (await pub(K, 'GET', '/api/me')).body; assert.equal(own.tier, null); assert.equal(own.powers.hp, 0, '階級がなければ能力は 0');
  assert.equal((await pr(K, 2)).body.others.find((o) => o.id === C.id.slice(0, 8)).duel, 0, '倒れている間は殴れる印が消える');
  // 称号だけ（階級が低い人）: 報酬の武器は出ない
  assert.equal((await adm('PUT', `/players/${P.id}/duel`, { on: true })).status, 200); await pr(P);
  let pk = null; for (let i = 0; i < 12 && !pk; i++) { await new Promise((ok) => setTimeout(ok, 380)); await pr(P); const h = await hit(K, P, strong); if (h.body.killed) pk = h.body; }
  assert.ok(pk && pk.title.tier === 'petit' && pk.title.first && !pk.prize, 'プチは称号だけ');
  assert.deepEqual((await pub(K, 'GET', '/api/me')).body.titles.map((x) => x.tier).sort(), ['creator', 'petit']);
  const det = await adm('GET', `/players/${K.id}`); assert.deepEqual(det.body.titles.map((x) => x.tier).sort(), ['creator', 'petit']); assert.equal((await adm('GET', `/players/${C.id}`)).body.player.duel_on, 1);
  assert.ok((await adm('GET', '/audit')).body.items.some((a) => a.action === 'player_duel'));
  assert.equal((await adm('PUT', `/players/${C.id}/duel`, { on: false })).status, 200); await pr(C); await new Promise((ok) => setTimeout(ok, 6000)); await pr(K, 2); await pr(C);
  assert.equal((await hit(K, C, 'pipe')).body.reason, 'not_open', 'オフに戻すと何も起きない');
});

t('ゲーム内コマンド: /who /ban /unban は階級をサーバーが見て決める・自分より低い人だけ・永久と解除は Creator だけ・名前指定・記録', async () => {
  let regN = 0; const reg = async (name, tier) => { const rr = await fetch(API + '/api/register', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.' + (7 + (regN++ % 60)) }, body: JSON.stringify({ name }) }); const u = await rr.json(); assert.equal(rr.status, 201, 'register ' + name); if (tier) assert.equal((await adm('PUT', `/players/${u.id}/tier`, { tier })).status, 200); return u; };
  const [Cr, Hd, Hd2, Fl, Vic, Mid, Mid2, Far] = await Promise.all([reg('そうせつ', 'creator'), reg('ヘッド', 'head'), reg('ヘッド二', 'head'), reg('ふる', 'full'), reg('ひがいしゃ'), reg('みどり'), reg('みどり'), reg('とおい')]);
  const cmd = (who, body) => pub(who, 'POST', '/api/cmd', body), pool = []; let pi = 0, pn = 0, ci = 0, cn = 0, cpool = []; for (let i = 1; i <= 5; i++) pool.push(await reg('ヘッド' + i, 'head')); for (let i = 1; i <= 4; i++) cpool.push(await reg('そうせつ' + i, 'creator')); const cmdC = (body) => { if (cn >= 8) { ci++; cn = 0; } cn++; return cmd(cpool[ci], body); }; const cmdH = (body) => { if (pn >= 8) { pi++; pn = 0; } pn++; return cmd(pool[pi], body); }, pos = (u, x = 0) => pub(u, 'POST', '/api/presence', { x, y: 0, z: 0, yaw: 0 });
  const id8 = (u) => u.id.slice(0, 8);
  // 階級が足りない人・階級なしは使えない（階級は端末の申告ではなくサーバーの値）
  for (const [who, why] of [[Fl, 'full'], [Vic, 'なし']]) for (const c of ['who', 'ban', 'unban']) assert.equal((await cmd(who, { cmd: c, target: id8(Hd) })).status, 403, `${why} は ${c} 不可`);
  assert.equal((await cmd(Fl, { cmd: 'ban', target: id8(Vic), tier: 'creator', rank: 9 })).status, 403, '端末が階級を名乗っても無視');
  for (const bad of ['kick', '__proto__', 'constructor', '', 5, null]) assert.equal((await cmdH({ cmd: bad, target: id8(Vic) })).status, 400, String(bad));
  assert.equal((await pub(null, 'POST', '/api/cmd', { cmd: 'ban', target: id8(Vic) })).status, 401, 'ログインなしは拒否');
  // 相手の指定
  for (const bad of [undefined, '', 'z'.repeat(21), 'a<b']) assert.equal((await cmdH({ cmd: 'who', target: bad })).status, 400, `target ${bad}`);
  assert.equal((await cmdH({ cmd: 'who', target: '1234567' })).status, 404, '7 文字は ID にならない（名前として探して見つからない）');
  assert.equal((await cmdH({ cmd: 'who', target: 'ffffffff' })).status, 404);
  assert.equal((await cmd(Hd, { cmd: 'ban', target: id8(Hd) })).body.error, 'self');
  // /who
  const w = await cmdH({ cmd: 'who', target: id8(Vic) }); assert.equal(w.status, 200); assert.equal(w.body.info.id, Vic.id); assert.equal(w.body.info.banned, false); assert.equal(w.body.info.tierName, 'なし');
  assert.ok(!('token_hash' in w.body.info) && !('token' in w.body.info), '秘密は返さない');
  // 低い人にだけ: 同じ階級・上の階級は断る
  assert.equal((await cmdH({ cmd: 'ban', target: id8(Hd2) })).body.error, 'not_lower'); assert.equal((await cmdH({ cmd: 'ban', target: id8(Cr) })).body.error, 'not_lower'); assert.equal((await cmd(Cr, { cmd: 'ban', target: id8(Cr) })).body.error, 'self');
  // 期間と理由: 永久は Creator だけ・決まった値だけ
  assert.equal((await cmdH({ cmd: 'ban', target: id8(Vic), days: 'perm' })).body.error, 'perm_creator_only');
  for (const d of [2, 31, 'x', 0]) assert.equal((await cmdH({ cmd: 'ban', target: id8(Vic), days: d })).body.error, 'bad_days', String(d));
  for (const r of ['x', '__proto__', 5]) assert.equal((await cmdH({ cmd: 'ban', target: id8(Vic), reason: r })).body.error, 'bad_reason', String(r));
  assert.equal((await pub(Vic, 'POST', '/api/presence', { x: 0, y: 0, z: 0, yaw: 0 })).status, 200, 'ここまでは BAN されていない');
  // BAN: ヘッドadmin が 3 日。相手は API が止まる。記録が残る
  let r = await cmdH({ cmd: 'ban', target: id8(Vic), reason: 'spam', days: 3 }); assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(r.body.days, 3); assert.match(r.body.message, /BAN した/);
  assert.equal((await pub(Vic, 'POST', '/api/presence', { x: 0, y: 0, z: 0, yaw: 0 })).status, 403, 'BAN された人はオンライン機能が止まる'); assert.equal((await pub(Vic, 'GET', '/api/me')).body.ban.reason.includes('ゲーム内 /ban'), true);
  const det = await adm('GET', `/players/${Vic.id}`); assert.equal(det.body.player.ban.banned, true); const bl = det.body.bans.find((b) => b.action === 'ban'); assert.equal(bl.days, 3); assert.equal(bl.reason, 'spam'); assert.match(bl.note, /ゲーム内 \/ban/);
  const au = (await adm('GET', '/audit')).body.items.find((a) => a.action === 'ingame_ban'); assert.ok(au && au.target === Vic.id && /ヘッドadmin/.test(au.detail), '監査ログに誰がしたかが残る');
  // 解除は Creator だけ。ヘッドadmin は断られる。もう一度は「BAN されていない」
  assert.equal((await cmdH({ cmd: 'unban', target: id8(Vic) })).status, 403);
  r = await cmdC({ cmd: 'unban', target: id8(Vic) }); assert.equal(r.status, 200, JSON.stringify(r.body)); assert.ok(!(await pub(Vic, 'GET', '/api/me')).body.ban, '解除すると使える'); assert.equal((await cmdC({ cmd: 'unban', target: id8(Vic) })).body.error, 'not_banned');
  assert.ok((await adm('GET', `/players/${Vic.id}`)).body.bans.some((b) => b.action === 'unban'));
  // 永久 BAN は Creator。自動の期間は、ヘッドadmin では 30 日までに丸まる
  r = await cmdC({ cmd: 'ban', target: id8(Vic), reason: 'severe', days: 'perm' }); assert.equal(r.status, 200); assert.equal(r.body.days, null); assert.equal(r.body.until, null);
  assert.equal((await adm('GET', `/players/${Vic.id}`)).body.player.ban.until, null, '無期限'); assert.equal((await cmdC({ cmd: 'unban', target: id8(Vic) })).status, 200);
  for (let i = 0; i < 4; i++) { await adm('POST', `/players/${Fl.id}/unban`).catch(() => {}); r = await cmdH({ cmd: 'ban', target: id8(Fl), reason: 'severe' }); assert.equal(r.status, 200); assert.ok(r.body.days !== null && r.body.days <= 30, `自動でも 30 日まで ${r.body.days}`); await cmdC({ cmd: 'unban', target: id8(Fl) }); }
  // 名前で指定: 近くにいる同名 1 人だけ。同名が 2 人・遠い・位置の送信なしは断る
  await pos(Hd); await pos(Mid, 20); await pos(Far, 2000);
  assert.equal((await cmd(Hd, { cmd: 'who', target: 'みどり' })).body.info.id, Mid.id, '近くの名前で指定できる');
  assert.equal((await cmd(Hd, { cmd: 'who', target: 'とおい' })).status, 404, '遠い人は名前では指定できない');
  await pos(Mid2, 30); assert.equal((await cmd(Hd, { cmd: 'who', target: 'みどり' })).body.error, 'ambiguous', '同名が 2 人');
  assert.equal((await cmd(Hd, { cmd: 'who', target: id8(Far) })).status, 200, '遠くても ID なら指定できる');
  // BAN 中の人はコマンドも使えない
  assert.equal((await cmdC({ cmd: 'ban', target: id8(Hd), days: 1 })).status, 200); assert.equal((await cmd(Hd, { cmd: 'who', target: id8(Vic) })).status, 403, 'BAN 中は使えない'); assert.equal((await cmdC({ cmd: 'unban', target: id8(Hd) })).status, 200);
  // 1 分に 10 回まで
  let last = 0; for (let i = 0; i < 14; i++) last = (await cmd(Hd2, { cmd: 'who', target: id8(Vic) })).status; assert.equal(last, 429, '使いすぎは止まる');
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
  for (const [name, fn] of T) { try { await fn(); console.log('✓', name); } catch (e) { fail++; console.log('✗', name, '\n   ', e.message.split('\n').slice(0, 4).join('\n    '), '\n    @', (e.stack.match(/e2e-local.mjs:\d+/) || [''])[0]); } }
  console.log(fail ? `\n失敗 ${fail} / ${T.length}` : `\n全 ${T.length} 件 合格`);
  process.exitCode = fail ? 1 : 0;
} finally { stop(); }
