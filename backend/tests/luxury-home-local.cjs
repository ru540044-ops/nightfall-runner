// 結合テスト: 豪華な家（空中の邸宅）。実際のゲームで、台の上に建つ・帰る・エレベーター・地上へ降りる・yen の上限・命令・保存を確かめる。
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/luxury-home-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(4391, '127.0.0.1');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const errs = []; const R = {};
const BASE = -18 + 62;   // 空中の台の上面
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }); const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
  const open = async () => { const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await p.goto('http://127.0.0.1:4391/NIGHTFALL-RUNNER.html?nrdebug'); await p.waitForFunction(() => window.__nrG, null, { timeout: 90000 });
    await p.evaluate(() => document.querySelector('button').click()); await p.waitForFunction(() => window.__nrHome && window.__nrPhone && window.__nrAdmin, null, { timeout: 90000 });
    await p.evaluate(() => { const k = document.querySelector('#intro .skip'); if (k) k.click(); }); return p; };
  try {
    const p = await open(); await sleep(5500);
    const ex = (m) => p.evaluate((m) => { try { return { ok: true, text: window.__nrAdmin.exec(m) }; } catch (e) { return { ok: false, text: e.message }; } }, m);
    const tier = async (id) => { assert.equal((await ex({ cmd: 'home', tier: id })).ok, true, id); await p.waitForFunction((id) => window.__nrHome.built && window.__nrHome.tier === id && window.__nrHome.pos, id, { timeout: 60000 }); await sleep(600); };
    const me = () => p.evaluate(() => { const P = window.__nrG.player.p; return { x: P.x, y: P.y, z: P.z }; });
    // 1. 3 種とも空中の台の上に建つ。台の床の高さ・固体の数・材質の数は予算内。街の建物とは関係なく、いつも同じ場所
    for (const id of ['tower', 'shelter', 'secure']) {
      await tier(id);
      const h = await p.evaluate(() => { const H = window.__nrHome, X = window.__nrX; const mine = X.solids().filter((s) => s.nrHome);
        return { pos: H.pos, mine: mine.length, lo: Math.min(...mine.map((s) => s.y)), top: Math.max(...mine.map((s) => s.Y)), meshes: H.meshCount, elevated: H.elevated }; });
      assert.deepEqual(h.pos, { x: -10, z: -70 }, id + ' の置き場所'); assert.equal(h.lo, BASE - 3, id + ' 台の床の下面'); assert.ok(h.top > BASE + 4, id + ' 高さ');
      assert.ok(h.mine >= 40 && h.mine <= 260, id + ' 固体 ' + h.mine); assert.ok(h.meshes >= 5 && h.meshes <= 70, id + ' 描画の組 ' + h.meshes); assert.equal(h.elevated, true);
      R[id] = JSON.stringify({ solids: h.mine, meshes: h.meshes });
    }
    // 2. 家に帰る: 台の上の玄関の前に着き、落ちない。台の下の道路は「家の中」ではない（UV の安全地帯ではない）
    await tier('tower');
    await p.evaluate(() => window.__nrG.player.p.set(60, -17.9, 40)); await sleep(500);
    const g = await p.evaluate(() => window.__nrHome.goHome({ free: true })); assert.equal(g.ok, true, JSON.stringify(g)); await sleep(3500);
    const m1 = await me(), pt = await p.evaluate(() => window.__nrHome.point);
    assert.ok(Math.abs(m1.y - BASE) < 1.5, '台の上に立つ ' + m1.y); assert.ok(Math.hypot(m1.x - pt.x, m1.z - pt.z) < 3, '玄関の前');
    await sleep(2500); const m2 = await me(); assert.ok(Math.abs(m2.y - BASE) < 1.5, '落ちない ' + m2.y); assert.equal(await p.evaluate(() => window.__nrHome.atHome()), true);
    const under = await p.evaluate(() => { const t = window.__nrHome.pos; return { street: window.__nrX.safeAt({ x: t.x, y: -17.9, z: t.z }), deck: window.__nrX.safeAt({ x: t.x, y: 44.3, z: t.z }) }; });
    assert.equal(under.street, false, '台の下の道路は安全地帯ではない'); assert.equal(under.deck, true, '台の上は安全地帯'); R.go = 'ok';
    // 3. エレベーター: 台の上の 1 階から、次の階へ。いちばん上の次は 1 階
    const pad = await p.evaluate(() => ({ x: window.__nrHome.pos.x, z: window.__nrHome.pos.z }));
    await p.evaluate((pd) => { const G = window.__nrG; G.player.p.set(pd.x + 8, 44.2, pd.z); G.player.v.set(0, 0, 0); }, pad); await sleep(800);
    const i0 = await p.evaluate(() => window.__nrHome.liftInfo()); assert.ok(i0, '乗り場で乗れる'); assert.equal(i0.floors, 6); assert.equal(i0.floor, 0);
    const u1 = await p.evaluate(() => window.__nrHome.useLift()); assert.equal(u1.ok, true); assert.equal(u1.floor, 1); assert.ok((await me()).y > BASE + 3.5, '2 階の高さ');
    for (let k = 2; k <= 5; k++) assert.equal((await p.evaluate(() => window.__nrHome.useLift())).floor, k);
    assert.equal((await p.evaluate(() => window.__nrHome.useLift())).floor, 0, '6 階の次は 1 階');
    assert.equal(await p.evaluate(() => { const t = window.__nrHome.pos; window.__nrG.player.p.set(t.x + 8, -17.9, t.z); return window.__nrHome.liftInfo(); }), null, '台の下の道路では乗れない'); R.lift = 'ok';
    // 4. 地上へ降りる: 台の上で押すと街のスタート地点へ。地上では「空中にいません」
    await p.evaluate((pd) => window.__nrG.player.p.set(pd.x + 3, 44.2, pd.z + 3), pad); await sleep(500);
    const d1 = await p.evaluate(() => window.__nrHome.goStreet()); assert.equal(d1.ok, true, JSON.stringify(d1)); await sleep(1500);
    assert.ok((await me()).y < 12, '地上へ降りた ' + (await me()).y); const d2 = await p.evaluate(() => window.__nrHome.goStreet()); assert.equal(d2.ok, false); R.down = 'ok';
    // 5. 小さい家も空中の台の上（前は道路の上で、あとから現れたビルと重なっていた）
    await ex({ cmd: 'home', tier: 's' }); await p.waitForFunction(() => window.__nrHome.built && window.__nrHome.tier === 's' && window.__nrHome.pos, null, { timeout: 60000 }); await sleep(500);
    const sm = await p.evaluate(() => ({ elevated: window.__nrHome.elevated, lo: Math.min(...window.__nrX.solids().filter((s) => s.nrHome).map((s) => s.y)) })); assert.deepEqual(sm, { elevated: true, lo: BASE - 3 }); R.small = 'ok';
    // 6. yen の上限: 30 億円の家が買える。上限は 999 億 9999 万 9999
    await ex({ cmd: 'yen', set: 99999999999 }); assert.equal(await p.evaluate(() => window.__nrHome.yen.balance), 99999999999);
    await ex({ cmd: 'yen', add: 5 }); assert.equal(await p.evaluate(() => window.__nrHome.yen.balance), 99999999999, '上限');
    await ex({ cmd: 'yen', set: 2999999999 }); const no = await p.evaluate(() => window.__nrHome.buyTier('secure')); assert.equal(no.ok, false); assert.equal(await p.evaluate(() => window.__nrHome.yen.balance), 2999999999, '足りなければ減らない');
    await ex({ cmd: 'yen', set: 3000000000 }); const ok = await p.evaluate(() => window.__nrHome.buyTier('secure')); assert.equal(ok.ok, true, JSON.stringify(ok));
    assert.equal(await p.evaluate(() => window.__nrHome.yen.balance), 0); assert.equal(await p.evaluate(() => window.__nrHome.tier), 'secure');
    assert.equal((await p.evaluate(() => window.__nrHome.buyTier('tower'))).ok, false, '安い方への買い戻しはしない'); R.yen = 'ok';
    // 7. 命令（無料）。知らない家は断る
    for (const id of ['tower', 'shelter', 'secure', 's']) { assert.equal((await ex({ cmd: 'home', tier: id })).ok, true, id); assert.equal(await p.evaluate(() => window.__nrHome.tier), id); }
    assert.equal((await ex({ cmd: 'home', tier: 'castle' })).ok, false, '知らない家は断る'); R.cmd = 'ok';
    // 8. 保存: 読み込み直しても、豪華な家のまま・同じ場所
    await ex({ cmd: 'home', tier: 'shelter' }); await p.waitForFunction(() => window.__nrHome.built && window.__nrHome.tier === 'shelter', null, { timeout: 60000 }); await sleep(500);
    await p.close(); const q = await open();
    assert.equal(await q.evaluate(() => window.__nrHome.tier), 'shelter'); assert.deepEqual(await q.evaluate(() => window.__nrHome.pos), { x: -10, z: -70 }); R.save = 'ok';
    assert.deepEqual(errs, [], errs.join(' | '));
    console.log('結果', JSON.stringify(R)); console.log('luxury-home-local: 全項目 合格');
  } catch (e) { console.log('失敗:', e.message.slice(0, 700), '\n進行', JSON.stringify(R), '\nerrs', errs.join(' | ')); process.exitCode = 1; }
  await b.close(); web.close(); process.exit(process.exitCode || 0);
})();
