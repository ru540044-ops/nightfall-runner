// 結合テスト: 街の住人・スーパーの店員から買う・犬・画面の重なり（スマホ横向き 844×390）。使い方: NODE_PATH=$(npm root -g) node backend/tests/town-local.cjs [people|hud]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'); const { chromium } = require('playwright');
const html = fs.readFileSync(path.join(__dirname, '../../external/nightfall-html/release/NIGHTFALL-RUNNER.html')), part = process.argv[2] || 'all', R = {};
const web = http.createServer((q, r) => { if (q.url.startsWith('/online-config')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); });
const sleep = (ms) => new Promise((f) => setTimeout(f, ms));
(async () => {
  await new Promise((f) => web.listen(0, f)); const url = `http://127.0.0.1:${web.address().port}/?nrdebug`, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }), bad = [];
  const open = async (init) => { const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); p.on('pageerror', (e) => bad.push(String(e))); p.on('console', (m) => { if (/THREE\.|INVALID|GL_/.test(m.text()) && !/Performance/.test(m.text())) bad.push(m.text().slice(0, 300)); }); if (init) await p.addInitScript(init);
    await p.goto(url); await p.waitForFunction(() => window.__nrG, null, { timeout: 40000 }); await p.evaluate(() => document.querySelector('button').click()); await p.waitForFunction(() => window.__nrHome && window.__nrX && window.__nrX.agents() && window.__nrTidy, null, { timeout: 40000 }); await p.evaluate(() => { const k = document.querySelector('#intro .skip'); if (k) k.click(); globalThis.NRT.hour = 12; }); return p; };
  try {
    if (part !== 'hud') {
      const p = await open(); const st = await p.evaluate(() => { const s = (globalThis.__nrStores || []).find((o) => o.w === 15); return s && { x: o_(s.x), z: o_(s.z), w: s.w, d: s.d }; function o_(v) { return v; } }); assert.ok(st, '店が登録されている'); R.store = [st.x, st.z];
      // 店員のそばへ立つ → 話しかけるボタン → 食材を買う
      const g = { x: st.x + st.w / 4, z: st.z + st.d / 2 + 1.1 };   // 窓口のすぐ外（店員は窓の内側 1.1 m）
      await p.evaluate((q) => { const G = window.__nrG; G.gear.gain(500); G.player.p.set(q.x, -17.9, q.z); G.onUpdate(() => { G.player.p.x = q.x; G.player.p.z = q.z; G.player.v.set(0, 0, 0); G.player.yaw = 0; G.player.pitch = 0; }); }, g);
      await p.waitForFunction(() => { const e = document.querySelector('#talkbtn'); return e && !e.hidden && e.getBoundingClientRect().width > 0; }, null, { timeout: 25000 }); R.talkbtn = await p.evaluate(() => document.querySelector('#talkbtn').textContent.trim());
      const click = (re) => p.evaluate((s) => { const e = [...document.querySelectorAll('#talk button')].find((q) => new RegExp(s).test(q.textContent)); if (e) e.click(); return e ? e.textContent.trim().slice(0, 40) : [...document.querySelectorAll('#talk button')].map((q) => q.textContent.trim().slice(0, 20)).join('|'); }, re);
      await p.evaluate(() => { const e = document.querySelector('#talkbtn'); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 5 })); e.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 5 })); e.click(); }); await sleep(900);
      const before = await p.evaluate(() => window.__nrG.gear.data().scrap | 0); R.menu = await click('食材を買う'); await sleep(400); R.kind = await click('の食材'); await sleep(400); R.buy = await click('ネジ'); await sleep(400);
      const after = await p.evaluate(() => window.__nrG.gear.data().scrap | 0); R.scrap = [before, after]; assert.ok(after < before, `買うとネジが減る ${JSON.stringify(R)}`);
      R.finite = await p.evaluate(() => { const q = window.__nrG.player.p; return [q.x, q.y, q.z].every(Number.isFinite); }); assert.ok(R.finite);
    }
    if (part !== 'people') {
      const p = await open(() => localStorage.setItem('nr-dev-open', '1')); await sleep(2500);
      const V = () => p.evaluate(() => { const q = (s) => { const e = typeof s === 'string' ? document.querySelector(s) : s; if (!e) return null; const r = e.getBoundingClientRect(); return [r.x, r.y, r.right, r.bottom]; }; return { btn: q('#nrdev-btn'), text: document.querySelector('#nrdev-btn').textContent, panel: !document.querySelector('#nrdev').hidden, goals: q('#missions'), rows: [...document.querySelectorAll('#missions>div')].filter((e) => e.getBoundingClientRect().height > 0).length, others: [...document.querySelectorAll('button')].filter((e) => e.id !== 'nrdev-btn' && e.offsetWidth && getComputedStyle(e).visibility !== 'hidden').map((e) => [e.id || e.textContent.trim().slice(0, 6), ...q(e)]) }; });
      let v = await V(); assert.equal(v.panel, false, '前の版で「開いたまま」でも、最初はたたむ'); assert.match(v.text, /DEV.*FPS/); assert.equal(v.rows, 1); assert.ok(v.goals[3] - v.goals[1] >= 44, '目標は 44px 以上'); assert.ok(v.btn[2] - v.btn[0] >= 44 && v.btn[3] - v.btn[1] >= 44);
      const hit = (a, c) => a[0] < c[2] - 1 && a[2] > c[0] + 1 && a[1] < c[3] - 1 && a[3] > c[1] + 1; R.overlap = v.others.filter(([, ...r]) => r[2] > 0 && r[0] < 844 && r[1] < 390 && (hit(v.btn, r) || hit(v.goals, r))).map((r) => r[0]); assert.deepEqual(R.overlap, [], '重なるボタン');
      const tap = (s) => p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + 12]; }, s).then(([x, y]) => p.touchscreen.tap(x, y)); await tap('#missions'); await sleep(700); v = await V(); assert.equal(v.rows, 3, '押すと 3 行'); await tap('#missions'); await sleep(700); assert.equal((await V()).rows, 1, 'もう一度でたたむ');
      await tap('#nrdev-btn'); await sleep(700); assert.equal((await V()).panel, true, 'DEV を押すと開く'); R.stat = await p.waitForFunction(() => /FPS/.test(document.querySelector('#nrdev .stat').textContent), null, { timeout: 15000 }).then(() => true); assert.ok(R.stat); R.hud = 'ok';
    }
    assert.deepEqual([...new Set(bad)], []); console.log('OK', JSON.stringify(R));
  } catch (e) { console.log('NG', e.message.slice(0, 900), JSON.stringify(R), [...new Set(bad)].join('\n').slice(0, 600)); process.exitCode = 1; } finally { await b.close(); web.close(); }
})();
