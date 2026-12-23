// 結合テスト: 広げた街（到着の表示・物資箱・新しい UV 拠点・高速道路を車で走る・地図）。使い方: NODE_PATH=$(npm root -g) node backend/tests/city-local.cjs [walk|drive|map]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'); const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.PAGE || path.join(__dirname, '../../external/nightfall-html/release/NIGHTFALL-RUNNER.html')), part = process.argv[2] || 'all', R = {};
const web = http.createServer((q, r) => { if (q.url.startsWith('/online-config')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); });
const sleep = (ms) => new Promise((f) => setTimeout(f, ms));
(async () => {
  await new Promise((f) => web.listen(0, f)); const url = `http://127.0.0.1:${web.address().port}/?nrdebug`, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }), bad = [];
  const open = async () => {
    const p = await (await b.newContext({ viewport: { width: 667, height: 320 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); p.on('pageerror', (e) => bad.push(String(e))); p.on('console', (m) => m.type() === 'error' && !/Failed to load/.test(m.text()) && bad.push(m.text()));
    await p.goto(url, { timeout: 90000 }); await p.waitForFunction(() => window.__nrG, null, { timeout: 40000 }); await p.evaluate(() => document.querySelector('button').click()); await p.waitForFunction(() => window.__nrHome && window.__nrCity.on && window.__nrX.agents(), null, { timeout: 40000 });
    await p.evaluate(() => { const k = document.querySelector('#intro .skip'); if (k) k.click(); const N = globalThis.NRT, G = window.__nrG; N.tierAuto = false; N.tierFix = 2; N.hour = 12; N.god = true; window.__said = []; const a = G.announce, t = G.toast; G.announce = (x, y) => { window.__said.push(x); a(x, y); }; G.toast = (x) => { window.__said.push(x); t(x); }; window.__go = null; G.onUpdate(() => { const q = window.__go; if (q) { G.player.p.set(...q); G.player.v.set(0, 0, 0); } window.__n = (window.__n || 0) + 1; }); });
    return p;
  };
  const go = async (p, x, y, z, n = 3) => { await p.evaluate((q) => { window.__go = q; window.__n = 0; }, [x, y, z]); await p.waitForFunction((k) => window.__n >= k, n, { timeout: 30000 }); };
  try {
    if (part === 'all' || part === 'walk') {
      const p = await open(); const S = await p.evaluate(() => ({ pads: window.__nrCity.base, places: window.__nrCity.PLACES.map((q) => [q.id, q.name, q.en, ...q.pad]) })); assert.equal(S.pads, 95);
      const y0 = await p.evaluate(() => window.__nrHome.yen.balance);
      for (const [id, name, en, x, z] of S.places) {
        await go(p, x, -17.9, z, 5); const s = await p.evaluate(() => ({ said: window.__said, at: window.__nrCity.state().at, hud: document.querySelector('section b').textContent, safe: window.__nrX.safe() })); assert.equal(s.at, id); assert.ok(s.said.includes(name), name + ' の到着表示'); assert.ok(s.hud.startsWith(en), s.hud); assert.equal(s.safe, true, id + ' の UV 拠点は安全地帯');
      }
      R.all0 = await p.evaluate(() => window.__nrCity.state().left); assert.ok(R.all0 >= 110); R.hud = await p.evaluate(() => document.querySelector('section b').textContent); assert.match(R.hud, /UV 23 \/ 217/);
      await go(p, 1804.5, -17.9, -326, 5); R.loot = await p.evaluate(() => ({ left: window.__nrCity.state().left, yen: window.__nrHome.yen.balance, saved: localStorage.getItem('nr-city-loot-v1') })); assert.equal(R.loot.left, R.all0 - 1); assert.equal(R.loot.yen - y0, 800); assert.equal(R.loot.saved, '["1804,-326"]');
      await go(p, -1583, 9.8, 1527, 5); await sleep(300); R.top = await p.evaluate(() => ({ left: window.__nrCity.state().left, said: window.__said.filter((t) => /物資箱/.test(t)).length })); assert.equal(R.top.left, R.all0 - 2, '展望台の上の宝箱も開く'); assert.equal(R.top.said, 2);
      await go(p, 2250, -17.9, 40, 1); await p.evaluate(() => { window.__go = null; }); await sleep(900); R.edge = await p.evaluate(() => window.__nrG.player.p.x); assert.ok(R.edge <= 2004 && R.edge > 1990, '街の端で止まる ' + R.edge);
    }
    if (part === 'all' || part === 'map') {
      const p = await open(); await go(p, 1100, -17.9, -120, 4); await p.evaluate(() => document.querySelector('#radar').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))); await sleep(500);
      const px = () => p.evaluate(() => { const c = document.querySelector('#citymap canvas'), g = c.getContext('2d'), s = new Set(); for (let i = 4; i < 40; i++) for (let j = 4; j < 20; j++) s.add([...g.getImageData(Math.floor(c.width * i / 44), Math.floor(c.height * j / 24), 1, 1).data].slice(0, 3).join()); return { hidden: document.querySelector('#citymap').hidden, colors: s.size }; });
      R.near = await px(); assert.equal(R.near.hidden, false); assert.ok(R.near.colors > 10); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-near.png' });
      await p.evaluate(() => document.querySelector('[data-map=all]').click()); await sleep(500); R.all = await px(); assert.ok(R.all.colors > 10); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-all.png' });
    }
    if (part === 'all' || part === 'drive') {
      // 高速道路の真ん中の車線を、スーパーカーで北へ走る。何にもぶつからず、道がずっと続く
      const p = await open(); await go(p, 1012, -17.9, 900, 6); const buy = await p.evaluate(() => { window.__go = null; return window.__nrRides.buy('super', { free: true }); }); assert.ok(buy.ok, buy.msg);
      await p.evaluate(() => { const r = window.__nrX.rides(), v = ((t) => window.__nrX.rides().garage.get(t + '.std'))('super'); window.__car = v; v.p.x = 1012.5; v.p.y = -17.9; v.p.z = 900; v.yaw = 0; v.speed = 0; r.enter(v); r.input.held.add('gas'); window.__top = 0; window.__nrG.onUpdate(() => { window.__top = Math.max(window.__top, v.speed); }); });
      await p.waitForFunction(() => window.__car.p.z < 560, null, { timeout: 60000 }).catch(() => {}); R.drive = await p.evaluate(() => { const v = window.__car; return { x: +v.p.x.toFixed(1), z: Math.round(v.p.z), y: +v.p.y.toFixed(1), top: Math.round(window.__top * 3.6) }; });
      assert.ok(R.drive.z < 560, '340 m 走れる ' + JSON.stringify(R.drive)); assert.ok(Math.abs(R.drive.x - 1012.5) < 4 && Math.abs(R.drive.y + 18) < 1.5, JSON.stringify(R.drive));
    }
    assert.deepEqual([...new Set(bad)], []); console.log('OK', JSON.stringify(R));
  } catch (e) { console.log('NG', e.message.slice(0, 900), JSON.stringify(R), [...new Set(bad)].join('\n').slice(0, 600)); process.exitCode = 1; } finally { await b.close(); web.close(); }
})();
