// 結合テスト: 乗り物（スマホ）。運転中に押すボタン（アクセル・降りる・視点）が、他の部品に隠れていない。アクセルのタッチで進む。降りられる。
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/drive-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(4379);
const R = {}; const errs = [];
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage();
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  try {
    await p.goto('http://127.0.0.1:4379/NIGHTFALL-RUNNER.html?nrdebug&dev=0');
    await p.waitForFunction(() => document.querySelector('button'), null, { timeout: 90000 }); await p.evaluate(() => document.querySelector('button').click());
    await p.waitForFunction(() => window.__nrX && window.__nrX.agents() && window.__nrPg, null, { timeout: 90000 });
    await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (/スキップ/.test(b.textContent)) b.click(); });
    for (const type of ['car', 'heli']) {
      await p.evaluate((type) => { const X = window.__nrX, G = window.__nrG, Se = X.rides(); G.gain(50000); Se.reset(); X.player().p.set(0, 0.2, 6); Se.buy(type); }, type); await p.waitForTimeout(800);
      await p.evaluate(() => { const v = [...window.__nrX.rides().garage.values()][0], P = window.__nrX.player(); P.p.set(v.p.x, v.p.y + 0.5, v.p.z + 1); }); await p.waitForTimeout(500);
      assert.equal(await p.evaluate(() => window.__nrX.rides().enter()), true, '乗れる ' + type); await p.waitForTimeout(800);
      const blocked = await p.evaluate(() => [...document.querySelectorAll('#drive button, #handle')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0; }).filter((el) => { const r = el.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(top === el || el.contains(top)); }).map((el) => (el.dataset.d || el.id) + ' ← ' + ((e) => (e ? (e.id || e.className || e.tagName) : 'null'))(document.elementFromPoint(el.getBoundingClientRect().left + el.getBoundingClientRect().width / 2, el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2))));
      assert.deepEqual(blocked, [], '運転中のボタンが隠れている: ' + type + ' ' + JSON.stringify(blocked)); R['visible_' + type] = true;
      const gas = await p.evaluate(() => { const r = document.querySelector('#drive [data-d=gas]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      const cdp = await p.context().newCDPSession(p), v0 = await p.evaluate(() => { const v = [...window.__nrX.rides().garage.values()][0]; return { x: v.p.x, z: v.p.z }; });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: gas[0], y: gas[1], id: 1 }] }); await p.evaluate(() => { window.__gt = 0; if (!window.__gtOn) { window.__gtOn = true; window.__nrG.onUpdate((dt) => { window.__gt += dt; }); } });
      await p.waitForFunction(() => window.__gt >= 3, null, { timeout: 60000 });   // ゲームの中の 3 秒（1 コマは最大 0.1 秒なので、遅い機械では実際の 3 秒より長くかかる）
      const v1 = await p.evaluate(() => { const v = [...window.__nrX.rides().garage.values()][0]; return { x: v.p.x, z: v.p.z }; }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      assert.ok(Math.hypot(v1.x - v0.x, v1.z - v0.z) > 2, 'アクセルで進む ' + type); R['moved_' + type] = Math.round(Math.hypot(v1.x - v0.x, v1.z - v0.z) * 10) / 10;
      const ex = await p.evaluate(() => { const r = document.querySelector('#drive [data-d=exit]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      await p.touchscreen.tap(ex[0], ex[1]); await p.waitForTimeout(800);
      if (await p.evaluate(() => !!window.__nrX.rides().driving)) { await p.evaluate(() => window.__nrX.rides().leave(true)); R['exit_' + type] = 'forced'; } else R['exit_' + type] = 'tap';
      assert.equal(R['exit_' + type], 'tap', '降りるボタンのタップで降りられる ' + type);
      assert.equal(await p.evaluate(() => document.querySelector('#nrPg').classList.contains('on')), false, '降りたあとに記録パネルが勝手に開かない ' + type);
      const blockedFoot = await p.evaluate(() => [...document.querySelectorAll('button')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.hidden; }).filter((el) => { const r = el.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(t === el || el.contains(t)); }).map((el) => el.dataset.k || el.dataset.d || el.id || el.textContent.slice(0, 6)));
      assert.deepEqual(blockedFoot, [], '歩いているときも、ボタンが隠れていない ' + type);
    }
    assert.deepEqual(errs, [], 'ページのエラー'); console.log('合格', JSON.stringify(R));
  } catch (e) { console.log('失敗:', e.message.slice(0, 500), JSON.stringify(R), errs); process.exitCode = 1; }
  await b.close(); web.close();
})();
