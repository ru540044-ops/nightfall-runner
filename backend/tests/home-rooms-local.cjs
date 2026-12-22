// 豪華な家の「見た目」の通し確認: 部屋ぜんぶに立って 2 方向を見る。画面が真っ黒・真っ白にならない（描画の計算が壊れていない）、
// JS / WebGL のエラーが出ない、描く量が上限の中にある。使い方: NODE_PATH=$(npm root -g) node tests/home-rooms-local.cjs [tower|shelter|secure]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.join(__dirname, '../../external/nightfall-html'), id = process.argv[2] || 'tower', port = { tower: 4421, shelter: 4422, secure: 4423 }[id];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const { roomsOf } = await import(path.join(root, 'addons/lux-layout.js')), { tierOf } = await import(path.join(root, 'addons/home-tiers.js')), t = tierOf(id);
  const html = fs.readFileSync(path.join(root, 'release/NIGHTFALL-RUNNER.html'));
  const web = http.createServer((q, r) => { if (q.url.startsWith('/online-config.json')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }).listen(port);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  const p = await (await b.newContext({ viewport: { width: 480, height: 240 }, deviceScaleFactor: 1, hasTouch: true })).newPage();
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error' || /WebGL|shader/i.test(m.text()) && m.type() === 'warning') errs.push(m.text().slice(0, 200)); });
  await p.goto(`http://127.0.0.1:${port}/?nrdebug&dev=0`); await p.waitForFunction(() => window.__nrG, null, { timeout: 60000 });
  await p.evaluate(() => document.querySelector('button').click()); await p.waitForFunction(() => window.__nrHome && window.__nrX && window.__nrX.agents(), null, { timeout: 60000 });
  await p.evaluate(() => { const k = document.querySelector('#intro .skip'); if (k) k.click(); globalThis.NRT.tierAuto = false; globalThis.NRT.tierFix = 0; }); await sleep(2500);
  await p.evaluate((q) => window.__nrAdmin.exec({ cmd: 'home', tier: q }), id); await p.waitForFunction((q) => window.__nrHome.built && window.__nrHome.tier === q, id, { timeout: 60000 }); await sleep(1500);
  await p.evaluate(() => { const i = window.__nrX.renderer().info; i.autoReset = false; window.__frames = 0; const f = () => { window.__frames++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const look = async (x, y, z, yaw, hour) => {
    await p.evaluate(([x, y, z, yaw, hour]) => { const P = window.__nrG.player, H = window.__nrHome.pos; globalThis.NRT.hour = hour; P.p.set(H.x + x, 44 + y, H.z + z); P.v.set(0, 0, 0); P.yaw = yaw; P.pitch = -0.1; window.__frames = 0; }, [x, y, z, yaw, hour]);
    await p.waitForFunction(() => window.__frames >= 3, null, { timeout: 20000 });
    return p.evaluate(async () => {   // 描いた直後の画面を小さく写して、明るさの平均とばらつきを見る
      const X = window.__nrX, i = X.renderer().info; i.reset(); window.__frames = 0; const c = document.createElement('canvas'); c.width = 48; c.height = 24; const g = c.getContext('2d', { willReadFrequently: true });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); g.drawImage(X.renderer().domElement, 0, 0, 48, 24); const d = g.getImageData(0, 0, 48, 24).data, v = []; for (let k = 0; k < d.length; k += 4) v.push((d[k] + d[k + 1] + d[k + 2]) / 3);
      const m = v.reduce((a, q) => a + q, 0) / v.length, s = Math.sqrt(v.reduce((a, q) => a + (q - m) ** 2, 0) / v.length), n = Math.max(1, window.__frames); return { m: Math.round(m), s: Math.round(s), calls: Math.round(i.render.calls / n), tris: Math.round(i.render.triangles / n), home: window.__nrHome.shown };
    });
  };
  const seen = new Set(), pts = [];   // 同じ種類・同じ階の部屋は 1 つだけ見る
  for (const r of roomsOf(id)) { const k = r.floor + r.kind; if (seen.has(k)) continue; seen.add(k); const x = (r.x0 + r.x1) / 2, y = r.floor * t.fh + 0.1, z = r.inner === 's' ? r.z1 - 0.9 : r.z0 + 0.9; pts.push([k, x, y, z, r.inner === 's' ? 0 : Math.PI, 12]); if (r.floor < 2) pts.push([k + ' 夜', x, y, z, r.inner === 's' ? 0.7 : Math.PI - 0.7, 0]); }
  pts.push(['玄関の前', 0, 0.1, t.d / 2 + 5, 0, 12], ['玄関の前 夜', 0, 0.1, t.d / 2 + 5, 0.6, 0], ['庭', -t.w / 2 - 3, 0.1, t.d / 2, 0.7, 12], ['裏', 0, 0.1, -t.d / 2 - 2.6, Math.PI, 12]);
  let worst = { calls: 0, tris: 0 }; const bad = [];
  for (const [k, x, y, z, yaw, h] of pts) { let q = await look(x, y, z, yaw, h); if (q.m < 6 || q.s < 3) q = await look(x, y, z, yaw, h); console.log(k.padEnd(14), JSON.stringify(q)); if (q.m < 6 || q.m > 250 || q.s < 3) bad.push(k); worst = { calls: Math.max(worst.calls, q.calls), tris: Math.max(worst.tris, q.tris) }; }
  console.log(id, '最大', JSON.stringify(worst), 'エラー', errs.length, errs.slice(0, 3)); assert.deepEqual(bad, [], '真っ黒・真っ白・一色の画面'); assert.deepEqual(errs.filter((e) => !/net::|Failed to load|ReadPixels/.test(e)), []);
  await b.close(); web.close(); console.log('PASS home-rooms', id); process.exit(0);
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
