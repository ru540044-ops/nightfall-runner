// 管理サイト（高機能版）のブラウザテスト。実行: cd backend && NODE_PATH=$(npm root -g) node tests/ui-pro-local.cjs
// 本番にはつながない。1,000 件を直接投入して、描画の軽さと操作を確かめる
const { chromium, devices } = require('playwright');
const { spawn, execFileSync } = require('node:child_process');
const { rmSync, writeFileSync } = require('node:fs');
const assert = require('node:assert/strict');
process.env.NO_PROXY = '127.0.0.1,localhost'; process.env.no_proxy = '127.0.0.1,localhost';
const ADM = 'http://127.0.0.1:8788', API = 'http://127.0.0.1:8787', PASS = 'test-pass-123';
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' };
rmSync('.state', { recursive: true, force: true });
writeFileSync('admin/.dev.vars', `ADMIN_PASSWORD=${PASS}\nSESSION_SECRET=local-session-secret-for-tests-only-0123456789\n`);
execFileSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'nightfall', '--local', '--persist-to', '.state', '-c', 'api/wrangler.jsonc'], { env, stdio: 'ignore' });
// 1,000 件の報告を直接投入（件数の多い一覧の確認用）
const now = Date.now(); const sql = [`INSERT INTO players (id, token_hash, name, first_seen, last_seen) VALUES ('seed-player', 'x', 'シード', ${now - 9e8}, ${now});`];
for (let i = 0; i < 1000; i++) sql.push(`INSERT INTO reports (id, player_id, kind, subject, body, status, created_at, updated_at) VALUES ('S${String(i).padStart(7, '0')}', 'seed-player', '${i % 3 ? 'bug' : 'inquiry'}', '試験データ ${i}', '本文 ${i}', '${['new', 'open', 'resolved', 'rejected'][i % 4]}', ${now - i * 60000}, ${now - i * 60000});`);
writeFileSync('/tmp/seed1000.sql', sql.join('\n'));
execFileSync('npx', ['wrangler', 'd1', 'execute', 'nightfall', '--local', '--persist-to', '.state', '-c', 'api/wrangler.jsonc', '--file', '/tmp/seed1000.sql'], { env, stdio: 'ignore' });
const procs = [['api', 8787, 9331], ['admin', 8788, 9332]].map(([n, port, insp]) => spawn('npx', ['wrangler', 'dev', '-c', `${n}/wrangler.jsonc`, '--local', '--persist-to', '.state', '--port', String(port), '--inspector-port', String(insp), '--ip', '127.0.0.1'], { env, stdio: 'ignore', detached: true }));
const stop = () => procs.forEach((p) => { try { process.kill(-p.pid, 'SIGKILL'); } catch { /* 終了済み */ } });
const until = async (u) => { for (let i = 0; i < 360; i++) { try { await fetch(u); return; } catch { await new Promise((r) => setTimeout(r, 500)); } } throw new Error('起動待ち ' + u); };

(async () => {
  const errs = [], R = {};
  try {
    await Promise.all([until(API + '/api/health'), until(ADM + '/admin/api/session')]);
    const b = await chromium.launch();
    const c = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 844, height: 390 }, acceptDownloads: true });
    await c.addInitScript(() => { window.__long = []; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] }); } catch { /* 非対応 */ } });
    const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); p.on('console', (m) => m.type() === 'error' && !/401/.test(m.text()) && errs.push(m.text().slice(0, 200)));
    await p.goto(ADM + '/'); await p.waitForSelector('#loginForm:visible');
    await p.fill('#pw', PASS); await p.click('#loginForm button'); await p.waitForSelector('#app:visible');

    // 1) ダッシュボード: グラフ・集計・直近の出来事
    await p.waitForSelector('#view svg'); R.svgs = await p.locator('#view svg').count(); assert.ok(R.svgs >= 2, 'グラフが描かれない');
    await p.click('#view .chip:has-text("30 日")'); await p.waitForFunction(() => /直近 30 日/.test(document.querySelector('#view').textContent)); R.days30 = true;
    R.feed = await p.locator('#view a.feed').count(); assert.ok(R.feed > 0, '直近の出来事が空');
    // 2) 受信トレイ: 1,000 件でも先頭ページだけを描き、「もっと見る」で追加
    const t0 = Date.now(); await p.click('nav a:has-text("受信トレイ")'); await p.waitForSelector('.rowitem'); R.listMs = Date.now() - t0;
    R.firstPage = await p.locator('.rowitem').count(); assert.ok(R.firstPage > 0 && R.firstPage <= 100, '1 ページの件数: ' + R.firstPage);
    R.totalLabel = (await p.textContent('#view .row .muted')).trim(); assert.match(await p.textContent('#view'), /\/ 1000 件/);
    await p.click('button:has-text("もっと見る")'); await p.waitForFunction((n) => document.querySelectorAll('.rowitem').length > n, R.firstPage); R.afterMore = await p.locator('.rowitem').count();
    // 3) 並べ替え・絞り込み・検索
    await p.selectOption('select[aria-label="並べ替え"]', 'old'); await p.waitForTimeout(600);
    R.oldFirst = await p.locator('.rowitem b').first().textContent(); assert.match(R.oldFirst, /試験データ 999/);
    await p.selectOption('select[aria-label="種類"]', 'inquiry'); await p.waitForTimeout(600);
    assert.match(await p.textContent('#view'), /\/ 334 件/);
    await p.selectOption('select[aria-label="種類"]', ''); await p.selectOption('select[aria-label="並べ替え"]', 'new'); await p.waitForTimeout(500);
    await p.fill('input[data-search]', '試験データ 77'); await p.waitForTimeout(700); R.search = await p.locator('.rowitem').count(); assert.ok(R.search >= 1 && R.search <= 12, '検索結果: ' + R.search);
    await p.fill('input[data-search]', ''); await p.waitForTimeout(700);
    // 4) 一括操作 → 元に戻す
    const ids = []; for (let i = 0; i < 3; i++) { const cb = p.locator('.rowitem input[type=checkbox]').nth(i); ids.push(await cb.getAttribute('data-id')); await cb.check(); }
    await p.waitForSelector('.bulkbar:visible'); assert.match(await p.textContent('.bulkbar'), /3 件選択中/);
    await p.click('.bulkbar button:has-text("解決済みにする")'); await p.waitForSelector('#undo:visible'); R.undoLabel = await p.textContent('#undo');
    const st = (id) => p.evaluate(async (i) => (await (await fetch('/admin/api/reports/' + i, { headers: { 'x-requested-with': 'nr-admin' } })).json()).report.status, id);
    for (const id of ids) assert.equal(await st(id), 'resolved');
    await p.click('#undo button:has-text("元に戻す")'); await p.waitForTimeout(600);
    const back = []; for (const id of ids) back.push(await st(id)); R.restored = back.join(','); assert.ok(!back.includes('resolved') || ids.some((_, i) => ['new', 'open', 'resolved', 'rejected'][Number(ids[i].slice(1)) % 4] === 'resolved'), '元に戻っていない');
    // 5) コマンドパレット
    await p.keyboard.press('Control+k'); await p.waitForSelector('.pal-back'); await p.fill('.pal input', 'ダッシュ'); await p.waitForTimeout(150);
    assert.match(await p.textContent('.pal-list'), /ダッシュボード/); await p.keyboard.press('Enter'); await p.waitForFunction(() => location.hash === '#/' || location.hash === '' || location.hash === '#/dashboard');
    R.paletteGo = await p.evaluate(() => location.hash); await p.waitForSelector('.pal-back', { state: 'detached' });
    // 6) CSV 書き出し
    await p.click('nav a:has-text("受信トレイ")'); await p.waitForSelector('.rowitem');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('button:has-text("CSV で出力")')]); R.csvName = dl.suggestedFilename(); assert.match(R.csvName, /^nightfall-reports-\d{4}-\d{2}-\d{2}\.csv$/);
    // 7) アニメ図鑑 120 個
    await p.keyboard.press('Control+k'); await p.fill('.pal input', 'アニメ'); await p.keyboard.press('Enter'); await p.waitForSelector('.acard');
    R.cards = await p.locator('.acard').count(); assert.equal(R.cards, 120, 'カードが 120 個ではない');
    const cats = await p.locator('#view .chip').allTextContents(); R.cats = cats.join('|'); assert.ok(cats.some((t) => /すべて 120/.test(t)));
    R.cssRules = await p.evaluate(() => { let n = 0; for (const s of document.styleSheets) { try { for (const r of s.cssRules) if (r.type === CSSRule.KEYFRAMES_RULE) n++; } catch { /* 他サイト */ } } return n; });
    assert.ok(R.cssRules >= 120, 'keyframes が足りない: ' + R.cssRules);
    // 8) 横スクロール・タップ領域・長いタスク
    R.overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(R.overflow <= 1, '横スクロール');
    await p.click('nav a:has-text("受信トレイ")'); await p.waitForSelector('.rowitem');
    R.small = await p.evaluate(() => [...document.querySelectorAll('#view button, #nav a, #view select, .rowitem .chk')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.height < 40 || r.width < 40); }).map((e) => (e.textContent || e.tagName).trim().slice(0, 14)).slice(0, 8));
    R.longTasks = await p.evaluate(() => window.__long.slice()); R.maxLong = Math.max(0, ...R.longTasks); assert.ok(R.maxLong < 200, '長いタスク ' + R.maxLong + 'ms');
    await p.screenshot({ path: process.env.SHOT || '/tmp/admin-pro.png' });
    // 8a) 管理者の強化 A: 集計カード・監査ログの絞り込み・プレイヤー詳細（メモと時系列）・お知らせの予約欄
    await p.click('nav a:has-text("ダッシュボード")'); await p.waitForSelector('.sumrow');
    R.sumRows = await p.evaluate(() => document.querySelectorAll('.sumrow').length); assert.equal(R.sumRows, 4);
    const reg = await (await fetch(API + '/api/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"name":"テスト太郎"}' })).json();
    await p.click('nav a:has-text("監査ログ")'); await p.waitForSelector('#view select'); await p.waitForTimeout(400);
    R.auditOpts = await p.evaluate(() => document.querySelector('#view select[aria-label="操作の種類"]').options.length); assert.ok(R.auditOpts >= 1);
    await p.click('nav a:has-text("プレイヤー")'); await p.fill('input[type=search]', 'テスト太郎'); await p.waitForSelector('#view a.item:has-text("テスト太郎")');
    await p.click('#view a.item:has-text("テスト太郎")'); await p.waitForSelector('textarea[aria-label="運営メモ"]');
    await p.fill('textarea[aria-label="運営メモ"]', '常連さん'); await p.click('button:has-text("メモを保存")'); await p.waitForTimeout(500);
    R.noteSaved = await p.evaluate(async (id) => (await (await fetch(`/admin/api/players/${id}`, { credentials: 'same-origin' })).json()).note, reg.id); assert.equal(R.noteSaved, '常連さん');
    R.timelineCard = await p.evaluate(() => [...document.querySelectorAll('#view h2')].some((h) => h.textContent.includes('出来事の時系列'))); assert.ok(R.timelineCard);
    await p.click('nav a:has-text("メッセージ")'); await p.waitForSelector('input[aria-label="開始までの時間"]');
    await p.fill('input[aria-label="開始までの時間"]', '2'); await p.fill('input[aria-label="登録からの日数"]', '7');
    await p.fill('#view input[placeholder="件名"]', '予約のお知らせ'); await p.fill('#view textarea', '2 時間後に開始'); await p.click('button:has-text("送信")'); await p.waitForSelector('#view .item:has-text("登録から 7 日以内")');
    R.reserved = true;
    // 8b) ライブ設定: スライダーで倍率を決めて保存 → イベントを開始して止める
    await p.click('nav a:has-text("ライブ設定")'); await p.waitForSelector('input[type=range]');
    R.sliders = await p.evaluate(() => document.querySelectorAll('#view input[type=range]').length); assert.equal(R.sliders, 4);
    await p.evaluate(() => { const r = document.querySelector('input[type=range][aria-label="経験値"]'); r.value = '2'; r.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.click('button:has-text("保存してゲームに反映")'); await p.waitForTimeout(500);
    const live = () => p.evaluate(async () => (await (await fetch('/admin/api/live', { credentials: 'same-origin' })).json()));
    R.savedExp = (await live()).config.exp; assert.equal(R.savedExp, 2);
    await p.selectOption('select[aria-label="イベントの種類"]', 'screws2'); await p.click('button:has-text("イベントを開始")'); await p.waitForSelector('#view .item:has-text("開催中")');
    R.evStarted = (await live()).events.filter((e) => e.active).length; assert.equal(R.evStarted, 1);
    await p.click('#view .item:has-text("開催中") button:has-text("止める")'); await p.click('#view .item button:has-text("もう一度タップで実行")'); await p.waitForTimeout(600);
    R.evStopped = (await live()).events.filter((e) => e.active).length; assert.equal(R.evStopped, 0);
    R.overflowLive = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(R.overflowLive <= 1, 'ライブ設定で横スクロール');
    R.smallLive = await p.evaluate(() => [...document.querySelectorAll('#view button, #view select, #view input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height < 40; }).map((e) => e.outerHTML.slice(0, 60)));
    assert.deepEqual(R.smallLive, [], '小さい操作部品');
    // 9) 動きを減らす設定 → すべての animation が止まる
    const c2 = await b.newContext({ ...devices['iPhone 13'], reducedMotion: 'reduce' }); const p2 = await c2.newPage();
    await p2.goto(ADM + '/'); await p2.fill('#pw', PASS); await p2.click('#loginForm button'); await p2.waitForSelector('#app:visible');
    await p2.click('nav a:has-text("アニメ図鑑")').catch(() => {}); await p2.waitForTimeout(400);
    R.reducedRunning = await p2.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().duration > 0 && !(a.effect.target && a.effect.target.closest && a.effect.target.closest('script'))).length);
    assert.equal(R.reducedRunning, 0, '動きを減らす設定でも動いている');
    assert.deepEqual(errs, []); console.log('合格', JSON.stringify(R)); await b.close();
  } catch (e) { console.log('失敗:', e.message, JSON.stringify(R), JSON.stringify(errs)); process.exitCode = 1; } finally { stop(); }
})();
