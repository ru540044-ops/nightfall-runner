// 結合テスト: 地下の第 2 層（深層）。第 1 層の根を全部点けると開く・ボタンで降りる層を選べる・第 2 層の配置どおり・地上に漏れない・保存して復元・管理サイトの命令
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/deep-layer2-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict'); const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(4383, '127.0.0.1');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const errs = []; const R = {};
(async () => {
  const { LAYER2 } = await import(pathToFileURL(path.resolve('../external/nightfall-html/addons/deep-layer.js')).href);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }); const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }); const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  const until = (fn, arg, ms = 90000) => p.waitForFunction(fn, arg, { timeout: ms });
  const boot = async () => { await p.goto('http://127.0.0.1:4383/NIGHTFALL-RUNNER.html?nrdebug'); await until(() => window.__nrG); await p.evaluate(() => document.querySelector('button').click()); await until(() => window.__nrLayers && window.__nrSync && window.__nrAdmin); };
  const enter = () => p.evaluate(() => { const P = window.__nrG.player; P.p.set(0, 1.2, 20.6); P.v.set(0, -1, 0); window.__nrX.deepEnter(); });
  // その層の根元のグループだけの、描かれている三角形（親が隠れていれば数えない）。世界全体は時間とともに増えるので、比べない
  const layerTris = async (n) => { await p.evaluate(() => { const P = window.__nrG.player; P.p.set(0, 0, 6); P.v.set(0, 0, 0); P.yaw = 0; }); await sleep(2500);
    return p.evaluate((n) => { const tri = (o) => { if (!o.visible) return 0; let t = 0; if (o.isMesh && o.geometry) { const g = o.geometry; t = (g.index ? g.index.count : g.attributes.position.count) / 3; if (o.isInstancedMesh) t *= o.count; } for (const c of o.children) t += tri(c); return t; };
      const list = n === 1 ? window.__nrLayerHost.roots1 : window.__nrLayers.rootsOf(2); return Math.round(list.reduce((a, g) => a + tri(g), 0)); }, n); };
  const tris = async () => { await p.evaluate(() => { const P = window.__nrG.player; P.p.set(0, 0, 6); P.v.set(0, 0, 0); P.yaw = 0; }); await sleep(2500); return p.evaluate(() => window.__nrX.renderer().info.render.triangles); };   // いつも同じ場所・向きで数える
  try {
    await boot();
    await p.evaluate(() => { window.NRT.god = true; window.NRT.hour = 12; window.__toasts = [];   // 時刻を昼に固定（時刻で描くものが変わるので、三角形の比較がぶれないように）
      const g = window.__nrG, t = g.toast; g.toast = (m, ...a) => { window.__toasts.push(String(m)); return t.call(g, m, ...a); }; });
    // 1) 最初は閉じている
    let s = await p.evaluate(() => ({ layer: window.__nrLayers.layer, unlocked: window.__nrLayers.unlocked, btn: getComputedStyle(document.getElementById('nrLayerBtn')).display, sel: window.__nrLayers.select(2) }));
    assert.deepEqual(s, { layer: 1, unlocked: false, btn: 'none', sel: false }); R.closed = true;
    const base = await layerTris(1); assert.ok(base > 10000, '第 1 層の外側が地上から見えている ' + base);
    // 2) 第 1 層の根をすべて点けると開く（ボタンが出る・知らせが出る）
    await p.evaluate(() => { for (const r of window.__nrX.deepApi().roots) { r.on = true; r.age = 1; } });
    await until(() => window.__nrLayers.unlocked); await until(() => getComputedStyle(document.getElementById('nrLayerBtn')).display !== 'none');
    const btn = await p.evaluate(() => { const e = document.getElementById('nrLayerBtn'), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { w: r.width, h: r.height, top: t === e, text: e.textContent }; });
    R.btn = JSON.stringify(btn); assert.ok(btn.w >= 44 && btn.h >= 44 && btn.top && btn.text === '地下 第1層', R.btn);
    assert.ok((await p.evaluate(() => window.__toasts)).some((t) => t.includes('第 2 層が開いた'))); R.unlocked = true;
    // 3) ボタンを押す → 準備中 → 第 2 層に切り替わる
    await p.evaluate(() => document.getElementById('nrLayerBtn').click()); await until(() => window.__nrLayers.layer === 2, null, 120000); await until(() => document.getElementById('nrLayerBtn').textContent === '地下 第2層');
    assert.ok((await p.evaluate(() => window.__toasts)).some((t) => t.includes('準備中'))); R.switched = true;
    // 4) 地上からは、選んだ層の外側が見える（層が替われば見える地形も替わる）。三角形の数を記録して、あとで第 1 層に戻したときの漏れを確かめる
    const t12 = await layerTris(1), t22 = await layerTris(2); R.trisL2 = `L1=${t12} L2=${t22}`; assert.equal(t12, 0, '第 2 層のとき、第 1 層は描かれない'); assert.ok(t22 > 10000, '第 2 層の外側が地上から見えている');
    // 5) 降りる: 第 2 層の配置どおり（根 16・世界の座標 = (-x, 50-z)・地面の高さ・丘）
    await enter(); await until(() => window.__nrG.deep === true && window.__nrX.deepLayer() === 2); R.entered = true;
    const w = await p.evaluate(() => { const X = window.__nrX, k = X.kit(); return { n: X.deepApi().roots.length, pos: X.deepApi().roots.map((r) => { const q = new k.Vec3(); r.group.getWorldPosition(q); return [Math.round(q.x), Math.round(q.z)]; }), lit: X.deepApi().saved() }; });
    assert.equal(w.n, 16); assert.equal(w.lit, 0, '第 2 層の根は最初は消えている');
    LAYER2.roots.forEach(([x, z], i) => assert.ok(Math.abs(w.pos[i][0] - -x) <= 1 && Math.abs(w.pos[i][1] - (50 - z)) <= 1, `根 ${i}: ${w.pos[i]} ≠ ${[-x, 50 - z]}`)); R.roots = '16 個とも配置どおり';
    const [hx, hz, , hh] = LAYER2.hills[0], gHill = await p.evaluate(([x, z]) => window.__nrX.deepGround(x, z), [-hx, 50 - hz]), gFlat = await p.evaluate(() => window.__nrX.deepGround(0, 50));
    R.hill = `${gHill.toFixed(1)} vs ${gFlat.toFixed(1)}（丘の高さ ${hh}）`; assert.ok(gHill - gFlat > hh * 0.5, '丘の上が高くない ' + R.hill);
    // 6) 区画の名前は第 1 層だけ。第 2 層の端では出ない
    await p.evaluate(() => { const P = window.__nrG.player; P.p.set(-140, window.__nrX.deepGround(-140, 50) + 3, 50); P.v.set(0, 0, 0); }); await sleep(2500);
    assert.equal(await p.evaluate(() => window.__nrZones.current), null); R.zones = '第 2 層では区画の名前は出ない';
    // 7) 第 2 層で根を点ける → 保存される（第 1 層の保存とは別）
    await p.evaluate(() => { const r = window.__nrX.deepApi().roots[3]; r.on = true; r.age = 1; }); await until(() => window.__nrSync && localStorage.getItem('nr-deep-2') !== null, null, 30000);
    R.saved2 = await p.evaluate(() => localStorage.getItem('nr-deep-2')); assert.equal(R.saved2, JSON.stringify('0001000000000000')); assert.equal(await p.evaluate(() => localStorage.getItem('nr-deep')), null, '第 2 層の保存が、第 1 層の保存に混ざらない');
    // 8) 地上へ戻る → 第 1 層へ戻して降りる: 第 1 層の配置・根 16 個（全部点灯）
    await p.evaluate(() => window.__nrX.deepExit()); await until(() => window.__nrG.deep === false); await sleep(800);
    assert.equal(await p.evaluate(() => window.__nrLayers.select(1)), true);
    // 地上に漏れない: 第 1 層に戻したら、第 2 層は描かれず、第 1 層は第 2 層を作る前と同じ
    const back = await layerTris(1), gone = await layerTris(2); R.tris = `L1 ${base}→${back} / L2 ${gone}`; assert.equal(gone, 0, '第 1 層に戻したら、第 2 層は描かれない'); assert.ok(Math.abs(back - base) / base < 0.01, '第 1 層が元と違う ' + R.tris);
    await enter(); await until(() => window.__nrG.deep === true && window.__nrX.deepLayer() === 1);
    const l1 = await p.evaluate(() => { const X = window.__nrX, k = X.kit(), q = new k.Vec3(); X.deepApi().roots[0].group.getWorldPosition(q); return { n: X.deepApi().roots.length, x: Math.round(q.x), z: Math.round(q.z), lit: X.deepApi().saved() }; });
    assert.deepEqual(l1, { n: 16, x: 0, z: 46, lit: 16 }); R.layer1 = JSON.stringify(l1);
    await p.evaluate(() => window.__nrX.deepExit()); await until(() => window.__nrG.deep === false); await sleep(800);
    // 9) 管理サイトの命令（層の指定）。地下にいるときは地上へ戻るよう案内する
    const ack = await p.evaluate(() => window.__nrAdmin.exec({ cmd: 'deep', on: true, layer: 2 })); R.admin = ack; assert.match(ack, /第 2 層/); await until(() => window.__nrG.deep === true && window.__nrX.deepLayer() === 2);
    const err = await p.evaluate(() => { try { window.__nrAdmin.exec({ cmd: 'deep', on: true, layer: 1 }); return 'ok'; } catch (e) { return e.message; } }); assert.match(err, /地上へ戻って/); R.adminDeepErr = err;
    await p.evaluate(() => window.__nrX.deepExit()); await until(() => window.__nrG.deep === false);
    // 10) 読み込み直しても、第 2 層は開いたまま・根の保存も残る
    await boot(); const re = await p.evaluate(() => ({ unlocked: window.__nrLayers.unlocked, layer: window.__nrLayers.layer, btn: getComputedStyle(document.getElementById('nrLayerBtn')).display !== 'none' }));
    assert.deepEqual(re, { unlocked: true, layer: 1, btn: true }); R.reload = JSON.stringify(re);
    await p.evaluate(() => document.getElementById('nrLayerBtn').click()); await until(() => window.__nrLayers.layer === 2, null, 120000); await enter(); await until(() => window.__nrG.deep === true && window.__nrX.deepLayer() === 2);
    const lit2 = await p.evaluate(() => window.__nrX.deepApi().roots.map((r) => (r.on ? 1 : 0)).join('')); assert.equal(lit2, '0001000000000000'); R.restored = lit2;
    assert.deepEqual(errs, [], 'エラー: ' + errs.join(' | '));
    console.log('PASS deep-layer2-local', JSON.stringify(R));
  } catch (e) { console.log('FAIL', e.message.slice(0, 800)); console.log(JSON.stringify(R)); console.log('pageerrors', errs.join(' | ')); process.exitCode = 1; }
  await b.close(); web.close(); process.exit(process.exitCode || 0);
})();
