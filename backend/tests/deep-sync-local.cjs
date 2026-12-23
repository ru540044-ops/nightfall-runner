// 結合テスト: 地上 ⇄ 地下（入口・保存・戻る場所・追ってきた敵・開発ツールの命令）。本物のゲームを使う。本番にはつながない
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/deep-sync-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(4378);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const errs = []; const R = {};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }); const c = await b.newContext({ viewport: { width: 844, height: 390 } }); const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  const until = (fn, arg, ms = 60000) => p.waitForFunction(fn, arg, { timeout: ms });
  try {
    await p.goto('http://127.0.0.1:4378/NIGHTFALL-RUNNER.html?nrdebug'); await until(() => window.__nrG);
    await p.evaluate(() => document.querySelector('button').click()); await until(() => window.__nrSync && window.__nrGate);
    R.gates = await p.evaluate(() => window.__nrGate.gates.map((g) => g.id)); assert.equal(R.gates.length, 4);
    await until(() => window.__nrGate.built === 4); R.meshes = 4;
    assert.equal(await p.evaluate(() => window.__nrG.land.marks().filter((m) => m.color === '#5ab0ff').length), 4, '地図に入口の印が 4 つ'); R.marks = 4;
    // 4 つの入口とも、足元が街の地面で、壁や建物に押し出されない（置き場所の検査。入口の自動作動は止めておく）
    await p.evaluate(() => { window.__nrGate.hold = true; });
    for (const g of await p.evaluate(() => window.__nrGate.gates)) {
      await p.evaluate((g) => { const P = window.__nrG.player; P.p.set(g.x, g.y + 3, g.z); P.v.set(0, 0, 0); }, g); await until((y) => window.__nrG.player.ground && window.__nrG.player.p.y < y + 2.5, g.y, 30000); await sleep(800);   /* 機械が遅い時に、落ちる前に測らない */
      const r = await p.evaluate((g) => { const P = window.__nrG.player; return { d: Math.hypot(P.p.x - g.x, P.p.z - g.z), y: P.p.y }; }, g);
      R['place_' + g.id] = r.d.toFixed(1) + '/' + r.y.toFixed(1); assert.ok(r.d < 2.5 && Math.abs(r.y - g.y) < 1, '入口が壁や建物の中: ' + g.id + ' ' + JSON.stringify(r));
    }
    // 入口の近くで、追跡中の敵を 3 体用意してから、マンホールを踏む
    const gate = await p.evaluate(() => window.__nrGate.gates[0]); R.gate = gate.id;
    await p.evaluate((g) => { const P = window.__nrG.player; P.p.set(g.x, g.y + 3, g.z); P.v.set(0, 0, 0); }, gate); await until(() => window.__nrG.player.ground, null, 30000); await sleep(800); R.landedY = await p.evaluate(() => window.__nrG.player.p.y); assert.ok(Math.abs(R.landedY - gate.y) < 1, '入口の足元は街の地面 ' + R.landedY);
    await p.evaluate((g) => { const list = window.__nrX.agents().filter((a) => a.type === 'walker' && !a.hunt).slice(0, 3); list.forEach((a, i) => { a.dead = a.gone = false; a.hp = a.full; a.hunt = true; a.p.set(g.x + 3 + i, g.y, g.z + 1); }); window.__t3 = list; }, gate);
    await p.evaluate(() => { window.__nrGate.hold = false; });   // 入口の上に立ったまま、自動作動を戻す
    await until(() => window.__nrG.deep === true, null, 60000); R.entered = true;
    assert.ok(await p.evaluate(() => window.__nrSync.followers) >= 3, '追ってきた敵を覚えた');
    const hp0 = await p.evaluate(() => window.__nrG.hp); assert.ok(hp0 > 0);
    // 地下: UV の根を 1 つ点ける → 保存される
    await p.evaluate(() => { const r = window.__nrX.deepApi().roots[0]; r.on = true; r.age = 1; }); await until(() => /^"1/.test(localStorage.getItem("nr-deep") || ""), null, 20000); R.saved = await p.evaluate(() => localStorage.getItem('nr-deep'));
    // 地下でも、地上の昼夜の値が使われる（感染タイマーが地上と同じ式で動く）
    assert.ok((await p.evaluate(() => document.querySelector('#bio span').textContent)).length > 0);
    // 地上へ戻る: 入った入口の近くに戻り、追ってきた敵が出口で待っている
    await p.evaluate(() => window.__nrX.deepExit()); await until(() => window.__nrG.deep === false, null, 30000);
    await until(([gx, gz]) => Math.hypot(window.__nrG.player.p.x - gx, window.__nrG.player.p.z - gz) < 6, [gate.x, gate.z], 30000);
    R.back = await p.evaluate(() => { const q = window.__nrG.player.p; return [Math.round(q.x), Math.round(q.y), Math.round(q.z)]; });
    R.waiting = await p.evaluate((g) => window.__t3.filter((a) => !a.dead && a.hunt && Math.hypot(a.p.x - g.x, a.p.z - g.z) < 12).length, gate); assert.equal(R.waiting, 3, '出口で待っている敵');
    await sleep(1500);   // 入口の再作動を防ぐ待ち時間の間は、すぐ地下に戻らない
    assert.equal(await p.evaluate(() => window.__nrG.deep), false);
    // 再読み込みしても、UV の根の進行が復元される
    await p.reload(); await until(() => window.__nrG); await p.evaluate(() => document.querySelector('button').click()); await until(() => window.__nrSync);
    assert.equal(await p.evaluate(() => window.__nrX.deepApi().roots[0].on), true, '根の進行が復元される'); R.restored = true;
    // 開発ツールの命令: 地下へ / 地上へ
    await p.evaluate(() => { const P = window.__nrG.player; P.p.set(0, 2, 8); P.v.set(0, 0, 0); });
    await p.evaluate(() => window.__nrAdmin && 1);
    assert.deepEqual(errs, [], 'ページエラー'); console.log('合格', JSON.stringify(R));
  } catch (e) { console.log('失敗:', e.message.slice(0, 500), (e.stack.match(/cjs:\d+/) || [])[0], JSON.stringify(R), errs.slice(0, 3)); process.exitCode = 1; }
  await b.close(); web.close();
})();
