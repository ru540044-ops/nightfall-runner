// 結合テスト: 日本のマップ（飛行機で行く・歩く・地図・看板・拠点・物資箱・家に帰れない決まり・帰る・保存）と、今の街が変わらない事
// 使い方: NODE_PATH=$(npm root -g) node backend/tests/world-local.cjs [fly|town|stay]（省くと全部）
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'); const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.PAGE || path.join(__dirname, '../../external/nightfall-html/release/NIGHTFALL-RUNNER.html')), part = process.argv[2] || 'all', R = {}, on = (k) => part === 'all' || part === k;
const web = http.createServer((q, r) => { if (q.url.startsWith('/online-config')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); });
(async () => {
  await new Promise((f) => web.listen(0, f)); const base = `http://127.0.0.1:${web.address().port}/?nrdebug`, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }), bad = [], ctx = await b.newContext({ viewport: { width: 480, height: 270 }, hasTouch: true, isMobile: true });
  const open = async () => {
    const p = await ctx.newPage(); p.on('pageerror', (e) => bad.push(String(e))); p.on('console', (m) => m.type() === 'error' && !/Failed to load/.test(m.text()) && bad.push(m.text()));
    await p.goto(base, { timeout: 90000 }); await p.waitForFunction(() => window.__nrG, null, { timeout: 90000 }); await p.evaluate(() => document.querySelector('button').click()); await p.waitForFunction(() => window.__nrFly && window.__nrPhone && window.__nrX.agents(), null, { timeout: 90000 });
    await p.evaluate(() => { const k = document.querySelector('#intro .skip'); if (k) k.click(); const N = globalThis.NRT, G = window.__nrG; N.tierAuto = false; N.tierFix = 0; N.dyn = false; N.psMin = 1; N.hour = 12; N.god = true; window.__say = []; for (const k of ['announce', 'toast']) { const f = G[k].bind(G); G[k] = (...a) => { window.__say.push(a.join(' ')); return f(...a); }; } window.__n = 0; G.onUpdate(() => { window.__n++; }); }); return p;
  };
  const pos = (p) => p.evaluate(() => { const q = window.__nrG.player.p; return [q.x, q.y, q.z]; }), world = (p) => p.evaluate(() => window.__nrCity.world.state()), frames = async (p, n) => { const a = await p.evaluate(() => window.__n); await p.waitForFunction((a) => window.__n > a, a + n, { timeout: 90000 }); };
  const put = (p, x, y, z) => p.evaluate(([x, y, z]) => { const P = window.__nrG.player; P.p.set(x, y, z); P.v.set(0, 0, 0); }, [x, y, z]), land = (p, to) => p.waitForFunction((to) => window.__nrCity.world.at(window.__nrG.player.p.x) === to && !window.__nrFly.busy, to, { timeout: 60000 });
  try {
    let p = await open();
    if (on('fly')) {
      if (process.env.SHOT) { const key = (c) => p.evaluate((c) => { for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code: c })); }, c); await key('KeyM'); await p.waitForTimeout(700); await p.evaluate(() => document.querySelector('[data-map=all]').click()); await p.waitForTimeout(700); await p.screenshot({ path: process.env.SHOT + '-maphome.png' }); await p.evaluate(() => document.querySelector('[data-map=close]').click()); await frames(p, 4); }
      assert.equal((await world(p)).here, 'home'); await p.evaluate(() => window.__nrHome.yen.set(4000)); assert.match((await p.evaluate(() => window.__nrFly.go('jp'))).msg, /足りません/); assert.equal((await world(p)).here, 'home');
      // 受付の輪に立つと画面が開き、ボタンで飛ぶ
      await p.evaluate(() => { window.__nrHome.yen.set(12000); }); await put(p, 1264 + 8, -17, -92); await frames(p, 6); await put(p, 1264, -17, -92); await p.waitForFunction(() => window.__nrFly.panel.isOpen, null, { timeout: 90000 }); R.panel = await p.evaluate(() => window.__nrFly.panel.el.textContent.slice(0, 60));
      const small = await p.evaluate(() => [...window.__nrFly.panel.el.querySelectorAll('button')].map((e) => e.getBoundingClientRect()).filter((r) => r.width && (r.width < 44 || r.height < 44)).length); assert.equal(small, 0, '小さいボタン');
      await p.evaluate(() => [...window.__nrFly.panel.el.querySelectorAll('button')].find((x) => x.textContent.includes('日本へ')).click()); await land(p, 'jp'); assert.equal(await p.evaluate(() => window.__nrHome.yen.balance), 7000); await frames(p, 8);
      const a = await pos(p); R.arrive = a.map((v) => +v.toFixed(1)); assert.ok(Math.abs(a[1] + 18) < 0.6, '空港の床に立つ ' + a); assert.equal((await world(p)).here, 'jp'); await p.waitForFunction(() => window.__say.some((t) => /日本に着いた/.test(t)), null, { timeout: 30000 });
      // 家へは歩いて帰れない。命令なら帰れる。飛行機の輪は、離れてから戻ると開く
      assert.match((await p.evaluate(() => window.__nrHome.goHome())).msg, /別の国/); R.box = await p.evaluate(() => { const b = window.__nrCity.world.box(4116); return [b.x0, b.x1]; });
      await put(p, 5900, -17, 0); await frames(p, 5); assert.ok((await pos(p))[0] <= R.box[1] + 0.1, '東の端で止まる'); await put(p, 2500, -17, 0); await frames(p, 5); assert.ok((await pos(p))[0] >= R.box[0] - 0.1, '西の端で止まる');
    }
    if (on('town')) {
      if (part === 'town') { await p.evaluate(() => window.__nrAdmin.exec({ cmd: 'world', to: 'jp' })); await land(p, 'jp'); }
      // 大交差点: 看板・拠点・敵・地図
      await put(p, 4116, -17, 20); await p.waitForFunction(() => window.__nrCity.world.state().signs > 300, null, { timeout: 90000 }); await frames(p, 10); const s = await world(p); R.signs = s.signs; R.far = s.far.length; assert.ok(s.far.length >= 3); assert.ok(Math.abs((await pos(p))[1] + 18) < 0.6);
      R.name = await p.evaluate(() => window.__nrCity.nameAt(4116, 20)); assert.equal(R.name, 'HOSHIWATARI'); assert.equal(await p.evaluate(() => window.__nrCity.nameAt(4116 - 924, -313)), 'TSUKIKAGE CASTLE');
      { const q = await p.evaluate(() => window.__nrCity.world.pads()[10]); await put(p, q.x, q.y + 0.1, q.z); await frames(p, 5); R.safe = await p.evaluate(() => !!window.__nrX.safe()); assert.ok(R.safe, '拠点は安全'); await put(p, 4116, -17, 20); await frames(p, 4); } R.foes = await p.evaluate(() => window.__nrX.agents().filter((a) => a.p && a.p.x > 2628 && !a.gone).length);
      await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM' }))); await p.waitForTimeout(1500); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-map.png' }); await p.evaluate(() => document.querySelector('[data-map=all]').click()); await p.waitForTimeout(700); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-mapjp.png' }); await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM' }))); await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyM' })));
      // 物資箱は日本だけの数で、開けると残る
      const c = await p.evaluate(() => { const L = window.__nrCity.world.state().left; return L; }); assert.ok(c >= 25, '箱 ' + c); await put(p, 4116 - 924 + 62, -17, -118 - 13); await p.waitForFunction((c) => window.__nrCity.world.state().left < c, c, { timeout: 60000 }).catch(() => { throw new Error('箱が開かない'); }); R.left = (await world(p)).left;
      // 帰る（命令は無料）
      const y = await p.evaluate(() => window.__nrHome.yen.balance); await p.evaluate(() => window.__nrAdmin.exec({ cmd: 'world', to: 'home' })); await land(p, 'home'); await frames(p, 6); assert.equal(await p.evaluate(() => window.__nrHome.yen.balance), y); const h = await pos(p); R.home = h.map((v) => +v.toFixed(1)); assert.ok(Math.abs(h[1] + 18) < 1.2, '封鎖空港の床 ' + h); assert.equal((await world(p)).here, 'home'); assert.equal((await world(p)).far.length, 0);
      await p.close(); p = await open(); assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('nr-world-v1'))), { jp: 1, at: 'home' }); R.saved = await p.evaluate(() => JSON.parse(localStorage.getItem('nr-jp-loot-v1') || 'null') !== null); assert.ok(R.saved);
    }
    if (on('stay')) {
      // 日本で倒れたら日本で起きる。今の街に帰ってから倒れたら、今の街で起きる。日本にいたまま閉じたら、日本から始まる
      const go = async (to) => { await p.evaluate((to) => window.__nrAdmin.exec({ cmd: 'world', to }), to); await land(p, to); await frames(p, 6); };
      const die = async () => { await p.evaluate(() => { globalThis.NRT.god = false; window.__died = 0; window.__nrG.onReset((f) => { if (!f) window.__died++; }); window.__nrG.hp = 0; }); await p.waitForFunction(() => window.__died > 0 && window.__nrG.hp > 0, null, { timeout: 90000 }); await p.evaluate(() => { globalThis.NRT.god = true; }); await frames(p, 4); return pos(p); };
      if ((await world(p)).here !== 'jp') await go('jp'); await put(p, 4416, -17, -331); await frames(p, 6); const a = await die(); R.dieJp = a.map((v) => +v.toFixed(0)); assert.ok(a[0] > 2628, '日本で起きる ' + a);
      const near = await p.evaluate(([x, , z]) => Math.min(...window.__nrCity.world.pads().map((q) => Math.hypot(q.x - x, q.z - z))), a); assert.ok(near < 6, '拠点で起きる ' + near);
      await go('home'); await put(p, 1264 + 40, -17, -60); await frames(p, 5); const h = await die(); R.dieHome = h.map((v) => +v.toFixed(0)); assert.ok(h[0] < 2316, '今の街で起きる ' + h);
      await go('jp'); await frames(p, 6); await p.close(); p = await open(); await p.waitForFunction(() => window.__nrCity.world.state().here === 'jp', null, { timeout: 90000 }); R.reload = 'jp';
    }
    assert.deepEqual(bad, []); console.log('合格', JSON.stringify(R));
  } catch (e) { console.log('不合格', e.message, JSON.stringify(R), bad.slice(0, 3)); process.exitCode = 1; }
  await b.close(); web.close();
})();
