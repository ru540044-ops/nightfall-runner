// 結合テスト: 管理サイト相当のページ（iframe の親）から、本物のゲーム（release HTML）を操作する。本番にはつながない
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/admin-bridge-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium } = require('playwright');
process.env.NO_PROXY = '127.0.0.1,localhost'; process.env.no_proxy = '127.0.0.1,localhost';
const root = path.resolve('../external/nightfall-html/release');
const HOST = '<!doctype html><iframe id=g src="/NIGHTFALL-RUNNER.html?nrdebug" style="width:844px;height:390px;border:0"></iframe><script>window.msgs=[];addEventListener("message",e=>msgs.push(e.data));window.cmd=(o)=>g.contentWindow.postMessage(Object.assign({nr:"admin",id:Math.random().toString(36).slice(2)},o),location.origin)</script>';
const web = http.createServer((q, r) => { const u = q.url.split('?')[0];
  if (u === '/host.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(HOST); }
  if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': u.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(d); } }); }).listen(4377);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const errs = []; const R = {};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 900, height: 420 } });
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  const send = async (o) => { const id = 'i' + Math.random().toString(36).slice(2); await p.evaluate(([o, id]) => window.cmd({ ...o, id }), [o, id]); await p.waitForFunction((id) => window.msgs.some((m) => m.id === id), id, { timeout: 45000 }); return p.evaluate((id) => window.msgs.find((m) => m.id === id), id); };
  const G = (fn, arg) => p.frames()[1].evaluate(fn, arg);
  try {
    await p.goto('http://127.0.0.1:4377/host.html'); const fr = () => p.frames()[1];
    await p.waitForFunction(() => document.getElementById('g').contentWindow.__nrAdmin, null, { timeout: 90000 });
    // ゲームを開始（ボタンを押して、更新ループを動かす）
    await fr().evaluate(() => document.querySelector('button').click()); await sleep(1500);
    let a = await send({ cmd: 'ping' }); assert.equal(a.ok, true); R.ping = a.msg;
    await send({ cmd: 'snapshot' }); await p.waitForFunction(() => window.msgs.some((m) => m.nr === 'admin-state'), null, { timeout: 20000 });
    const hello = await p.evaluate(() => window.msgs.find((m) => m.nr === 'admin-hello')); assert.ok(hello.spec.length >= 20 && hello.types.includes('walker') && hello.sites.length === 23 && hello.tiers.length === 8, JSON.stringify({ spec: hello.spec.length, t: hello.types.length, s: hello.sites.length, ti: hello.tiers.length })); R.spec = hello.spec.length;
    const st = await p.evaluate(() => window.msgs.filter((m) => m.nr === 'admin-state').pop()); assert.ok(st.pos && st.maxHp > 0); R.state = { fps: st.fps, calls: st.calls, tris: st.tris, heap: st.heap };
    // 調整値・チート
    a = await send({ cmd: 'set', key: 'run', value: 11 }); assert.equal(a.ok, true); assert.equal(await G(() => window.NRT && window.NRT.run), 11);
    a = await send({ cmd: 'set', key: 'run', value: 'abc' }); assert.equal(a.ok, false);
    a = await send({ cmd: 'cheat', what: 'level', value: 12 }); assert.equal(a.ok, true, JSON.stringify(a)); assert.equal(await G(() => window.__nrX.lv()), 12); R.lv = 12;
    const sc0 = await G(() => window.__nrG.gear.data().scrap); a = await send({ cmd: 'cheat', what: 'screws', value: 500 }); assert.equal(await G(() => window.__nrG.gear.data().scrap), sc0 + 500);
    a = await send({ cmd: 'cheat', what: 'weapon', value: 'dragon' }); assert.equal(a.ok, true); assert.ok(await G(() => window.__nrG.gear.data().weapons.some((w) => w.type === 'dragon')));
    a = await send({ cmd: 'cheat', what: 'weapon', value: 'nonexistent' }); assert.equal(a.ok, false);
    a = await send({ cmd: 'cheat', what: 'weaponAll' }); assert.equal(await G(() => window.__nrG.gear.data().weapons.length), 20); R.bagFull = true;
    a = await send({ cmd: 'cheat', what: 'weapon', value: 'dragon' }); assert.equal(a.ok, false, '満杯のときは入れない');
    a = await send({ cmd: 'cheat', what: 'hour', value: 3 }); assert.equal(await G(() => window.NRT.hour), 3);
    a = await send({ cmd: 'cheat', what: 'god', value: true }); assert.equal(await G(() => window.NRT.god), true);
    await G(() => { window.__nrG.hp = 10; }); a = await send({ cmd: 'cheat', what: 'heal' }); assert.equal(await G(() => window.__nrG.hp), await G(() => window.__nrG.maxHp));
    // 敵
    const before = await G(() => window.__nrX.agents().filter((a) => !a.dead && !a.gone && a.hunt).length);
    a = await send({ cmd: 'spawn', kind: 'walker', n: 3 }); assert.equal(a.ok, true, a.msg); const near = await G(() => { const p = window.__nrX.player().p; return window.__nrX.agents().filter((a) => !a.dead && a.hunt && a.type === 'walker' && a.p.distanceTo(p) < 20).length; }); assert.ok(near >= 3, '近くに出た ' + near); R.spawned = near;
    a = await send({ cmd: 'spawn', kind: 'lynel' }); R.lynel = a.msg;
    a = await send({ cmd: 'spawn', kind: 'nope' }); assert.equal(a.ok, false);
    a = await send({ cmd: 'ai', frozen: true }); assert.equal(a.ok, true); await sleep(400);
    assert.equal(await G(() => window.__nrAdmin.state().frozen), true);
    a = await send({ cmd: 'hitbox', on: true }); await sleep(700); R.hitboxes = await G(() => window.__nrX.scene().children.filter((c) => c.material && c.material.wireframe && c.visible).length); assert.ok(R.hitboxes > 0, '当たり判定の球が出る');
    a = await send({ cmd: 'hitbox', on: false }); await sleep(300); assert.equal(await G(() => window.__nrX.scene().children.filter((c) => c.material && c.material.wireframe && c.visible && c.renderOrder === 999).length), 0);
    a = await send({ cmd: 'clear' }); assert.equal(await G(() => window.__nrX.agents().filter((a) => !a.dead && !a.gone).length), 0); R.clear = a.msg;
    // ワープ・時間
    a = await send({ cmd: 'warp', to: 'hamlet' }); assert.equal(a.ok, true); const px = await G(() => window.__nrG.player.p.x); assert.ok(Math.abs(px + 96) < 3, 'ふたば集落へ ' + px);
    a = await send({ cmd: 'warp', to: 'start' }); assert.equal(await G(() => Math.round(window.__nrG.player.p.x)), 0);
    a = await send({ cmd: 'warp', to: 'nosuchsite' }); assert.equal(a.ok, false);
    // 地下へ降りる・戻る（地下では地上の敵を出せない）
    a = await send({ cmd: 'deep', on: true }); assert.equal(a.ok, true, a.msg); await p.waitForFunction(() => document.getElementById('g').contentWindow.__nrG.deep === true, null, { timeout: 60000 }); R.deep = true;
    a = await send({ cmd: 'spawn', kind: 'walker', n: 1 }); assert.equal(a.ok, false); assert.match(a.msg, /地下/);
    await p.waitForFunction(() => window.msgs.filter((m) => m.nr === 'admin-state').pop().deep === true, null, { timeout: 30000 });
    a = await send({ cmd: 'deep', on: false }); assert.equal(a.ok, true); await p.waitForFunction(() => document.getElementById('g').contentWindow.__nrG.deep === false, null, { timeout: 60000 });
    a = await send({ cmd: 'time', scale: 2 }); assert.equal(await G(() => window.__nrTime.k), 2); a = await send({ cmd: 'time', scale: 1 });
    a = await send({ cmd: 'time', paused: true }); assert.equal(await G(() => window.__nrAdmin.state().paused), true); a = await send({ cmd: 'time', paused: false });
    // ログとエラー転送
    const logs = await p.evaluate(() => window.msgs.filter((m) => m.nr === 'admin-log').map((m) => m.text)); assert.ok(logs.some((t) => /Lv/.test(t)) && logs.some((t) => /ネジ/.test(t)), 'ログ: ' + logs.length); R.logs = logs.length;
    await G(() => { setTimeout(() => { throw new Error('テスト用のエラー'); }, 0); }); await sleep(800);
    assert.ok(await p.evaluate(() => window.msgs.some((m) => m.nr === 'admin-log' && m.level === 'err' && /テスト用のエラー/.test(m.text))), 'エラーが転送される');
    await sleep(1500); const lastSt = await p.evaluate(() => window.msgs.filter((m) => m.nr === 'admin-state').pop()); assert.ok(lastSt.calls > 50 && lastSt.tris > 1000, '描画負荷が測れている ' + JSON.stringify({ c: lastSt.calls, t: lastSt.tris })); R.calls = lastSt.calls;
    // 管理サイト以外・埋め込まれていないゲームは、何も受け付けない
    const p2 = await b.newPage(); await p2.goto('http://127.0.0.1:4377/NIGHTFALL-RUNNER.html?nrdebug'); await p2.waitForFunction(() => window.__nrAdmin, null, { timeout: 90000 });
    await p2.evaluate(() => window.postMessage({ nr: 'admin', cmd: 'cheat', what: 'level', value: 50, id: 'x' }, '*')); await sleep(500);
    assert.equal(await p2.evaluate(() => window.__nrX.lv()), 1, '埋め込まれていないゲームは無視する'); R.standalone = 'ignored';
    const p3 = await b.newPage(); await p3.goto('http://127.0.0.1:4377/NIGHTFALL-RUNNER.html');   // ?nrdebug なし = ローカルの親は許可されない
    await p3.setContent('<iframe id=g src="http://127.0.0.1:4377/NIGHTFALL-RUNNER.html"></iframe>').catch(() => {});
    assert.deepEqual(errs.filter((e) => !/テスト用のエラー/.test(e)), [], 'ページエラー');
    console.log('合格', JSON.stringify(R));
  } catch (e) { console.log('失敗:', e.message.slice(0, 300), (e.stack.match(/cjs:\d+/) || [])[0], JSON.stringify(R), errs.slice(0, 3)); process.exitCode = 1; }
  await b.close(); web.close();
})();
