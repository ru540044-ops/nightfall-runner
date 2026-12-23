// 結合テスト: 管理サイトの「開発ツール」画面（別の URL）から、本物のゲームを操作する。ログイン不要の最小ページで画面だけ動かす。本番にはつながない
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/devtools-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
process.env.NO_PROXY = '127.0.0.1,localhost'; process.env.no_proxy = '127.0.0.1,localhost';
const serve = (root, port, extra = {}) => http.createServer((q, r) => { const u = q.url.split('?')[0]; if (extra[u]) { r.writeHead(200, { 'content-type': extra[u][0] }); return r.end(extra[u][1]); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { const t = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(u)] || 'application/octet-stream'; r.writeHead(200, { 'content-type': t + '; charset=utf-8' }); r.end(d); } }); }).listen(port);
const HARNESS = '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href="/app.css"><link rel=stylesheet href="/css/devtools.css"><div id=toast></div><main id=view></main><script type=module>import {devtools} from "/js/views/devtools.js";await devtools(document.getElementById("view"),null,()=>true);window.ready=true</script>';
const game = serve(path.resolve('../external/nightfall-html/release'), 4377, { '/online-config.json': ['application/json', '{"api":""}'] });
const adm = serve(path.resolve('admin/public'), 4400, { '/harness.html': ['text/html', HARNESS] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const errs = []; const R = {};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: 1100, height: 760 } }); const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); p.on('console', (m) => m.type() === 'error' && !/404|Failed to load resource/.test(m.text()) && errs.push(m.text().slice(0, 200)));
  const tap = (text, sel = 'button') => p.evaluate(([text, sel]) => { const n = [...document.querySelectorAll(sel)].find((x) => x.textContent.includes(text)); if (!n) throw new Error('ボタンがない: ' + text); n.click(); }, [text, sel]);
  const G = () => p.frames().find((f) => /NIGHTFALL/.test(f.url()));
  try {
    await p.addInitScript(() => localStorage.setItem('nr-admin-game', 'http://localhost:4377/NIGHTFALL-RUNNER.html?nrdebug'));
    await p.goto('http://127.0.0.1:4400/harness.html'); await p.waitForFunction(() => window.ready, null, { timeout: 15000 });
    await p.waitForFunction(() => /接続中/.test(document.querySelector('.tag').textContent), null, { timeout: 120000 }); R.connected = true;
    await G().evaluate(() => document.querySelector('button').click()); await sleep(1500);
    // 起動直後は、影や材質の準備で画面が何度か止まる（遅い機械で 15 秒 + 7 秒）。続けて 6 コマが 2.5 秒以内に描けるまで待ってから操作する
    await G().evaluate(() => new Promise((ok, ng) => { const t0 = Date.now(); let last = t0, n = 0; const f = () => { const t = Date.now(); n = t - last < 2500 ? n + 1 : 0; last = t; if (n >= 6 && t - t0 > 3000) ok(); else if (t - t0 > 120000) ng(new Error('ゲームが落ち着かない')); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    await p.waitForFunction(() => document.querySelectorAll('.dv-perf .item').length >= 6, null, { timeout: 30000 }); R.cards = await p.locator('.dv-perf .item').count();
    assert.ok(await p.locator('.dv-sliders input[type=range]').count() >= 20, 'SPEC からスライダーが作られる'); R.sliders = await p.locator('.dv-sliders input[type=range]').count();
    // チート（画面の入力 → ゲームの値）
    await p.fill('input[aria-label="Lv (1〜50)"]', '15'); await tap('Lv を設定'); await p.waitForFunction(() => /Lv 15/.test(document.querySelector('.dv-msg').textContent), null, { timeout: 30000 }).catch(async () => { throw new Error('メッセージ: ' + await p.textContent('.dv-msg')); }); assert.equal(await G().evaluate(() => window.__nrX.lv()), 15);
    await p.fill('input[aria-label=ネジ]', '777'); const s0 = await G().evaluate(() => window.__nrG.gear.data().scrap); await tap('ネジを加える'); await sleep(500); assert.equal(await G().evaluate(() => window.__nrG.gear.data().scrap), s0 + 777);
    await p.selectOption('select[aria-label=武器]', 'dragon'); await tap('この武器を入れる'); await sleep(500); assert.ok(await G().evaluate(() => window.__nrG.gear.data().weapons.some((w) => w.type === 'dragon')));
    await tap('無敵: OFF'); await sleep(400); assert.equal(await G().evaluate(() => window.NRT.god), true); R.god = await p.textContent('button:has-text("無敵:")'); assert.match(R.god, /ON/);
    // ショートカット（H = 全回復）
    await G().evaluate(() => { window.__nrG.hp = 5; }); await p.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', bubbles: true }))); await sleep(600); assert.equal(await G().evaluate(() => window.__nrG.hp), await G().evaluate(() => window.__nrG.maxHp)); R.key = 'h ok';
    // 敵・ワープ・時間
    await tap('敵', 'summary'); await p.selectOption('select[aria-label=敵の種類]', 'runner'); await tap('出す'); await sleep(600);
    R.near = await G().evaluate(() => { const q = window.__nrX.player().p; return window.__nrX.agents().filter((a) => !a.dead && a.hunt && a.type === 'runner' && a.p.distanceTo(q) < 22).length; }); assert.ok(R.near >= 3, '敵が近くに出る');
    await tap('敵を全部消す'); await sleep(600); assert.equal(await G().evaluate(() => window.__nrX.agents().filter((a) => !a.dead && !a.gone).length), 0);
    await tap('ワープ', 'summary'); await tap('スタート'); await sleep(500); assert.equal(await G().evaluate(() => Math.round(window.__nrG.player.p.x)), 0);
    await tap('時間', 'summary'); await p.selectOption('select[aria-label=ゲームの速度]', '2'); await sleep(500); assert.equal(await G().evaluate(() => window.__nrTime.k), 2); await p.selectOption('select[aria-label=ゲームの速度]', '1');
    // 計測・ログ
    const txt = await p.textContent('.dv-perf'); assert.match(txt, /FPS/); assert.match(txt, /ドローコール/); R.perf = txt.replace(/\s+/g, ' ').slice(0, 120);
    const calls = await p.evaluate(() => [...document.querySelectorAll('.dv-perf .item')].find((n) => /ドローコール/.test(n.textContent)).querySelector('b').textContent); assert.ok(+calls > 0, 'ドローコールが測れている: ' + calls); R.calls = +calls;
    await tap('ログ', 'summary'); await p.waitForFunction(() => document.querySelectorAll('.dv-l').length >= 3); R.logLines = await p.locator('.dv-l').count();
    await G().evaluate(() => { setTimeout(() => { throw new Error('テスト用のエラー'); }, 0); }); await p.waitForSelector('.dv-l.err', { timeout: 30000 }); R.errLine = true;
    // 調整値・プリセット
    // 攻撃アニメ図鑑: 120 個のボタンが並び、押すとゲームで再生される。欠損表現・縄の操作も届く
    await tap('攻撃アニメ図鑑', 'summary'); await p.waitForFunction(() => document.querySelectorAll('.dv-anim').length === 120, null, { timeout: 20000 }); R.animButtons = 120;
    await tap('7. 稲妻落とし', '.dv-anim'); await p.waitForFunction(() => /攻撃アニメ 7\/120/.test(document.querySelector('.dv-msg').textContent), null, { timeout: 30000 }); R.animPlay = true;
    assert.ok(await G().evaluate(() => window.__nrAnim.playing || window.__nrAnim.current.id === 'overhead-7'), 'ゲームで再生された');
    await tap('欠損表現・縄', 'summary'); await p.selectOption('select[aria-label=欠損表現]', 'soft'); await p.waitForFunction(() => /控えめ/.test(document.querySelector('.dv-msg').textContent), null, { timeout: 30000 });
    assert.equal(await G().evaluate(() => window.__nrDis.mode), 'soft'); R.goreSet = 'soft';
    await p.fill('input[aria-label=縄の数]', '4'); await tap('縄を足す'); await p.waitForFunction(() => /縄 \+4/.test(document.querySelector('.dv-msg').textContent), null, { timeout: 30000 });
    assert.equal(await G().evaluate(() => window.__nrRope.count()), 4); R.ropeCheat = 4;
    await tap('調整値', 'summary'); const run = p.locator('.dv-slider input[data-key=run]'); await run.evaluate((n) => { n.value = '12'; n.dispatchEvent(new Event('input')); n.dispatchEvent(new Event('change')); }); await sleep(500);
    assert.equal(await G().evaluate(() => window.__nrAdmin.tune().run), 12); assert.match(await p.textContent('.dv-diff'), /既定との差 1 件/);
    await p.fill('input[aria-label=プリセット名]', 'はやい'); await tap('今の値を保存'); await sleep(300); await tap('既定に戻す'); await p.waitForFunction(() => /既定と同じ/.test(document.querySelector('.dv-diff').textContent), null, { timeout: 20000 });
    await p.selectOption('select[aria-label=プリセット]', 'はやい'); await tap('呼び出す'); await p.waitForFunction(() => /既定との差 1 件/.test(document.querySelector('.dv-diff').textContent), null, { timeout: 20000 }); R.preset = 'ok';
    // iPhone 幅: 縦に並ぶ・44px 以上のボタン
    const m = await b.newContext({ ...devices['iPhone 13'] }); const q = await m.newPage(); await q.addInitScript(() => localStorage.setItem('nr-admin-game', 'http://localhost:4377/NIGHTFALL-RUNNER.html?nrdebug'));
    await q.goto('http://127.0.0.1:4400/harness.html'); await q.waitForFunction(() => window.ready); const fb = await q.locator('.dv-frame').boundingBox(), sb = await q.locator('.dv-side').boundingBox(); assert.ok(sb.y >= fb.y + fb.height - 2, 'スマホでは、ゲームの下に操作パネル'); assert.ok(fb.width <= 390);
    const small = await q.evaluate(() => [...document.querySelectorAll('button')].filter((n) => n.offsetParent && n.getBoundingClientRect().height < 44).length); assert.equal(small, 0, '44px 未満のボタンがある'); R.mobile = 'ok';
    // 間違った URL（許可されないゲーム）には、何も起きない
    await p.fill('input[aria-label="ゲームの URL"]', 'javascript:alert(1)'); await tap('つなぎ直す'); await sleep(300); assert.match(await p.textContent('.tag'), /URL が不正/); R.badUrl = 'rejected';
    assert.deepEqual(errs.filter((e) => !/テスト用のエラー/.test(e)), [], 'ページエラー'); console.log('合格', JSON.stringify(R));
  } catch (e) { console.log('失敗:', e.message.slice(0, 400), (e.stack.match(/cjs:\d+/) || [])[0], JSON.stringify(R), errs.slice(0, 3)); process.exitCode = 1; }
  await b.close(); game.close(); adm.close();
})();
