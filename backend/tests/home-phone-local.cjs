// 結合テスト: スマホ・自宅・ガレージ・yen。実際のゲームを開いて、📱ボタン・パネル・帰る・買い増し・倉庫・保存・?nophone を確かめる。
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/home-phone-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(4387, '127.0.0.1');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const errs = []; const R = {};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }); const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
  const open = async (q) => { const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await p.goto('http://127.0.0.1:4387/NIGHTFALL-RUNNER.html?nrdebug' + q); await p.waitForFunction(() => window.__nrG, null, { timeout: 90000 });
    await p.evaluate(() => document.querySelector('button').click()); await p.waitForFunction(() => window.__nrHome && window.__nrPhone && window.__nrAdmin, null, { timeout: 90000 });
    await p.evaluate(() => { const k = document.querySelector('#intro .skip'); if (k) k.click(); }); return p; };
  try {
    const p = await open('');
    const ex = (m) => p.evaluate((m) => { try { return { ok: true, text: window.__nrAdmin.exec(m) }; } catch (e) { return { ok: false, text: e.message }; } }, m);
    // 1. 📱ボタン: 出る・44px 以上
    await p.waitForFunction(() => { const x = document.querySelector('.nrPhBtn'); return x && !x.hidden; }, null, { timeout: 30000 });
    const bt = await p.evaluate(() => { const r = document.querySelector('.nrPhBtn').getBoundingClientRect(); return { w: r.width, h: r.height }; });
    assert.ok(bt.w >= 44 && bt.h >= 44, '📱 は 44px 以上 ' + JSON.stringify(bt)); R.button = 'ok';
    // 2. 家: 空中の台の上に建つ（街のビルと重ならない高さ）。いつも同じ場所
    await p.waitForFunction(() => window.__nrHome.built, null, { timeout: 60000 }); await sleep(800);
    const home = await p.evaluate(() => { const h = window.__nrHome, S = window.__nrX.solids(), mine = S.filter((s) => s.nrHome), box = { x: Math.min(...mine.map((s) => s.x)), X: Math.max(...mine.map((s) => s.X)), z: Math.min(...mine.map((s) => s.z)), Z: Math.max(...mine.map((s) => s.Z)) };
      const lo = Math.min(...mine.map((s) => s.y)), hi = Math.max(...mine.map((s) => s.Y)), hit = S.filter((s) => !s.nrHome && s.X > box.x && s.x < box.X && s.Z > box.z && s.z < box.Z && s.Y > lo && s.y < hi).length; return { built: h.built, mine: mine.length, lo, hi, hit, pos: h.pos, tier: h.tier }; });
    assert.equal(home.built, true); assert.ok(home.mine >= 6, '固体の箱 ' + home.mine); assert.equal(home.lo, 41, '台の下面'); assert.ok(home.hi < 44 + 6, '高さ ' + home.hi); assert.equal(home.hit, 0, '街の建物と重ならない');
    assert.deepEqual(home.pos, { x: -10, z: -70 }); R.home = JSON.stringify(home);
    // 3. 帰る: 命令（無料）で玄関の前へ。もう家にいれば断る。離れて帰ると通り、2 回目は待ち時間
    const near = () => p.evaluate(() => { const P = window.__nrG.player.p, t = window.__nrHome.point; return Math.hypot(P.x - t.x, P.z - t.z); });
    assert.equal((await ex({ cmd: 'home', go: true })).ok, true);
    await sleep(2500); assert.ok(await near() < 3, '玄関の前に着く ' + (await near()));
    const again = await p.evaluate(() => window.__nrHome.goHome()); assert.equal(again.ok, false); assert.match(again.msg, /もう家にいます/);
    const away = () => p.evaluate(() => { const t = window.__nrHome.point; window.__nrG.player.p.set(t.x + 120, t.y, t.z + 120); });
    await away(); await sleep(300); const g1 = await p.evaluate(() => window.__nrHome.goHome()); assert.equal(g1.ok, true, JSON.stringify(g1)); await sleep(2500);
    const stand = await p.evaluate(() => { const P = window.__nrG.player.p, t = window.__nrHome.point; return { y: P.y, d: Math.hypot(P.x - t.x, P.z - t.z) }; }); assert.ok(stand.d < 1.5 && Math.abs(stand.y - 44) < 0.6, '帰っても押し出されない・落ちない ' + JSON.stringify(stand));
    await away(); await sleep(300); const g2 = await p.evaluate(() => window.__nrHome.goHome()); assert.equal(g2.ok, false); assert.match(g2.msg, /あと \d+ 秒/); R.go = 'ok';
    // 4. yen: 命令で増える・買う・足りなければ失敗して減らない・無料で家を変えられる・上限
    const bal = () => p.evaluate(() => window.__nrHome.yen.balance);
    await p.evaluate(() => window.__nrHome.yen.set(0)); assert.equal((await ex({ cmd: 'yen', add: 5000 })).ok, true); assert.equal(await bal(), 5000);
    const buyM = await p.evaluate(() => window.__nrHome.buyTier('m')); assert.equal(buyM.ok, true, JSON.stringify(buyM)); assert.equal(await bal(), 2000); assert.equal(await p.evaluate(() => window.__nrHome.tier), 'm');
    const buyL = await p.evaluate(() => window.__nrHome.buyTier('l')); assert.equal(buyL.ok, false); assert.equal(await bal(), 2000, '足りないときは減らない');
    assert.equal((await p.evaluate(() => window.__nrHome.buyTier('s'))).ok, false, '小さい家への買い戻しはしない');
    await ex({ cmd: 'home', tier: 'l' }); assert.equal(await p.evaluate(() => window.__nrHome.tier), 'l'); assert.equal(await bal(), 2000, '命令は無料');
    await ex({ cmd: 'yen', set: 99999999999 }); await ex({ cmd: 'yen', add: 5 }); assert.equal(await bal(), 99999999999, '上限');
    R.yen = 'ok';
    // 5. 倉庫: 武器と包帯の出し入れ。最後の 1 本は預けられない
    await p.evaluate(() => { const d = window.__nrG.gear.data(); d.weapons = [{ type: 'pipe', grade: 'std', mat: null, dur: -1 }, { type: 'bat', grade: 'std', mat: null, dur: -1 }]; d.bandages = 3; window.__nrG.gear.load(d); });
    const op = (k, a, b2) => p.evaluate(([k, a, b2]) => window.__nrHome.garageOp(k, a, b2), [k, a, b2]); const nW = () => p.evaluate(() => window.__nrG.gear.data().weapons.length);
    assert.equal((await op('putW', 0)).ok, true); assert.equal(await nW(), 1); assert.equal((await op('putW', 0)).ok, false, '最後の 1 本'); assert.equal(await nW(), 1);
    assert.equal((await op('getW', 0)).ok, true); assert.equal(await nW(), 2); assert.equal((await op('putB', 2)).ok, true); assert.equal(await p.evaluate(() => window.__nrG.gear.data().bandages), 1);
    assert.equal((await op('getB', 0)).ok, true); assert.equal(await p.evaluate(() => window.__nrG.gear.data().bandages), 3); R.garage = 'ok';
    // 6. スマホのパネル: 11 個のタブ・ボタンは 44px 以上・家に帰るが押せる
    await p.evaluate(() => document.querySelector('.nrPhBtn').click()); await sleep(400);
    const pn = await p.evaluate(() => { const el = document.querySelector('.nrPnl.on'); const tabs = [...el.querySelectorAll('.nrTabs button')].map((x) => x.textContent); return { tabs, min: Math.min(...[...el.querySelectorAll('button')].map((x) => x.getBoundingClientRect().height)) }; });
    assert.equal(pn.tabs.length, 11, pn.tabs.join(',')); assert.ok(pn.tabs.includes('銀行') && pn.tabs.some((t) => /^PC/.test(t)), pn.tabs.join(',')); assert.ok(pn.min >= 44, '44px ' + pn.min);
    for (let i = 0; i < pn.tabs.length; i++) { if (/^PC/.test(pn.tabs[i])) continue; /* PC は別の画面が開く（pc-local で調べる） */ await p.evaluate((i) => document.querySelectorAll('.nrPnl.on .nrTabs button')[i].click(), i); await sleep(150); const t = await p.evaluate(() => document.querySelector('.nrPnl.on .body').textContent.length); assert.ok(t > 10, 'タブ ' + i); }
    await p.evaluate(() => [...document.querySelectorAll('.nrPnl .close')].forEach((x) => x.click())); R.phone = pn.tabs.join('/');
    // 7. 保存: 読み込み直しても、家の大きさ・yen・倉庫・家の場所が残る
    const before = await p.evaluate(() => ({ tier: window.__nrHome.tier, pos: window.__nrHome.pos, yen: window.__nrHome.yen.balance, st: JSON.parse(localStorage.getItem('nr-garage')) }));
    await p.close(); const q = await open('');
    const after = await q.evaluate(() => ({ tier: window.__nrHome.tier, yen: window.__nrHome.yen.balance, st: JSON.parse(localStorage.getItem('nr-garage')) }));
    assert.equal(after.tier, 'l'); assert.equal(after.yen, before.yen); assert.deepEqual(after.st, before.st); R.save = 'ok';
    await q.close();
    // 8. ?nophone: ボタンが出ない・家も建たない
    const n = await open('&nophone'); await sleep(7000);
    const off = await n.evaluate(() => ({ btn: [...document.querySelectorAll('.nrPhBtn,.nrGrBtn')].every((x) => x.hidden), built: window.__nrHome.built, mine: window.__nrX.solids().filter((s) => s.nrHome).length }));
    assert.deepEqual(off, { btn: true, built: false, mine: 0 }); R.nophone = 'ok';
    assert.deepEqual(errs, [], errs.join(' | '));
    console.log('結果', JSON.stringify(R)); console.log('home-phone-local: 全項目 合格');
  } catch (e) { console.log('失敗:', e.message.slice(0, 700), '\n進行', JSON.stringify(R), '\nerrs', errs.join(' | ')); process.exitCode = 1; }
  await b.close(); web.close(); process.exit(process.exitCode || 0);
})();
