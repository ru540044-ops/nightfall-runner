// 統合テスト: 本物のゲーム（release HTML）→ ローカル API → 管理 API。本番には一切つながない
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/game-online-local.cjs
const { spawn, execFileSync } = require('node:child_process');
const { rmSync, writeFileSync } = require('node:fs');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
process.env.NO_PROXY = '127.0.0.1,localhost'; process.env.no_proxy = '127.0.0.1,localhost';
const API = 'http://127.0.0.1:8787', ADM = 'http://127.0.0.1:8788', GAME = 'http://127.0.0.1:4199';
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }; const PASS = 'test-pass-123';
rmSync('.state', { recursive: true, force: true });
writeFileSync('admin/.dev.vars', `ADMIN_PASSWORD=${PASS}\nSESSION_SECRET=local-session-secret-for-tests-only-0123456789\n`);
execFileSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'nightfall', '--local', '--persist-to', '.state', '-c', 'api/wrangler.jsonc'], { env, stdio: 'ignore' });
const procs = [['api', 8787, 9331], ['admin', 8788, 9332]].map(([n, port, insp]) => spawn('npx', ['wrangler', 'dev', '-c', `${n}/wrangler.jsonc`, '--local', '--persist-to', '.state', '--port', String(port), '--inspector-port', String(insp), '--ip', '127.0.0.1', ...(n === 'api' ? ['--var', 'ALLOWED_ORIGINS:http://127.0.0.1:4199'] : [])], { env, stdio: 'ignore', detached: true }));   // 本番は許可元を 1 つに絞っているので、ローカル試験だけ上書き
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { if (q.url.split('?')[0] === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }   // 本番の接続先を入れても、試験は常に「設定空」から始める（接続は ?nrapi で明示）
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' }); r.end(d); } }); }).listen(4199, '127.0.0.1');
const stop = () => { procs.forEach((p) => { try { process.kill(-p.pid, 'SIGKILL'); } catch { /* 終了済み */ } }); web.close(); };
process.on('exit', stop);
const until = async (u) => { for (let i = 0; i < 360; i++) { try { await fetch(u); return; } catch { await new Promise((r) => setTimeout(r, 500)); } } throw new Error('起動待ち ' + u); };
let cookie = '';
const adm = async (method, p, body) => { const r = await fetch(ADM + '/admin/api' + p, { method, headers: { 'content-type': 'application/json', 'x-requested-with': 'nr-admin', ...(cookie ? { cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' }); const sc = r.headers.get('set-cookie'); if (sc && sc.startsWith('nr_admin=') && !sc.startsWith('nr_admin=;')) cookie = sc.split(';')[0]; return { status: r.status, body: await r.json().catch(() => null) }; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const log = (m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0)}s] ${m}`);

(async () => {
  const errs = [];
  try {
    await Promise.all([until(API + '/api/health'), until(ADM + '/admin/api/session')]); log('Workers 起動');
    assert.equal((await adm('POST', '/login', { password: PASS })).status, 200);
    const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
    const c = await b.newContext({ ...devices['iPhone 13 landscape'] }); await c.grantPermissions(['clipboard-read', 'clipboard-write']); const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text().slice(0, 200)); });
    const url = `${GAME}/NIGHTFALL-RUNNER.html?nrdebug&nrapi=${encodeURIComponent(API)}`;
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__nrOnline && window.__nrOnline.enabled && window.__nrG && window.__nrG.gear, null, { timeout: 120000 }); log('ゲーム起動・オンライン有効');
    await p.waitForFunction(() => !!localStorage.getItem('nr-online'), null, { timeout: 30000 });
    const creds = await p.evaluate(() => JSON.parse(localStorage.getItem('nr-online'))); assert.ok(creds.id && creds.token);
    assert.equal(await p.evaluate(() => !!document.getElementById('nr-on-btn')), true, '#options に連絡ボタン');
    // 1) お問い合わせ（画面から送信）
    await p.evaluate(() => window.__nrOnline.ui.open('report'));
    await p.fill('#nr-on input[aria-label=件名]', '屋上で固まる'); await p.fill('#nr-on textarea', '屋上のはしから落ちると固まります。再現手順：ジャンプしてから前に進む');
    await p.check('#nr-on-consent'); await p.click('#nr-on button:has-text("送信する")');
    await p.waitForSelector('#nr-on .msg.ok', { timeout: 20000 }); log('報告を送信');
    const list = await adm('GET', '/reports?kind=bug'); assert.equal(list.body.items.length, 1);
    const rep = (await adm('GET', `/reports/${list.body.items[0].id}`)).body.report; assert.equal(rep.player_id, creds.id); assert.equal(rep.diag && rep.diag.ver, 'html-1', '診断情報（同意あり）');
    // 2) 返信メッセージ + プレゼント（武器）
    assert.equal((await adm('POST', `/reports/${rep.id}/reply`, { body: '再現できました。ありがとう！' })).status, 201);
    assert.equal((await adm('POST', '/gifts', { reportId: rep.id, item: { type: 'dragon' }, reason: 'バグ発見のお礼' })).status, 201);
    await p.evaluate(() => window.__nrOnline.poll()); await sleep(500);
    assert.equal(await p.evaluate(() => document.querySelector('#nr-on-btn i').textContent), '2', 'バッジ: 返信 1 + プレゼント 1');
    await p.evaluate(() => window.__nrOnline.ui.open('inbox'));
    assert.ok((await p.textContent('#nr-on .pane')).includes('再現できました'), '返信が受信箱に出る');
    const before = await p.evaluate(() => window.__nrG.gear.data().weapons.length);
    await p.evaluate(() => window.__nrOnline.ui.open('gifts'));
    await p.click('#nr-on .pane button:has-text("受け取る")'); await p.waitForSelector('#nr-on .msg.ok', { timeout: 20000 });
    const after = await p.evaluate(() => window.__nrG.gear.data().weapons.map((w) => w.type));
    assert.equal(after.length, before + 1); assert.equal(after.at(-1), 'dragon', '武器が持ち物に入る'); log('プレゼントを受け取り・武器が入った');
    assert.equal((await adm('GET', '/gifts?status=pending')).body.items.length, 0, 'サーバー側は受け取り済み');
    // 管理者限定（階級 8）の武器も、管理サイトから送れば同じ経路で受け取れ、使える
    assert.equal((await adm('POST', '/gifts', { playerId: creds.id, item: { type: 'wallet' }, reason: '管理者限定のテスト' })).status, 201);
    await p.evaluate(() => window.__nrOnline.poll()); await sleep(600);
    await p.evaluate(() => window.__nrOnline.ui.open('gifts'));
    await p.click('#nr-on .pane button:has-text("受け取る")'); await p.waitForSelector('#nr-on .msg.ok', { timeout: 20000 });
    assert.equal(await p.evaluate(() => window.__nrG.gear.data().weapons.at(-1).type), 'wallet', '管理者限定の武器が持ち物に入る');
    assert.equal(await p.evaluate(() => window.__nrX.tierName(8)), '管理者', '階級 8 は「管理者」と表示される');
    log('管理者限定の武器を受け取れた');
    // 持ち物いっぱいなら受け取りを断り、サーバー側は未受領のまま残る
    await adm('POST', '/gifts', { playerId: creds.id, item: { type: 'spear' }, reason: 'テスト' });
    await p.evaluate(() => { const d = window.__nrG.gear.data(); while (d.weapons.length < 20) d.weapons.push({ type: 'pipe', grade: 'std', mat: null, dur: -1 }); window.__nrG.gear.load(d); window.__nrOnline.poll(); }); await sleep(800);
    await p.evaluate(() => window.__nrOnline.ui.open('gifts')); await p.click('#nr-on .pane button:has-text("受け取る")'); await p.waitForSelector('#nr-on .msg.err');
    assert.match(await p.textContent('#nr-on .msg.err'), /いっぱい/); assert.equal((await adm('GET', '/gifts?status=pending')).body.items.length, 1, '断った分は未受領のまま');
    await p.evaluate(() => { const d = window.__nrG.gear.data(); d.weapons = d.weapons.slice(0, 3); window.__nrG.gear.load(d); });
    // 3) 引換コード
    const code = (await adm('POST', '/gifts', { code: true, item: { type: 'railgun' } })).body.code;
    // 画面の「🔑 コード」ボタンから開き、説明文つきでコピーされたコードも「貼り付け」で整形して入る
    await p.evaluate(() => window.__nrOnline.ui.close()); assert.equal(await p.locator('#nr-code-btn').count(), 1, '画面に「コード」ボタンがある');
    await p.evaluate((t) => navigator.clipboard.writeText(`運営からのコード → ${t.toLowerCase()} です`), code); await p.getByText('スキップ').first().click({ timeout: 3000 }).catch(() => {}); await sleep(1200); await p.click('#nr-code-btn');
    await p.click('#nr-on button:has-text("貼り付け")'); await p.waitForFunction(() => (document.querySelector('#nr-on input[aria-label=引換コード]') || {}).value, null, { timeout: 5000 }).catch(() => {}); assert.equal(await p.inputValue('#nr-on input[aria-label=引換コード]'), code, '貼り付けでコードが整って入る');
    await p.click('#nr-on button:has-text("引き換える")'); await p.waitForSelector('#nr-on .msg.ok', { timeout: 20000 });
    assert.equal(await p.evaluate(() => window.__nrG.gear.data().weapons.some((w) => w.type === 'railgun')), true, 'コードの武器が入る'); log('コード引換');
    await p.evaluate(() => window.__nrOnline.ui.close());
    // 3b) ゲームが知らない武器（古い版のゲームで新しいアイテムのコードを引き換えた場合）: 案内が出て、使用済みの分は端末に残り、版が合えば入る
    await p.evaluate(() => { const orig = window.__nrG.gear.load; window.__realLoad = orig; });
    const code2 = (await adm('POST', '/gifts', { code: true, item: { type: 'railgun' } })).body.code;
    await p.evaluate(() => { const g = window.__nrG.gear, real = g.load, n0 = g.data().weapons.length; g.load = (d) => real({ ...d, weapons: d.weapons.filter((w, i) => i < n0 || w.type !== 'railgun') }); window.__restoreLoad = () => { g.load = real; }; });   // 「railgun を知らない古い版」を真似る
    await p.click('#nr-code-btn'); await p.fill('#nr-on input[aria-label=引換コード]', code2); await p.click('#nr-on button:has-text("引き換える")'); await p.waitForSelector('#nr-on .msg.err', { timeout: 20000 });
    assert.match(await p.textContent('#nr-on .msg.err'), /古い版のため.*再読み込み/, '古い版の案内が出る');
    assert.equal(await p.evaluate(() => window.__nrOnline.pending.list().length), 1, '使用済みの分は端末に残る');
    await p.evaluate(() => { window.__restoreLoad(); }); await p.evaluate(() => window.__nrOnline.poll()); await sleep(1500);
    assert.equal(await p.evaluate(() => window.__nrOnline.pending.list().length), 0, '版が合えば自動で持ち物に入る');
    assert.equal(await p.evaluate(() => window.__nrG.gear.data().weapons.filter((w) => w.type === 'railgun').length), 2, '2 本目の railgun が入る'); log('古い版の案内と、あとから入ること');
    await p.evaluate(() => window.__nrOnline.ui.close());
    // 4) BAN: ゲームが止まる（理由と期限が出る）
    const ban = await adm('POST', `/players/${creds.id}/ban`, { reason: 'exploit' }); assert.equal(ban.status, 200); assert.ok(ban.body.days >= 1);
    await p.evaluate(() => window.__nrOnline.poll()); await p.waitForSelector('#nr-ban:not([hidden])', { timeout: 20000 });
    assert.match(await p.textContent('#nr-ban'), /停止/); log('BAN でオーバーレイ表示');
    assert.ok(await p.evaluate(() => !!localStorage.getItem('nr-ban')), 'BAN をキャッシュ');
    // 5) オフラインで再起動しても BAN は残る
    await p.route('**/127.0.0.1:8787/**', (r) => r.abort());
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('#nr-ban:not([hidden])', { timeout: 120000 }); log('オフライン再起動でも BAN 継続');
    // 6) 解除すると遊べる
    await p.unroute('**/127.0.0.1:8787/**'); assert.equal((await adm('POST', `/players/${creds.id}/unban`)).status, 200);
    await p.evaluate(() => window.__nrOnline.poll()); await p.waitForSelector('#nr-ban', { state: 'hidden', timeout: 20000 }); log('解除でオーバーレイが消える');
    // 7) 接続先なし（?nrapi 無し・設定空）では何も出ない
    const p2 = await c.newPage(); await p2.goto(`${GAME}/NIGHTFALL-RUNNER.html?nrdebug`, { waitUntil: 'domcontentloaded' });
    await p2.waitForFunction(() => window.__nrG && window.__nrG.gear, null, { timeout: 120000 }); await sleep(2000);
    assert.equal(await p2.evaluate(() => !!(window.__nrOnline && window.__nrOnline.enabled)), false); assert.equal(await p2.evaluate(() => !!document.getElementById('nr-on-btn')), false, '機能オフ時はボタンが無い');
    assert.deepEqual(errs, [], 'コンソールエラー'); console.log('\n全項目 合格');
  } catch (e) { console.error('失敗:', e.message, errs.slice(0, 3)); process.exitCode = 1; } finally { stop(); setTimeout(() => process.exit(), 1500); }   // ブラウザが残っていても終わる
})();
