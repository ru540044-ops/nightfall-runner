// 管理画面の UI テスト（Playwright が使える環境用）。実行: cd backend && NODE_PATH=$(npm root -g) node tests/ui-local.cjs
const { chromium, devices } = require('playwright');
const { spawn, execFileSync } = require('node:child_process');
const { rmSync, writeFileSync } = require('node:fs');
const assert = require('node:assert/strict');
process.env.NO_PROXY = '127.0.0.1,localhost';
const API = 'http://127.0.0.1:8787', ADM = 'http://127.0.0.1:8788', PASS = 'test-pass-123';
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' };
rmSync('.state', { recursive: true, force: true });
writeFileSync('admin/.dev.vars', `ADMIN_PASSWORD=${PASS}\nSESSION_SECRET=local-session-secret-for-tests-only-0123456789\n`);
execFileSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'nightfall', '--local', '--persist-to', '.state', '-c', 'api/wrangler.jsonc'], { env, stdio: 'ignore' });
const procs = [['api', 8787, 9331], ['admin', 8788, 9332]].map(([n, port, insp]) => spawn('npx', ['wrangler', 'dev', '-c', `${n}/wrangler.jsonc`, '--local', '--persist-to', '.state', '--port', String(port), '--inspector-port', String(insp), '--ip', '127.0.0.1'], { env, stdio: 'ignore', detached: true }));
const stop = () => procs.forEach((p) => { try { process.kill(-p.pid, 'SIGKILL'); } catch { /* 終了済み */ } });
const until = async (u) => { for (let i = 0; i < 360; i++) { try { await fetch(u); return; } catch { await new Promise((r) => setTimeout(r, 500)); } } throw new Error('起動待ち ' + u); };
const pub = async (p, path, body) => (await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(p ? { 'x-player-id': p.id, 'x-player-token': p.token } : {}) }, body: JSON.stringify(body || {}) })).json();

(async () => {
  const errs = [], R = {};
  try {
    await Promise.all([until(API + '/api/health'), until(ADM + '/admin/api/session')]);
    const A = await pub(null, '/api/register', { name: 'たろう' });
    const XSS = '<img src=x onerror="window.__xss=1"><script>window.__xss=2</script>';
    await pub(A, '/api/reports', { kind: 'bug', subject: XSS, body: XSS + '\n本文です', contact: 'a@example.com', consent: true, diag: { fps: 28 } });
    await pub(A, '/api/reports', { kind: 'inquiry', subject: '遊び方', body: '操作を教えてください' });
    const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] }); await c.grantPermissions(['clipboard-read', 'clipboard-write']); const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); p.on('console', (m) => m.type() === 'error' && !/401/.test(m.text()) && errs.push(m.text().slice(0, 200)));
    await p.goto(ADM + '/');
    await p.waitForSelector('#loginForm:visible');
    await p.fill('#pw', 'wrong'); await p.click('#loginForm button'); await p.waitForFunction(() => document.getElementById('loginMsg').textContent.includes('違います'));
    await p.fill('#pw', PASS); await p.click('#loginForm button'); await p.waitForSelector('#app:visible');
    await p.waitForFunction(() => /新着の報告/.test((document.querySelector('#view .grid') || {}).textContent || ''), null, { timeout: 15000 });
    R.dash = await p.textContent('#view .grid');
    assert.match(R.dash, /2.*新着の報告|新着の報告/);
    await p.click('nav a:has-text("受信トレイ")'); await p.waitForSelector('.item');
    R.listCount = await p.locator('#view a.item').count(); assert.equal(R.listCount, 2);
    R.xss = await p.evaluate(() => window.__xss); assert.equal(R.xss, undefined, 'XSS が実行された');
    R.subjectShown = await p.locator('#view a.item b', { hasText: '<img' }).first().textContent(); assert.ok(R.subjectShown.includes('<script>'), '悪意のある件名は文字として表示される（実行されない）');
    await p.locator('#view a.item', { hasText: '<img' }).click(); await p.waitForSelector('text=診断情報');
    assert.equal(await p.evaluate(() => window.__xss), undefined);
    await p.fill('textarea[placeholder="プレイヤーの受信箱に届く返信"]', '確認しました。ありがとう'); await p.click('text=返信を送る'); await p.waitForSelector('text=確認しました。ありがとう');
    await p.selectOption('select[aria-label="武器"]', 'dragon'); await p.click('text=この報告者にプレゼントを付与'); await p.waitForSelector('text=受け取り待ち');
    R.granted = true;
    await p.click('text=このプレイヤーを BAN する'); await p.waitForSelector('text=自動の期間');
    R.preview = await p.locator('#view p.muted', { hasText: '自動の期間' }).textContent(); assert.match(R.preview, /1日間/);
    await p.click('button:has-text("BAN する")'); await p.click('button:has-text("もう一度タップ")'); await p.waitForSelector('.tag.ban');
    R.banned = await p.locator('.tag.ban').first().textContent(); assert.match(R.banned, /BAN中/);
    await p.click('text=BAN を解除する'); await p.click('button:has-text("もう一度タップ")'); await p.waitForSelector('text=現在 BAN されていません');
    await p.click('nav a:has-text("メッセージ")'); await p.fill('input[placeholder="件名"]', '全員へのお知らせ'); await p.fill('textarea', 'ありがとう'); await p.click('button:has-text("送信")'); await p.waitForSelector('text=全員宛て');
    await p.click('nav a:has-text("プレゼント")'); await p.selectOption('select[aria-label="武器"]', 'railgun'); await p.click('button:has-text("引換コードを発行")'); await p.waitForSelector('text=発行しました:');
    R.code = (await p.locator('p.ok').textContent()).match(/[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}/)?.[0]; assert.ok(R.code);
    await p.click('button:has-text("コードをコピー")'); R.copied = await p.evaluate(() => navigator.clipboard.readText()); assert.equal(R.copied, R.code, '発行したコードだけがコピーされる');
    await p.click('.item button.copy').catch(() => {}); // 一覧の「コピー」（未使用のコード）
    await p.click('nav a:has-text("監査ログ")'); await p.waitForSelector('tbody tr'); R.audit = await p.locator('tbody tr').count(); assert.ok(R.audit >= 5);
    R.overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(R.overflow <= 1, '横スクロールが出ている');
    await p.screenshot({ path: process.env.SHOT || '/tmp/admin-ui.png', fullPage: false });
    await p.click('#logout'); await p.waitForSelector('#loginForm:visible');
    assert.deepEqual(errs, []);
    console.log('合格', JSON.stringify(R)); await b.close();
  } catch (e) { console.log('失敗:', e.message, JSON.stringify(R), JSON.stringify(errs)); process.exitCode = 1; } finally { stop(); }
})();
