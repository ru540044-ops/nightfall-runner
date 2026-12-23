// 結合テスト: パソコンの「AI」（部品を強くする・データ・命令・保存）と、未来の街（光・看板・ドローンの印・空の車・ガラスの壁・地下では消える・?noai）
// 使い方: NODE_PATH=$(npm root -g) node backend/tests/ai-local.cjs [app|city]（省くと全部）
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'); const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.PAGE || path.join(__dirname, '../../external/nightfall-html/release/NIGHTFALL-RUNNER.html')), part = process.argv[2] || 'all', R = {}, on = (k) => part === 'all' || part === k;
const web = http.createServer((q, r) => { if (q.url.startsWith('/online-config')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); });
(async () => {
  await new Promise((f) => web.listen(0, f)); const base = `http://127.0.0.1:${web.address().port}/?nrdebug`, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }), bad = [], ctx = await b.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true });
  const open = async (q = '') => {
    const p = await ctx.newPage(); p.on('pageerror', (e) => bad.push(String(e))); p.on('console', (m) => m.type() === 'error' && !/Failed to load/.test(m.text()) && bad.push(m.text()));
    await p.goto(base + q, { timeout: 90000 }); await p.waitForFunction(() => window.__nrG, null, { timeout: 60000 }); await p.evaluate(() => document.querySelector('button').click()); await p.waitForFunction(() => window.__nrAi && window.__nrBank && window.__nrPhone && window.__nrX.agents(), null, { timeout: 60000 });
    await p.evaluate(() => { const k = document.querySelector('#intro .skip'); if (k) k.click(); const N = globalThis.NRT, G = window.__nrG; N.tierAuto = false; N.tierFix = 0; N.hour = 12; N.god = true; window.__go = null; window.__say = []; for (const k of ['announce', 'toast']) { const f = G[k].bind(G); G[k] = (...a) => { window.__say.push(a.join('｜')); return f(...a); }; } G.onUpdate(() => { const q = window.__go; if (q) { G.player.p.set(...q); if (G.player.v) G.player.v.set(0, 0, 0); } }); }); return p;
  };
  const P = '.nrPnl.on button', hit = async (p, text) => { const ok = await p.evaluate(([sel, text]) => { const x = [...document.querySelectorAll(sel)].find((e) => e.textContent.startsWith(text) && !e.disabled); if (x) x.click(); return !!x; }, [P, text]); assert.ok(ok, 'ボタンがない: ' + text); };
  const st = (p) => p.evaluate(() => ({ ...window.__nrAi.state(), data: window.__nrAi.core.data })), text = (p) => p.evaluate(() => document.querySelector('.nrPnl.on .body').textContent), set = (p, n) => p.evaluate((n) => window.__nrAdmin.exec({ cmd: 'brain', op: 'set', n }), n);
  try {
    let p = await open();
    if (on('app')) {
      await p.evaluate(() => { window.__nrHome.yen.set(5000); window.__nrPc.open(); }); assert.equal(await p.evaluate(() => document.querySelectorAll('.nrPnl.on .nrIco button').length), 7); await p.evaluate(() => [...document.querySelectorAll('.nrPnl.on .nrIco button')].find((x) => /AI/.test(x.textContent)).click());
      assert.match(await text(p), /段階 0 \/ 5/); assert.match(await text(p), /データが 2 足りない/); assert.equal((await st(p)).stage, 0); await p.evaluate(() => window.__nrPc.close());
      // 敵を倒す・箱を開けるとデータが増える
      await p.evaluate(() => { const a = window.__nrX.agents().find((q) => !q.dead && !q.gone && q.type === 'walker'); window.__nrX.hurt(a, 1e6); }); await p.waitForFunction(() => window.__nrAi.core.data >= 1, null, { timeout: 20000 }); R.kill = (await st(p)).data; await p.evaluate(() => { window.__nrAi.earn('crate'); window.__nrAi.admin('data', 7); });
      const d0 = (await st(p)).data; assert.ok(d0 >= 13); const y0 = await p.evaluate(() => { window.__nrPc.open('ai'); return window.__nrHome.yen.balance; }); for (let k = 0; k < 6; k++) await hit(p, '¥500'); const s1 = await st(p); assert.equal(s1.stage, 1); assert.equal(s1.data, d0 - 12); assert.equal(await p.evaluate(() => window.__nrHome.yen.balance), y0 - 3000);
      R.small = await p.evaluate(() => [...document.querySelectorAll('.nrPnl.on button')].map((e) => e.getBoundingClientRect()).filter((r) => r.width && (r.width < 44 || r.height < 44)).length + [...document.querySelectorAll('.nrPnl.on .body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length); assert.equal(R.small, 0, '押しにくい・はみ出すボタン');
      if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-app.png' }); assert.ok(await p.evaluate(() => window.__say.some((t) => t.startsWith('AI 段階 1')))); assert.ok(await p.evaluate(() => window.__nrMail.list().some((m) => m.title === '道が光ってる！')));
      await hit(p, '少ない'); assert.equal(await p.evaluate(() => window.__nrAi.core.show), 'few'); await hit(p, '多い'); await p.evaluate(() => window.__nrPc.close());
      // 命令: 決まった数だけ
      const ex = (c) => p.evaluate((c) => { try { return { ok: true, msg: window.__nrAdmin.exec(c) }; } catch (e) { return { ok: false, msg: e.message }; } }, c); assert.match(JSON.stringify(await ex({ cmd: 'brain', op: 'set', n: 3 })), /段階 3/); assert.doesNotMatch(JSON.stringify(await ex({ cmd: 'brain', op: 'set', n: 9 })), /段階 9/);
      // かせぎは銀行へ
      const b0 = await p.evaluate(() => window.__nrBank.balance); await p.evaluate(() => window.__nrAi.core.tick(381)); assert.equal(await p.evaluate(() => window.__nrBank.balance), b0 + 300);
      await p.close(); p = await open(); assert.equal((await st(p)).stage, 3, '開き直しても残る');
    }
    if (on('city')) {
      const wait = (f, a) => p.waitForFunction(f, a, { timeout: 40000 }); await p.evaluate(() => { window.__go = [36, -16.2, -240]; }); await set(p, 0); await wait(() => !window.__nrAi.state().on);
      await set(p, 1); await wait(() => window.__nrAi.state().lines > 60); const a1 = await st(p); assert.equal(a1.walls, 0); await set(p, 2); await wait(() => window.__nrAi.state().signs > 8 && window.__nrAi.state().drone === 4);
      // ドローンの印と、しびれ
      await p.evaluate(() => { const a = window.__nrX.agents().filter((q) => !q.dead && !q.gone && q.type === 'walker').slice(0, 2); window.__two = a; const G = window.__nrG; G.onUpdate(() => { if (window.__two) window.__two.forEach((q, k) => { q.p.set(G.player.p.x + 6 + k * 3, G.player.p.y - 1.7, G.player.p.z - 6); }); }); }); await wait(() => window.__nrAi.state().marked > 0 && window.__nrAi.state().mark > 0);
      await set(p, 4); await wait(() => window.__two.some((a) => a.stun > 0.5)); await wait(() => window.__nrAi.state().car > 3); const a4 = await st(p); assert.ok(a4.lines > a1.lines); assert.equal(a4.walls, 0); await p.evaluate(() => { window.__two = null; });
      // 街の読み込みが終わってから、当たり判定の数を比べる
      let solids = -1; for (let k = 0; k < 20; k++) { const n = await p.evaluate(() => window.__nrX.solids().length); if (n === solids) break; solids = n; await p.waitForTimeout(2500); }
      await set(p, 5); await wait(() => window.__nrAi.state().walls > 60); R.five = await st(p); assert.equal(await p.evaluate(() => window.__nrX.solids().length), solids, '当たり判定は増えない'); await p.evaluate(() => { globalThis.NRT.hour = 23; }); await wait(() => window.__nrX.ls() < 0.1); assert.ok(await p.evaluate(() => window.__nrAi.lift() > 1.4 && window.__nrAi.bio < 1));
      // 動くと置き直す・設定・地下
      const made = (await st(p)).made; await p.evaluate(() => { window.__go = [60, -16.2, -300]; }); await wait((m) => window.__nrAi.state().made > m, made); await p.evaluate(() => window.__nrAi.core.look('off')); await wait(() => !window.__nrAi.state().on); assert.equal(await p.evaluate(() => window.__nrAi.lift()), 1); await p.evaluate(() => window.__nrAi.core.look('many')); await wait(() => window.__nrAi.state().on);
      await p.evaluate(() => { window.__go = null; window.__nrX.deepEnter(); }); await wait(() => window.__nrX.deepOn() && !window.__nrAi.state().on); await p.evaluate(() => window.__nrX.deepExit()); await wait(() => window.__nrAi.state().on); await p.close(); p = await open('&noai'); await p.waitForTimeout(1500); assert.equal((await st(p)).on, false, '?noai'); assert.equal((await st(p)).stage, 5);
    }
    assert.deepEqual([...new Set(bad)], []); console.log('OK', JSON.stringify(R));
  } catch (e) { console.log('NG', e.message.slice(0, 900), (e.stack || '').split('\n').filter((l) => l.includes('ai-local')).slice(0, 3).join(' '), JSON.stringify(R), [...new Set(bad)].join('\n').slice(0, 800)); process.exitCode = 1; } finally { await b.close(); web.close(); }
})();
