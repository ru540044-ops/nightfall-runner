// 結合テスト: 管理サイトの「コマンドセンター」画面から、本物のゲームのレベルと HP を操作する。ログイン不要の最小ページで画面だけ動かす。本番にはつながない
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/command-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
process.env.NO_PROXY = '127.0.0.1,localhost'; process.env.no_proxy = '127.0.0.1,localhost';
const serve = (root, port, extra = {}) => http.createServer((q, r) => { const u = q.url.split('?')[0]; if (extra[u]) { r.writeHead(200, { 'content-type': extra[u][0] }); return r.end(extra[u][1]); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { const t = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(u)] || 'application/octet-stream'; r.writeHead(200, { 'content-type': t + '; charset=utf-8' }); r.end(d); } }); }).listen(port);
const HARNESS = '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href="/app.css"><link rel=stylesheet href="/css/command.css"><div id=toast></div><main id=view></main><script type=module>import {command} from "/js/views/command.js";await command(document.getElementById("view"),null,()=>true);window.ready=true</script>';
const game = serve(path.resolve('../external/nightfall-html/release'), 4377, { '/online-config.json': ['application/json', '{"api":""}'] });
const adm = serve(path.resolve('admin/public'), 4400, { '/harness.html': ['text/html', HARNESS] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const errs = []; const R = {};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: 1100, height: 760 } }); const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); p.on('console', (m) => m.type() === 'error' && !/404|Failed to load resource/.test(m.text()) && errs.push(m.text().slice(0, 200)));
  const tap = (text, sel = 'button') => p.evaluate(([text, sel]) => { const n = [...document.querySelectorAll(sel)].find((x) => x.textContent.includes(text) && x.offsetParent); if (!n) throw new Error('ボタンがない: ' + text); n.click(); }, [text, sel]);
  const G = () => p.frames().find((f) => /NIGHTFALL/.test(f.url()));
  const exact = (text) => p.evaluate((text) => { const n = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === text && x.offsetParent); if (!n) throw new Error('ボタンがない: ' + text); n.click(); }, text);
  const hist = () => p.evaluate(() => document.querySelector('.cc-hist').textContent);
  try {
    await p.addInitScript(() => localStorage.setItem('nr-admin-game', 'http://localhost:4377/NIGHTFALL-RUNNER.html?nrdebug'));
    await p.goto('http://127.0.0.1:4400/harness.html'); await p.waitForFunction(() => window.ready, null, { timeout: 15000 });
    await p.waitForFunction(() => /接続中/.test(document.querySelector('.tag').textContent), null, { timeout: 120000 }); R.connected = true;
    await G().evaluate(() => document.querySelector('button').click()); await G().evaluate(() => { window.__f = 0; window.__nrG.onUpdate(() => { window.__f++; }); }); await sleep(1500);
    // 現在値の表示
    await p.waitForFunction(() => /Lv \d+/.test(document.querySelector('.cc-live').textContent) && /\d+ \/ \d+/.test(document.querySelector('.cc-live').textContent), null, { timeout: 30000 });
    R.live0 = (await p.textContent('.cc-live')).replace(/\s+/g, ' ').slice(0, 90);
    // レベル: 入力 → ゲーム、+10 / -1
    await p.fill('input[aria-label="Lv (1〜50)"]', '20'); await tap('Lv を設定'); await p.waitForFunction(() => /Lv 20/.test(document.querySelector('.dv-msg').textContent), null, { timeout: 8000 });
    assert.equal(await G().evaluate(() => window.__nrG.level.lv), 20); await p.waitForFunction(() => /Lv 20/.test(document.querySelector('.cc-live').textContent), null, { timeout: 40000 });
    await exact('+10'); await p.waitForFunction(() => /Lv 30/.test(document.querySelector('.dv-msg').textContent), null, { timeout: 8000 }); assert.equal(await G().evaluate(() => window.__nrG.level.lv), 30);
    await exact('-1'); await p.waitForFunction(() => /Lv 29/.test(document.querySelector('.dv-msg').textContent), null, { timeout: 8000 }); assert.equal(await G().evaluate(() => window.__nrG.level.lv), 29); R.level = 29;
    // HP: 全回復 → 割合 → 数字 → 瀕死
    await tap('全回復'); await sleep(600); const full = await G().evaluate(() => ({ hp: window.__nrG.hp, max: window.__nrG.maxHp })); assert.equal(Math.round(full.hp), full.max); R.max = full.max;
    await tap('50%'); await sleep(600); const half = await G().evaluate(() => window.__nrG.hp); assert.ok(Math.abs(half - full.max / 2) <= 1.5, `50% が違う: ${half}`); R.half = Math.round(half);
    await p.fill('input[aria-label="今の HP"]', '33'); await tap('HP を設定'); await sleep(500); assert.equal(Math.round(await G().evaluate(() => window.__nrG.hp)), 33);
    await tap('瀕死'); await sleep(500); assert.equal(Math.round(await G().evaluate(() => window.__nrG.hp)), 1); await p.waitForFunction(() => document.querySelector('.cc-bar').dataset.low === '1', null, { timeout: 40000 }); R.low = true;
    // 最大 HP のボーナス
    await p.fill('input[aria-label="最大 HP ボーナス"]', '1000'); await tap('ボーナスを設定'); await sleep(600);
    const m1 = await G().evaluate(() => window.__nrG.maxHp); assert.equal(m1, full.max + 1000, '最大 HP に足される'); await p.waitForFunction((v) => document.querySelector('.cc-live').textContent.includes('/ ' + v), m1, { timeout: 40000 });
    await tap('全回復'); await sleep(500); assert.equal(Math.round(await G().evaluate(() => window.__nrG.hp)), m1); R.bonusMax = m1;
    await p.fill('input[aria-label="今の HP"]', '99999'); await tap('HP を設定'); await sleep(500); assert.equal(Math.round(await G().evaluate(() => window.__nrG.hp)), m1, '最大 HP を超えない');
    await tap('0 に戻す'); await sleep(600); assert.equal(await G().evaluate(() => window.__nrG.maxHp), full.max); assert.ok(await G().evaluate(() => window.__nrG.hp) <= full.max, 'ボーナスを戻すと HP も収まる');
    // 無敵・プリセット・履歴
    await tap('無敵: OFF'); await sleep(400); assert.equal(await G().evaluate(() => window.NRT.god), true);
    await tap('終盤'); await p.waitForFunction(() => /ボーナス \+2000/.test(document.querySelector('.cc-hist').textContent), null, { timeout: 15000 }); await sleep(600);
    assert.equal(await G().evaluate(() => window.__nrG.level.lv), 50); assert.ok((await G().evaluate(() => window.__nrG.maxHp)) >= 100 + (50 - 1) * 15 + 2000, '最大 HP = 式 + ボーナス 2000 以上'); R.preset = '終盤';
    const h = await hist(); assert.match(h, /Lv 50/); assert.match(h, /最大 HP ボーナス \+2000/); R.histLines = await p.locator('.cc-hist li').count(); assert.ok(R.histLines >= 3 && R.histLines <= 20);
    // 別の画面から来た命令は受けない（URL を許可されない所にすると何も起きない）
    await p.fill('input[aria-label="ゲームの URL"]', 'javascript:alert(1)'); await tap('つなぎ直す'); await sleep(300); assert.match(await p.textContent('.tag'), /URL が不/);
    // iPhone 幅: 縦に並ぶ・44px 以上
    const m = await b.newContext({ ...devices['iPhone 13'] }); const q = await m.newPage(); await q.addInitScript(() => localStorage.setItem('nr-admin-game', 'http://localhost:4377/NIGHTFALL-RUNNER.html?nrdebug'));
    await q.goto('http://127.0.0.1:4400/harness.html'); await q.waitForFunction(() => window.ready); const fb = await q.locator('.dv-frame').boundingBox(), sb = await q.locator('.dv-side').boundingBox(); assert.ok(sb.y >= fb.y + fb.height - 2, 'スマホ幅では縦に並ぶ');
    const small = await q.evaluate(() => [...document.querySelectorAll('button')].filter((n) => n.offsetParent && n.getBoundingClientRect().height < 44).length); assert.equal(small, 0, '44px 未満のボタンがある'); R.small = small;
    assert.deepEqual(errs, [], 'ページエラー'); console.log('合格', JSON.stringify(R));
  } catch (e) { const live = await p.evaluate(() => document.querySelector('.cc-live') && document.querySelector('.cc-live').textContent).catch(() => '?'); const f0 = await G().evaluate(() => window.__f).catch(() => -1); await sleep(4000); const gs = await G().evaluate(() => ({ f0, f1: window.__f, st: window.__nrAdmin && JSON.stringify(window.__nrAdmin.state && window.__nrAdmin.state()), hp: window.__nrG.hp, max: window.__nrG.maxHp, b: window.__nrHpBonus, txt: document.body.innerText.replace(/\s+/g, ' ').slice(0, 160), hidden: document.hidden, paused: window.__nrAdmin && window.__nrAdmin.state && window.__nrAdmin.state().paused })).catch(() => '?'); console.log('失敗:', e.message.slice(0, 400), live, JSON.stringify(gs), (e.stack.match(/cjs:\d+/) || [])[0], JSON.stringify(R), errs.slice(0, 3)); process.exitCode = 1; }
  await b.close(); game.close(); adm.close();
})();
