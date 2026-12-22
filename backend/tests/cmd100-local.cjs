// 結合テスト: ゲーム内コマンドセンターの 133 個の機能を、実際のパネルのボタンから 1 つずつ押して確かめる。
// 管理者武器 16 種が持ち物に入ること、調整が戻ること、移動が向きどおりであること、パネルが折りたためて 44px 以上であること。
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/cmd100-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict'); const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(4381, '127.0.0.1');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const errs = []; const R = {};
(async () => {
  const core = await import(pathToFileURL(path.resolve('../external/nightfall-html/addons/cmd-core.js')).href);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }); const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }); const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  const until = (fn, arg, ms = 90000) => p.waitForFunction(fn, arg, { timeout: ms });
  try {
    await p.goto('http://127.0.0.1:4381/NIGHTFALL-RUNNER.html?nrdebug'); await until(() => window.__nrG);
    await p.evaluate(() => document.querySelector('button').click()); await until(() => window.__nrCmd && window.__nrAdmin && window.__nrPower);
    await p.evaluate(() => { Object.defineProperty(window.__nrPower, 'tier', { get: () => 'creator' }); });   // サーバーなしで Creator として扱う
    await until(() => window.__nrCmd.tier === 'creator' && !document.getElementById('nrCmdBtn').hidden); R.tier = 'creator';
    await p.evaluate(() => document.getElementById('nrCmdBtn').click());
    // パネル: 9 グループ・折りたたみ・44px
    const panel = await p.evaluate(() => { const ds = [...document.querySelectorAll('#nrCmd details')]; return { groups: ds.map((d) => d.querySelector('summary').textContent), sum: Math.min(...ds.map((d) => d.querySelector('summary').getBoundingClientRect().height)), btn: [...document.querySelectorAll('#nrCmd .grid button')].length, minBtn: Math.min(...[...document.querySelectorAll('#nrCmd .grid button')].map((x) => x.getBoundingClientRect().height)) }; });
    R.panel = JSON.stringify({ groups: panel.groups.length, btn: panel.btn, sum: panel.sum, minBtn: panel.minBtn });
    assert.equal(panel.groups.length, 9, 'グループ: ' + panel.groups.join(',')); assert.ok(panel.btn >= 133, 'ボタン数 ' + panel.btn); assert.ok(panel.sum >= 44 && panel.minBtn >= 44, '44px 未満: ' + R.panel);
    await p.evaluate(() => { const d = document.querySelector('#nrCmd details'); d.open = false; d.dispatchEvent(new Event('toggle')); });
    // 敵に邪魔されない（無敵）。持ち物を空にして、武器を 1 つずつ押す
    await p.evaluate(() => { window.NRT.god = true; });
    const ADMIN = ['wallet', 'ropes', 'lens', 'watch', 'healrod', 'decoy', 'whistle', 'amulet', 'boots', 'gravorb', 'adminblade', 'rod', 'gatling', 'nuke', 'jet', 'tank'];
    const press = (label) => p.evaluate((label) => { const b = [...document.querySelectorAll('#nrCmd button')].find((x) => x.textContent.trim() === label); if (!b) throw new Error('ボタンがない: ' + label); b.click(); return window.__nrCmd.history[0]; }, label);
    const emptyBag = () => p.evaluate(() => { const d = window.__nrG.gear.data(); d.weapons = [{ type: 'pipe', grade: 'std', mat: null, dur: -1 }]; window.__nrG.gear.load(d); });   // 空は読み込まれないので、鉄パイプ 1 本にする
    const bagTypes = () => p.evaluate(() => window.__nrG.gear.data().weapons.map((w) => w.type));
    const miss = [];
    for (const t of ADMIN) {
      const f = core.FEATURES.find((x) => x.id === `w-${t}`); await emptyBag(); const h = await press(f.label);
      if (/失敗/.test(h) || !(await bagTypes()).includes(t)) miss.push(`${t}: ${h}`);
    }
    R.adminWeapons = `${ADMIN.length - miss.length}/${ADMIN.length}`; assert.equal(miss.length, 0, '入らなかった管理者武器: ' + miss.join(' / '));
    for (const f of core.FEATURES.filter((x) => x.id.startsWith('w-') && !ADMIN.includes(x.id.slice(2)) && x.id !== 'w-all')) { await emptyBag(); const h = await press(f.label); assert.ok(!/失敗/.test(h) && (await bagTypes()).includes(f.msg.value), `${f.id}: ${h}`); }
    await emptyBag(); await press('全部の武器をまとめて入手（強い順に 20 本まで）'); R.weaponAll = (await bagTypes()).length; assert.ok(R.weaponAll >= 10, '全部の武器: ' + R.weaponAll);
    // それ以外の全機能を押す。失敗してよいのは、状況が合わないものだけ
    const MAY_FAIL = new Set(['rope-bind', 'spawn1-lynel', 'warp-lynel']);
    const skip = (f) => f.special || f.id.startsWith('w-') || f.id === 'time-pause' || f.id === 'time-resume';
    const bad = []; let pressed = 0;
    for (const f of core.FEATURES) {
      if (skip(f)) continue; await p.evaluate(() => { const g = window.__nrG; g.player.p.y = Math.max(g.player.p.y, 0); });
      if (f.id.startsWith('spawn') || f.id === 'deep-out' || f.id.startsWith('deep-layer')) { const deep = await p.evaluate(() => window.__nrX.deepOn()); if (deep) await press('地上へ戻る'); }
      const h = await press(f.label); pressed++; if (/失敗/.test(h) && !MAY_FAIL.has(f.id) && !(f.id.startsWith('spawn') && /出せる敵がいません/.test(h))) bad.push(`${f.id}: ${h}`);   // 夜だけの敵などが世界にいないときは、出せなくてよい
      if (f.id === 'deep-in') await sleep(300);
    }
    R.pressed = pressed; assert.equal(bad.length, 0, '失敗した機能: ' + bad.join(' / '));
    // 時間を止める・動かす
    await press('時間を止める'); assert.equal(await p.evaluate(() => window.__nrAdmin.state().paused), true); await press('時間を動かす'); assert.equal(await p.evaluate(() => window.__nrAdmin.state().paused), false);
    // 調整: 変える → 戻す
    await press('足が速い（歩く 9・走る 16）'); assert.equal(await p.evaluate(() => [window.NRT.walk, window.NRT.run]).then((v) => v.join()), '9,16');
    await press('月の重力（ふわふわ）'); assert.equal(await p.evaluate(() => window.NRT.gravity), 10); await press('霧をなくす'); assert.equal(await p.evaluate(() => window.NRT.fogMul), 0);
    await press('調整をすべて元に戻す'); const back = await p.evaluate(() => ({ walk: window.NRT.walk, run: window.NRT.run, gravity: window.NRT.gravity, fogMul: window.NRT.fogMul, bloom: window.NRT.bloom })); R.back = JSON.stringify(back);
    assert.deepEqual(back, { walk: 5.8, run: 9.8, gravity: 21, fogMul: 1, bloom: 1 });
    // 移動: 上へ・前へ（向いている方向）
    if (await p.evaluate(() => window.__nrX.deepOn())) await press('地上へ戻る'); await press('スタート地点へ'); await sleep(400);
    const a = await p.evaluate(() => { const P = window.__nrG.player; return { x: P.p.x, y: P.p.y, z: P.p.z, yaw: P.yaw }; }); await press('上へ +30 m');
    const up = await p.evaluate(() => window.__nrG.player.p.y); R.up = `${a.y.toFixed(1)}→${up.toFixed(1)}`; assert.ok(up - a.y > 25 && up - a.y < 36, '上へ +30: ' + R.up);
    await press('スタート地点へ'); await sleep(400); const b0 = await p.evaluate(() => { const P = window.__nrG.player; return { x: P.p.x, z: P.p.z, yaw: P.yaw }; }); await press('前へ 30 m'); const b1 = await p.evaluate(() => { const P = window.__nrG.player; return { x: P.p.x, z: P.p.z }; });
    const dist = Math.hypot(b1.x - b0.x, b1.z - b0.z); R.fwd = dist.toFixed(1); assert.ok(dist > 25 && dist < 36, '前へ 30 m: ' + R.fwd); assert.ok(-Math.sin(b0.yaw) * (b1.x - b0.x) + -Math.cos(b0.yaw) * (b1.z - b0.z) > 20, '向きの前へ');
    // 閉じる・開く: 折りたたみの状態は描き直しても保つ
    await p.evaluate(() => { document.querySelector('#nrCmd .close').click(); }); await p.evaluate(() => { document.getElementById('nrCmdBtn').click(); });
    R.firstOpen = await p.evaluate(() => document.querySelector('#nrCmd details').open); assert.equal(R.firstOpen, false, '閉じたグループは閉じたまま');
    assert.deepEqual(errs, [], 'エラー: ' + errs.join(' | '));
    console.log('PASS cmd100-local', JSON.stringify(R));
  } catch (e) { console.log('FAIL', e.message.slice(0, 700)); console.log(JSON.stringify(R)); console.log('pageerrors', errs.join(' | ')); process.exitCode = 1; }
  await b.close(); web.close(); process.exit(process.exitCode || 0);
})();
