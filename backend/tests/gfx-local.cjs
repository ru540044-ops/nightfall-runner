// 結合テスト: グラフィック強化の前後比較（ドローコール・三角形・テクスチャ・エラー・スクリーンショット）
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/gfx-local.cjs <出力フォルダ> [html のあるフォルダ] [追加のクエリ 例: '&nogfx' で強化なし＝比較用]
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
    await p.goto('http://127.0.0.1:4394/NIGHTFALL-RUNNER.html?nrdebug&dev=0' + (process.argv[4] || '')); await until(() => window.__nrG);
    await p.evaluate(() => { document.querySelector('button').click(); }); await until(() => window.__nrX && window.__nrX.agents());
    // ソフトウェア描画は常に重く、品質の段が自動で落ちてしまう（暖色ライトも 0 になる）ので、段 0 に固定して強化そのものを測る
    await p.evaluate(() => { globalThis.NRT.tierAuto = false; globalThis.NRT.tierFix = 0; });
    await p.evaluate(() => { window.__f = 0; window.__nrG.onUpdate(() => { window.__f++; }); }); await until(() => window.__f > 6);
    await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (/スキップ/.test(b.textContent)) b.click(); }); await frames(8);
    // 武器の見た目を作らせる（共有材質 kit は、最初の武器・乗り物のモデルを作るときに出来る）
    await p.evaluate(() => { const g = window.__nrG.gear, d = g.data(); d.weapons = ['pipe', 'bat', 'knife', 'wrench'].map((t) => ({ type: t, grade: 'std', mat: null, dur: 1 / 0 })); d.index = 0; g.load(d); });
    for (let i = 0; i < 4; i++) { await p.evaluate(() => window.__nrG.gear.cycle(1)); await frames(3); }
    R.kitBuilt = await p.evaluate(() => !!window.__nrGfx.kitRef('weapon'));
    const shots = [['day', 12], ['night', 0]];
    for (const [name, hour] of shots) {
      await p.evaluate((h) => { globalThis.NRT.hour = h; }, hour); await frames(24);
      R[name] = await info(); R['ms_' + name] = await ms(); if (name === 'night') R.nightGfx = await p.evaluate(() => window.__nrGfx.stats()); await p.screenshot({ path: path.join(out, name + '.png') });
    }
    // ---- 小物の見本: 左 = 素の材質（強化前と同じ値）、右 = 強化後の kit。目の前に置いて撮る
    await p.evaluate(() => { const X = window.__nrX, K = X.kit(), kit = window.__nrGfx.kitRef('weapon'), sc = X.scene(), P = X.player(), cam = (X.ne ? null : null);
      const g = new K.Group(); g.name = 'nr-gfx-demo'; const names = ['rust', 'steel', 'alloy', 'black', 'wood', 'grip']; const geo = new K.Cyl(0.5, 0.5, 1, 20); const box = new K.Box();
      names.forEach((n, i) => { const old = kit[n], plain = new K.Std({ color: old.color.getHex(), roughness: old.roughness, metalness: old.metalness });
        const a = new K.Mesh(i % 2 ? box : geo, plain), b = new K.Mesh(i % 2 ? box : geo, old); a.position.set(i * 0.9 - 2.2, 0, 0); b.position.set(i * 0.9 - 2.2, -1.15, 0); a.scale.setScalar(0.7); b.scale.setScalar(0.7); g.add(a, b); });
      const yaw = P.yaw; g.position.set(P.p.x - Math.sin(yaw) * 5, P.p.y + 1.4, P.p.z - Math.cos(yaw) * 5); g.rotation.y = yaw; sc.add(g); window.__demo = g; });
    await p.evaluate(() => { globalThis.NRT.hour = 12; }); await frames(14); await p.screenshot({ path: path.join(out, 'props.png') });
    await p.evaluate(() => { const g = window.__demo; g.parent.remove(g); });
    // ---- 野営地の近くの夜: 焚き火・ランプのそばで暖色の光が点くか
    R.camp = await p.evaluate(() => { const X = window.__nrX, P = X.player(), site = window.__nrG.sites.find((q) => q.id === 'camp') || window.__nrG.sites[0]; globalThis.NRT.hour = 0; P.p.set(site.x + 6, P.p.y, site.z + 6); return [site.id, Math.round(site.x), Math.round(site.z)]; });
    await frames(30); R.campGfx = await p.evaluate(() => window.__nrGfx.stats()); R.campInfo = await info(); R.ms_camp = await ms(); await p.screenshot({ path: path.join(out, 'camp-night.png') });
    R.campLights = await p.evaluate(() => window.__nrX.scene().children.filter((o) => o.isPointLight && o.visible && o.intensity > 0.05).map((o) => [+o.intensity.toFixed(1), +o.position.x.toFixed(1), +o.position.y.toFixed(1), +o.position.z.toFixed(1)]));
    await p.evaluate(() => { globalThis.NRT.hour = -1; });
    R.mat = await p.evaluate(() => { const s = window.__nrX.scene(); const c = { std: 0, basic: 0, phong: 0, other: 0, mesh: 0 }; s.traverse((o) => { if (!o.isMesh && !o.isInstancedMesh) return; c.mesh++; const m = Array.isArray(o.material) ? o.material[0] : o.material; const t = m && m.type; if (t === 'MeshStandardMaterial') c.std++; else if (t === 'MeshBasicMaterial') c.basic++; else if (t === 'MeshPhongMaterial' || t === 'MeshLambertMaterial') c.phong++; else c.other++; }); return c; });
    R.gfx = await p.evaluate(() => window.__nrGfx ? window.__nrGfx.stats() : null);
    // 強化あり（?nogfx なし）のときだけ確かめる: 質感が足され、テクスチャは予算内、野営地の夜に暖色の光が点く
    if (!/nogfx/.test(process.argv[4] || '')) {
      const g = R.campGfx; assert.ok(g.enabled && g.kit.weapon >= 10, '武器の質感が足されていない ' + JSON.stringify(g.kit));
      assert.ok(g.tex.bytes < 8 * 1024 * 1024, 'テクスチャが予算 8MB を超えた'); assert.ok(g.tex.textures === 9, 'テクスチャは 3 種類 × 3 枚だけ');
      assert.ok(g.lights >= 1 && R.campLights.length >= 1, '野営地の夜に暖色の光が点かない'); assert.ok(R.campLights.every((l) => l[0] < 40), '光が強すぎる');
    }
    assert.deepEqual(errs, []);
    fs.writeFileSync(path.join(out, 'stats.json'), JSON.stringify(R, null, 1)); console.log('完了', JSON.stringify(R));
  } catch (e) { console.log('失敗', e.message.split('\n').slice(0, 5).join(' / '), JSON.stringify(R), errs.slice(0, 3)); process.exitCode = 1; }
  await b.close(); web.close();
})();
