// 結合テスト: 地下の外側の輪（3 つの区画）。境界が ±160 まで広がり、端まで行ける・区画の名前が出る・根が 16 個・地上との行き来が壊れていない。本番にはつながない
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/deep-zones-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(4379);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const errs = []; const R = {};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }); const c = await b.newContext({ viewport: { width: 844, height: 390 } }); const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  const until = (fn, arg, ms = 90000) => p.waitForFunction(fn, arg, { timeout: ms });
  try {
    await p.goto('http://127.0.0.1:4379/NIGHTFALL-RUNNER.html?nrdebug'); await until(() => window.__nrG);
    await p.evaluate(() => document.querySelector('button').click()); await until(() => window.__nrSync && window.__nrZones);
    await p.evaluate(() => { window.NRT.god = true; window.__toasts = []; const t = window.__nrG.toast; window.__nrG.toast = (m, ...a) => { window.__toasts.push(String(m)); return t.call(window.__nrG, m, ...a); }; });
    await p.evaluate(() => { const P = window.__nrG.player; P.p.set(0, 1.2, 20.6); P.v.set(0, -1, 0); window.__nrX.deepEnter(); }); await until(() => window.__nrG.deep === true); R.entered = true;
    // 根は 16 個、HUD の印も 16 個
    R.roots = await p.evaluate(() => window.__nrX.deepApi().roots.length); assert.equal(R.roots, 16);
    R.hud = await p.evaluate(() => { const s = [...document.querySelectorAll('span')].find((x) => x.textContent === 'UV ROOTS'); return s ? s.parentElement.querySelectorAll('i').length : -1; }); assert.equal(R.hud, 16, 'UV ROOTS の印');
    // 新しい根（4 つ）は、各区画の中・歩ける範囲の中・斜面の上ではない（世界の座標）
    const newRoots = await p.evaluate(() => window.__nrX.deepApi().roots.slice(12).map((r) => { const q = new (window.__nrX.kit().Vec3)(); r.group.getWorldPosition(q); return [Math.round(q.x), Math.round(q.y), Math.round(q.z)]; }));
    R.newRoots = JSON.stringify(newRoots); assert.equal(newRoots.length, 4);
    const zoneOf = (x, z) => { const dz = z - 50; if (Math.abs(x) <= 112 && Math.abs(dz) <= 112) return null; if (Math.abs(dz) > 112) return 'station'; return x > 0 ? 'lava' : 'spore'; };
    ['lava', 'spore', 'station', 'station'].forEach((id, i) => { const [x, y, z] = newRoots[i]; assert.equal(zoneOf(x, z), id, `根 ${i + 13} の区画`); assert.ok(Math.abs(x) <= 156 && z >= -106 && z <= 206, `根 ${i + 13} が歩ける範囲の外: ${x},${z}`); assert.ok(y < -55, `根 ${i + 13} が斜面の上: y=${y}`); });
    // 端まで行ける: 各区画の奥へ。足元の地面がある・外へ出ない・区画の名前が出る
    const spots = [['lava', 150, 60], ['spore', -150, 30], ['station', 0, 195], ['station', 0, -100]];
    for (const [id, x, z] of spots) {
      await p.evaluate(([x, z]) => { const P = window.__nrG.player; P.p.set(x, window.__nrX.deepGround(x, z) + 3, z); P.v.set(0, 0, 0); }, [x, z]);
      await until((id) => window.__nrZones.current === id, id, 60000); await sleep(1500);
      const r = await p.evaluate(() => { const P = window.__nrG.player; return { x: P.p.x, y: P.p.y, z: P.p.z, g: window.__nrX.deepGround(P.p.x, P.p.z) }; });
      assert.ok(Number.isFinite(r.g) && r.y > r.g - 2, `${id}: 地面の下に落ちた ${JSON.stringify(r)}`); R['zone_' + id + '_' + z] = r.y.toFixed(1);
    }
    const toasts = await p.evaluate(() => window.__toasts); for (const n of ['溶岩の湖', '胞子の森', '古い地下駅']) assert.ok(toasts.some((t) => t.includes(n)), '区画の名前: ' + n); R.toasts = toasts.filter((t) => /溶岩の湖|胞子の森|古い地下駅/.test(t)).length;
    // 外へは出られない（世界の x は ±160、z は -110〜210）
    for (const [x, z] of [[166, 50], [-166, 50], [0, 216], [0, -116]]) {
      await p.evaluate(([x, z]) => { const P = window.__nrG.player; P.p.set(x, window.__nrX.deepGround(x, z) + 3, z); P.v.set(0, 0, 0); }, [x, z]); await sleep(2500);
      const out = await p.evaluate(() => { const P = window.__nrG.player; return { x: P.p.x, z: P.p.z }; }); R['clamp_' + x + '_' + z] = JSON.stringify({ x: Math.round(out.x), z: Math.round(out.z) });
      assert.ok(Math.abs(out.x) <= 161 && out.z <= 211 && out.z >= -111, '範囲の外へ出た ' + JSON.stringify(out));
    }
    // 敵は広がった範囲の中にいる
    const mut = await p.evaluate(() => { const a = (window.__nrX.agents() || []).filter((q) => !q.dead && q.p.z > -120 && q.p.z < 220 && Math.abs(q.p.x) < 170); return a.length; }); R.agents = mut; assert.ok(mut > 0);
    // 地上へ戻れる
    await p.evaluate(() => window.__nrX.deepExit()); await until(() => window.__nrG.deep === false, null, 30000); R.exit = true; await until(() => window.__nrZones.current === null, null, 30000); R.zoneCleared = true;
    assert.deepEqual(errs, [], 'ページエラー'); console.log('合格', JSON.stringify(R));
  } catch (e) { console.log('失敗:', e.message.slice(0, 400), (e.stack.match(/cjs:\d+/) || [])[0], JSON.stringify(R), errs.slice(0, 3)); process.exitCode = 1; }
  await b.close(); web.close(); process.exit(process.exitCode || 0);
})();
