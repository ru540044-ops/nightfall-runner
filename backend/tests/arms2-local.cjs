// 結合テスト: 管理者限定アイテム（追加 6 種）が本物のゲームで動く（本番にはつながない）
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/arms2-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(4393, '127.0.0.1');
const errs = []; const R = {};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 160)); });
  const until = (fn, arg, ms = 90000) => p.waitForFunction(fn, arg, { timeout: ms });
  const frames = (n) => p.evaluate((n) => new Promise((ok, ng) => { const t0 = window.__f, s0 = Date.now(); const t = setInterval(() => { const m = document.querySelector('[data-perk],[data-ask],[data-ok]:not([hidden])'); if (m) m.click(); if (window.__f - t0 >= n) { clearInterval(t); ok(); } else if (Date.now() - s0 > 85000) { clearInterval(t); ng(new Error('frames timeout')); } }, 100); }), n);
  // 目の前に動かない敵を置く（dx, dz はプレイヤーからの相対位置）
  const place = (dx, dz, i = 0) => p.evaluate(([dx, dz, i]) => { const X = window.__nrX, P = X.player(); window.__used = window.__used || [];
    const a = X.agents().filter((q) => q.type === 'walker' && !q.dead && !q.gone && !window.__used.includes(q))[0]; window.__used.push(a);
    a.hp = a.full = 40; a.lost = null; a.bound = false; a.hunt = true; a.p.set(P.p.x + dx, P.p.y, P.p.z + dz); a.stun = 0; window.__a = window.__a || []; window.__a[i] = a; return true; }, [dx, dz, i]);
  const dist = (i, ref) => p.evaluate(([i, ref]) => { const a = window.__a[i], r = ref === 'player' ? window.__nrX.player().p : ref; return Math.hypot(a.p.x - r.x, a.p.z - r.z); }, [i, ref]);
  const st = () => p.evaluate(() => JSON.parse(JSON.stringify(window.__nrArms.state().extra)));
  try {
    await p.goto('http://127.0.0.1:4393/NIGHTFALL-RUNNER.html?nrdebug'); await until(() => window.__nrG);
    await p.evaluate(() => { localStorage.removeItem('nr-rope'); document.querySelector('button').click(); }); await until(() => window.__nrArms && window.__nrX.agents());
    await p.evaluate(() => { window.__f = 0; window.__nrG.onUpdate(() => { window.__f++; }); }); await until(() => window.__f > 4 && window.__nrArms.state().ready);
    // ---- 0. 6 種が武器表に入り、持ち替えても描画が壊れない
    const types = ['healrod', 'decoy', 'gravorb', 'whistle', 'ropes', 'lens'];
    R.give = await p.evaluate((types) => { const g = window.__nrG.gear, d = g.data(); d.weapons = types.map((t) => ({ type: t, grade: 'std', mat: null, dur: 1 / 0 })); d.index = 0; g.load(d); return g.data().weapons.map((w) => w.type); }, types);
    assert.deepEqual(R.give, types);
    for (let i = 0; i < types.length; i++) { await p.evaluate(() => window.__nrG.gear.cycle(1)); await frames(2); } R.cycled = true;
    // ---- 1. 全体回復の杖
    await p.evaluate(() => { window.__nrG.hp = 10; window.__nrX.player().energy = 0.1; });
    assert.equal(await p.evaluate(() => window.__nrArms.use('healrod')), true);
    R.heal = await p.evaluate(() => [Math.round(window.__nrG.hp), window.__nrG.maxHp, window.__nrX.player().energy]); assert.equal(R.heal[0], R.heal[1]); assert.equal(R.heal[2], 1);
    assert.equal(await p.evaluate(() => window.__nrArms.use('healrod')), false); R.healCool = (await st()).cd.healrod; assert.ok(R.healCool > 0);
    // ---- 2. 分身の護符: 離れた雑魚が分身（置いた場所）へ寄る。ボス級は動かない
    await place(14, 0, 0); await p.evaluate(() => { window.__d0 = { x: window.__nrX.player().p.x, z: window.__nrX.player().p.z }; });
    const d0 = await dist(0, 'player');
    assert.equal(await p.evaluate(() => window.__nrArms.use('decoy')), true);
    await p.evaluate(() => { const P = window.__nrX.player(); P.p.x -= 12; });     // 本人は反対へ離れる → 敵は本人ではなく分身へ
    await frames(10); const d1 = await p.evaluate(() => { const a = window.__a[0], c = window.__d0; return Math.hypot(a.p.x - c.x, a.p.z - c.z); });
    R.decoy = [Math.round(d0 * 10) / 10, Math.round(d1 * 10) / 10]; assert.ok(d1 < d0 - 0.5, `分身へ寄っていない ${d0} → ${d1}`);
    assert.equal((await st()).decoy, true);
    assert.equal(await p.evaluate(() => window.__nrArms.use('decoy')), false);   // 使用間隔
    // ---- 3. 重力球: 着弾点の近くの敵が引き寄せられ、最後に爆ぜる
    await p.evaluate(() => { window.__nrX.player().p.x += 12; });
    // 着弾点は「いまの向きの 22m 先」（向きはゲーム側が決めるので、実際の向きから求める）
    const cen = await p.evaluate(() => { const P = window.__nrX.player(); return { x: P.p.x - Math.sin(P.yaw) * 22, z: P.p.z - Math.cos(P.yaw) * 22, dx: -Math.sin(P.yaw) * 22 + 3, dz: -Math.cos(P.yaw) * 22 }; });
    await place(cen.dx, cen.dz, 1);
    const g0 = await dist(1, cen);
    assert.equal(await p.evaluate(() => window.__nrArms.use('gravorb')), true);
    await frames(6); const g1 = await dist(1, cen); R.orbPull = [Math.round(g0 * 10) / 10, Math.round(g1 * 10) / 10]; assert.ok(g1 < g0 - 0.5, '引き寄せられていない');
    await frames(50); R.orbBlast = await p.evaluate(() => [window.__a[1].dead || window.__a[1].hp <= 0, window.__nrArms.state().extra.orb]);
    assert.equal(R.orbBlast[1], false, '重力球が終わっていない');
    // ---- 4. 天候操作の笛: 昼夜が入れ替わり、時間の上書きが入る
    const night0 = await p.evaluate(() => window.__nrX.ls() < 0.28);
    assert.equal(await p.evaluate(() => window.__nrArms.use('whistle')), true);
    R.whistle = await p.evaluate(() => [globalThis.NRT.hour, window.__nrArms.state().extra.whistleLeft]); assert.equal(R.whistle[0], night0 ? 12 : 0); assert.ok(R.whistle[1] > 100);
    await p.evaluate(() => { globalThis.NRT.hour = -1; });
    // ---- 5. 縄の無限束: 持っているだけで縄が最大まで増える
    await until(() => JSON.parse(JSON.stringify(window.__nrRope.count())) === window.__nrRope.cap, null, 20000); R.ropes = await p.evaluate(() => window.__nrRope.count());
    assert.equal(R.ropes, 20);
    // ---- 6. 全知の眼鏡: 画面に周囲の敵の一覧が出る
    assert.equal(await p.evaluate(() => window.__nrArms.use('lens')), true); await frames(4);
    R.lens = await p.evaluate(() => { const e = document.getElementById('nr-lens'); return e ? [e.style.display, e.textContent.slice(0, 40)] : null; });
    assert.ok(R.lens && R.lens[0] !== 'none' && R.lens[1].includes('周囲'), '眼鏡の表示が出ない ' + JSON.stringify(R.lens));
    assert.deepEqual(errs, []);
    console.log('合格', JSON.stringify(R));
  } catch (e) { console.log('失敗', e.message.split('\n').slice(0, 5).join(' / '), JSON.stringify(R), errs.slice(0, 3)); process.exitCode = 1; }
  await b.close(); web.close();
})();
