// 結合テスト: 品質の段（影・ブルーム・AO・暖色ライト）の効果と、低 FPS で自動に落ちる動き
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/quality-local.cjs <出力フォルダ> [html のあるフォルダ]
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const out = path.resolve(process.argv[2] || '.'); fs.mkdirSync(out, { recursive: true });
const root = path.resolve(process.argv[3] || '../external/nightfall-html/release');
const web = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(4394);
const errs = []; const R = {};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true })).newPage();
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 160)); if (m.type() === 'warning' && /gfx/.test(m.text())) console.log('WARN', m.text().slice(0, 300)); });
  const until = (fn, arg, ms = 90000) => p.waitForFunction(fn, arg, { timeout: ms });
  const frames = (n) => p.evaluate((n) => new Promise((ok) => { const t0 = window.__f, s0 = Date.now(); const t = setInterval(() => { const m = document.querySelector('[data-perk],[data-ask],[data-ok]:not([hidden])'); if (m) m.click(); if (window.__f - t0 >= n || Date.now() - s0 > 60000) { clearInterval(t); ok(); } }, 50); }), n);
  // 8 フレーム分を 1 つずつ測り、最小（影を描かないフレーム）と最大（影も描くフレーム）を出す。コンポーザの後処理パスも含む（前後で同じ条件）
  const info = () => p.evaluate(() => new Promise((ok) => { const r = window.__nrX.renderer(), i = r.info; i.autoReset = false; const rows = []; let f0 = window.__f; i.reset();
    const t = setInterval(() => { if (window.__f - f0 >= 1) { rows.push([i.render.calls, i.render.triangles]); f0 = window.__f; i.reset(); if (rows.length >= 8) { clearInterval(t); i.autoReset = true; const c = rows.map((x) => x[0]).sort((a, b) => a - b), tr = rows.map((x) => x[1]).sort((a, b) => a - b);
      ok({ callsMin: c[0], callsMed: c[4], callsMax: c[7], trisMin: tr[0], trisMax: tr[7], tex: i.memory.textures, geo: i.memory.geometries, prog: i.programs ? i.programs.length : 0 }); } } }, 15); }));
  // 1 フレームあたりの平均 ms（ソフトウェア描画なので絶対値は意味がなく、前後の比較用）
  const ms = (n = 16) => p.evaluate((n) => new Promise((ok) => { const f0 = window.__f, t0 = performance.now(); const t = setInterval(() => { const m = document.querySelector('[data-perk],[data-ask],[data-ok]:not([hidden])'); if (m) m.click(); if (window.__f - f0 >= n) { clearInterval(t); ok(Math.round((performance.now() - t0) / n)); } }, 20); }), n);
  try {
    await p.goto('http://127.0.0.1:4394/NIGHTFALL-RUNNER.html?nrdebug&dev=0'); await until(() => window.__nrG);
    await p.evaluate(() => { document.querySelector('button').click(); }); await until(() => window.__nrX && window.__nrX.agents());
    await p.evaluate(() => { window.__f = 0; window.__nrG.onUpdate(() => { window.__f++; }); }); await until(() => window.__f > 6);
    await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (/スキップ/.test(b.textContent)) b.click(); }); await frames(8);
    // ソフトウェア描画は常に重く、起動直後に自動で段が落ちることがあるので、段 0 に固定してから初期値を見る
    await p.evaluate(() => { globalThis.NRT.tierAuto = false; globalThis.NRT.tierFix = 0; }); await frames(3);
    R.start = await p.evaluate(() => window.__nrQ.stats()); assert.equal(R.start.tier, 0); assert.equal(R.start.size, 1024, 'スマホは影マップ 1024 から');
    // ---- 段を固定して、昼と夜の描画の重さを測る（ソフトウェア描画なので ms は前後の比較用）
    await p.evaluate(() => { globalThis.NRT.tierAuto = false; globalThis.NRT.dyn = false; });
    R.tiers = {};
    for (const [name, hour] of [['day', 12], ['night', 0]]) {
      await p.evaluate((h) => { globalThis.NRT.hour = h; }, hour);
      for (let t = 0; t <= 4; t++) {
        await p.evaluate((t) => { globalThis.NRT.tierFix = t; }, t); await frames(14);
        const st = await p.evaluate(() => { const q = window.__nrQ.stats(); const r = window.__nrX.renderer(); return { ...q, shadowSize: r.shadowMap.enabled ? window.__nrX.scene().children.find((o) => o.isDirectionalLight && o.castShadow)?.shadow.mapSize.x : 0 }; });
        const inf = await info(), m = await ms(10);
        R.tiers[name + t] = { tier: st.tier, size: st.shadowSize, ao: st.ao, warm: st.warm, frozen: st.frozen, callsMin: inf.callsMin, callsMax: inf.callsMax, tris: inf.trisMax, ms: m };
      }
    }
    const T = R.tiers;
    assert.equal(T.day0.size, 1024); assert.equal(T.day2.size, 1024); assert.equal(T.day2.warm, 0.6); assert.equal(T.day3.ao, false); assert.equal(T.day4.frozen, true);
    assert.ok(T.day4.callsMax <= T.day0.callsMax, '影を止めた段は、影を描く重いフレームがなくなる'); assert.equal(T.night3.warm, 0);
    // 段 0 に戻すと元通り
    await p.evaluate(() => { globalThis.NRT.tierFix = 0; }); await frames(8); R.back = await p.evaluate(() => window.__nrQ.stats()); assert.equal(R.back.ao, true); assert.equal(R.back.frozen, false); assert.equal(R.back.warm, 1);
    await p.screenshot({ path: path.join(out, 'tier0.png') });
    await p.evaluate(() => { globalThis.NRT.tierFix = 3; }); await frames(8); await p.screenshot({ path: path.join(out, 'tier3.png') });
    await p.evaluate(() => { globalThis.NRT.tierFix = 4; }); await frames(8); await p.screenshot({ path: path.join(out, 'tier4.png') });
    // ---- 自動: 重いフレームが続くと段が落ちる（ソフトウェア描画は常に重い。解像度の下限を 1 にして、すぐ段が落ちるようにする）
    await p.evaluate(() => { const t = globalThis.NRT; t.hour = 12; t.tierAuto = true; t.tierFix = 0; t.dyn = true; t.psMin = 1; t.slowMs = 30; });
    await frames(10); R.auto0 = await p.evaluate(() => window.__nrQ.tier());
    await until(() => window.__nrQ.tier() >= 2, null, 110000); R.auto = await p.evaluate(() => window.__nrQ.stats());
    assert.ok(R.auto.tier >= 2, '自動で段が落ちていない');
    // 段を落としたあとも、ゲームは動き続ける（フレームが進む・エラーなし）
    const f0 = await p.evaluate(() => window.__f); await frames(6); assert.ok((await p.evaluate(() => window.__f)) > f0);
    assert.deepEqual(errs, []);
    fs.writeFileSync(path.join(out, 'quality.json'), JSON.stringify(R, null, 1)); console.log('完了', JSON.stringify(R));
  } catch (e) { console.log('失敗', e.message.split('\n').slice(0, 5).join(' / '), JSON.stringify(R), errs.slice(0, 3)); process.exitCode = 1; }
  await b.close(); web.close();
})();
