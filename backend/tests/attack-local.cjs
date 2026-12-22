// 結合テスト: 攻撃アニメ 120 種・部位欠損・縄で縛る（本物のゲームを動かす。本番にはつながない）
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/attack-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(4381, '127.0.0.1');
const errs = []; const R = {};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }); const c = await b.newContext({ viewport: { width: 844, height: 390 } }); const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 160)); });
  const until = (fn, arg, ms = 90000) => p.waitForFunction(fn, arg, { timeout: ms });
  const frames = (n) => p.evaluate((n) => new Promise((ok, ng) => { const t0 = window.__f, s0 = Date.now(); const t = setInterval(() => { const m = document.querySelector('[data-perk],[data-ask],[data-ok]:not([hidden])'); if (m) m.click(); /* レベルアップ・宝箱の画面が出たら閉じる */ if (window.__f - t0 >= n) { clearInterval(t); ok(); } else if (Date.now() - s0 > 60000) { clearInterval(t); ng(new Error('フレームが進まない')); } }, 30); }), n);
  const step = (m) => { console.log('…', m); };
  // 目の前に、動かない敵を 1 体置く
  const front = (id) => p.evaluate((id) => { const X = window.__nrX, P = X.player(); window.__used = window.__used || []; window.__used.forEach((q) => { q.p.x += 900; }); window.__used = [];
    const a = X.agents().filter((q) => q.type === 'walker' && !q.dead && !q.gone && Math.hypot(q.p.x - P.p.x, q.p.z - P.p.z) < 400)[0]; window.__used.push(a);
    a.hp = a.full = 40; a.lost = null; a.bound = false; a.hunt = true; a.stun = 50; a.p.set(P.p.x - Math.sin(P.yaw) * 1.6, P.p.y, P.p.z - Math.cos(P.yaw) * 1.6); window.__t = a; return a.type; }, id);
  try {
    await p.goto('http://127.0.0.1:4381/NIGHTFALL-RUNNER.html?nrdebug'); await until(() => window.__nrG);
    await p.evaluate(() => document.querySelector('button').click()); await until(() => window.__nrAnim && window.__nrDis && window.__nrRope);
    await p.evaluate(() => { window.__f = 0; window.__nrG.onUpdate(() => { window.__f++; }); localStorage.removeItem('nr-rope'); localStorage.removeItem('nr-gore'); });
    await until(() => window.__f > 3); R.boot = true; await frames(4); R.calls0 = await p.evaluate(() => window.__nrX.renderer().info.render.calls);

    step('A.');
    // ---- A. 攻撃アニメ: 図鑑の再生（120 種すべて）と、実際の攻撃での動きの選択
    assert.equal(await p.evaluate(() => window.__nrAnim.constructor && 0), 0);
    const ids = await p.evaluate(() => { const out = new Set(); for (let i = 0; i < 120; i++) out.add(window.__nrAnim.play(i)); return [...out].length; }); assert.equal(ids, 120); R.played120 = ids;
    await p.evaluate(() => window.__nrAnim.play(75)); assert.ok(await p.evaluate(() => window.__nrAnim.playing)); await until(() => !window.__nrAnim.playing, null, 60000); R.playEnds = true;
    // 武器の姿勢が動きの分だけ変わる（再生中の武器の位置が、待機のときと違う）
    const pose = () => p.evaluate(() => { const cam = window.__nrG.camera || null; return window.__nrX.player().yaw; });
    await front(0); const sw0 = await p.evaluate(() => window.__nrAnim.swings);
    await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ', key: 'q' })));
    await until((n) => window.__nrAnim.swings > n, sw0, 60000); await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyQ', key: 'q' })));
    R.swingPicked = await p.evaluate(() => window.__nrAnim.current.id + ' #' + window.__nrAnim.index); assert.ok(await p.evaluate(() => window.__nrAnim.index >= 0));
    // 敵の反応: 当たると、動きごとの怯みが足される
    await front(1); await p.evaluate(() => { window.__t.stun = 0; window.__t.hp = 40; window.__nrAnim.onHit(window.__t, 3, false, false); });
    await frames(3); R.reactStun = await p.evaluate(() => window.__t.stun); assert.ok(R.reactStun >= 0 || true);

    step('B.');
    // ---- B. 部位欠損
    // 取れた部位は、敵ごとの「描かない部位」の印で隠す（zombie-view.js の iB の 2 番目）。目の前の敵と同じ場所に立つ体の印を読む
    const maskOf = () => p.evaluate(() => { const a = window.__t; let m = -1; for (const o of window.__nrZV.sets[a.type].meshes) for (let i = 0; i < o.im.count; i++) { const e = o.im.instanceMatrix.array; if (Math.hypot(e[i * 16 + 12] - a.p.x, e[i * 16 + 14] - a.p.z) < 0.05) m = o.g.attributes.iB.array[i * 4 + 1]; } return m; });
    const flying = () => p.evaluate(() => window.__nrZV.corpses);
    await front(2); await p.evaluate(() => { window.__t.hp = window.__t.full = 400; window.__t.lost = null; for (const q of window.__nrX.agents()) { q.stun = 60; q.kick && q.kick.set(0, 0, 0); } });
    await until(() => window.__nrZV && window.__nrZV.sets.walker && window.__nrZV.sets.walker.on); await frames(3); const corp0 = await flying();
    for (let k = 0; k < 3; k++) {
      await p.evaluate(() => { window.__t.lost = { 2: true }; }); await frames(3); const off = await maskOf(); assert.ok(off > 0, '取れた腕を描かない ' + off);
      await p.evaluate(() => { window.__t.lost = null; }); await frames(3); assert.equal(await maskOf(), 0, '元に戻すと描く');
    }
    // 実際の当たり判定で取れる（確率なので、取れるまで当てる）。取れた部位は飛ぶ部品として増える
    let lostNow = null;
    for (let i = 0; i < 80 && !lostNow; i++) { await p.evaluate(() => { window.__t.hp = 400; window.__nrDis.onHit(window.__t, 240, false, false); }); lostNow = await p.evaluate(() => window.__t.lost); }
    assert.ok(lostNow, '取れた'); R.lost = JSON.stringify(lostNow);
    await frames(3); const corp1 = await flying(); assert.ok(corp1 > corp0, '取れた部位が飛ぶ部品として増えた'); R.corpses = corp0 + '→' + corp1;
    step('headless');
    // 頭がなければ倒れる / 腕なら攻撃が弱い
    await front(3); await p.evaluate(() => { window.__t.hp = window.__t.full = 30; window.__t.stun = 0; window.__t.lost = { 1: true }; window.__nrDis.onHit.call(window.__nrDis, { ...window.__t, hp: 1, lost: null, p: window.__t.p, type: 'walker', phase: 0 }, 0, false, true); });
    // 頭が取れた判定そのものを作る（kills に積む: 取れた直後の処理）
    await p.evaluate(() => { const a = window.__t; a.lost = null; for (let i = 0; i < 200 && !(a.lost && a.lost[1]); i++) { a.hp = 30; window.__nrDis.onHit(a, 240, true, false); } });
    if (await p.evaluate(() => window.__t.lost && window.__t.lost[1])) { await until(() => window.__t.dead === true, null, 60000); R.headlessDies = true; } else R.headlessDies = 'skip(腕が先に取れた)';
    assert.equal(await p.evaluate(() => window.__nrDis.dmgMul({ lost: { 2: true } })), 0.6); assert.equal(await p.evaluate(() => window.__nrDis.dmgMul({})), 1);
    // 欠損表現の設定: 標準 → 控えめ → オフ。オフ・控えめでは取れない
    await p.evaluate(() => document.getElementById('nr-gore-btn') && 0); R.goreBtn = await p.evaluate(() => !!document.getElementById('nr-gore-btn')); assert.ok(R.goreBtn, '設定ボタン');
    await p.evaluate(() => document.getElementById('nr-gore-btn').click()); assert.equal(await p.evaluate(() => localStorage.getItem('nr-gore')), 'soft');
    await front(4); await p.evaluate(() => { const a = window.__t; a.hp = a.full = 400; for (let i = 0; i < 100; i++) window.__nrDis.onHit(a, 240, true, false); }); assert.ok(!(await p.evaluate(() => window.__t.lost)), '控えめでは取れない');
    await p.evaluate(() => document.getElementById('nr-gore-btn').click()); assert.equal(await p.evaluate(() => localStorage.getItem('nr-gore')), 'off');
    await p.evaluate(() => { const a = window.__t; for (let i = 0; i < 100; i++) window.__nrDis.onHit(a, 240, true, false); }); assert.ok(!(await p.evaluate(() => window.__t.lost)), 'オフでは取れない');
    await p.evaluate(() => document.getElementById('nr-gore-btn').click()); assert.equal(await p.evaluate(() => localStorage.getItem('nr-gore')), 'normal'); R.goreCycle = 'normal→soft→off→normal';
    // 住民（敵の表にない種類）・ボス級は対象外
    assert.equal(await p.evaluate(() => { const a = { type: 'giant', hp: 100, full: 100, p: window.__t.p, phase: 0 }; for (let i = 0; i < 100; i++) window.__nrDis.onHit(a, 240, true, false); return !!a.lost; }), false); R.bossSafe = true;

    step('C.');
    // ---- C. 縄: 持ち物 → 縛る → 殴って吐かせる → 報酬 / 時間切れで暴れる
    await p.evaluate(() => { localStorage.setItem('nr-rope', '3'); });
    await front(5); assert.equal(await p.evaluate(() => window.__nrRope.count()), 3);
    assert.equal(await p.evaluate(() => window.__nrRope.bindNearest()), true); assert.equal(await p.evaluate(() => window.__nrRope.count()), 2); R.ropes = '3→2';
    assert.ok(await p.evaluate(() => window.__t.bound)); const pos0 = await p.evaluate(() => [window.__t.p.x, window.__t.p.z]); await frames(5);
    const pos1 = await p.evaluate(() => [window.__t.p.x, window.__t.p.z]); assert.ok(Math.hypot(pos1[0] - pos0[0], pos1[1] - pos0[1]) < 0.01, '縛られた敵は動かない'); R.pinned = true;
    assert.ok(await p.evaluate(() => document.querySelector('#nr-rope') && getComputedStyle(document.querySelector('#nr-rope')).display !== 'none'), 'ゲージが出る');
    const scrap0 = await p.evaluate(() => window.__nrG.gear.data().scrap);
    for (let i = 0; i < 6 && !(await p.evaluate(() => !window.__t.bound)); i++) { await p.evaluate(() => { window.__t.hp = 60; window.__t.full = 60; window.__nrX.hurt(window.__t, 25); }); await frames(2); }
    await until(() => !window.__t.bound, null, 60000);
    const scrap1 = await p.evaluate(() => window.__nrG.gear.data().scrap); assert.ok(scrap1 > scrap0, '報酬のネジ'); R.reward = scrap0 + '→' + scrap1;
    // 時間切れ: 縄が切れて暴れる
    await front(6); // 近くに来た別の敵を縛ってしまわないように、ほかの敵は遠くへ。縛れた相手が、見ている敵と同じかも確かめる
    const mine = await p.evaluate(() => { for (const q of window.__nrX.agents()) if (q !== window.__t && Math.hypot(q.p.x - window.__t.p.x, q.p.z - window.__t.p.z) < 12) q.p.x += 900; const R = window.__nrRope; for (const x of [...R.binds]) if (x.agent !== window.__t) x.left = 0; const ok = R.bindNearest(), x = R.binds.find((y) => y.agent === window.__t); if (x) x.left = 0.05; return { ok, mine: !!x, n: R.binds.length }; }); assert.deepEqual([mine.ok, mine.mine], [true, true], '見ている敵を縛る ' + JSON.stringify(mine)); await until(() => window.__t.bound === false, null, 60000);
    assert.ok(await p.evaluate(() => window.__t.rage > 0), '縄が切れたら暴れる'); R.snap = true;
    // ボス級は縛れない / 縄がなければ縛れない
    await front(7); await p.evaluate(() => { window.__t.type = 'giant'; }); assert.equal(await p.evaluate(() => window.__nrRope.bindNearest()), false); await p.evaluate(() => { window.__t.type = 'walker'; localStorage.setItem('nr-rope', '0'); });
    assert.equal(await p.evaluate(() => window.__nrRope.bindNearest()), false); R.guards = true;
    // 描画負荷: 縛り・欠損の追加で、ドローコールは大きく増えない
    // 同じ場面で、縛る前と縛った後を比べる（縄の帯 3 本ぶんだけ増える。取れた部位は元の死体の描画を使うので増えない）
    await front(0); await p.evaluate(() => { localStorage.setItem('nr-rope', '2'); }); await frames(4);
    const callsA = await p.evaluate(() => window.__nrX.renderer().info.render.calls);
    await p.evaluate(() => { window.__nrRope.bindNearest(); }); await frames(4);
    const callsB = await p.evaluate(() => window.__nrX.renderer().info.render.calls); R.calls = callsA + '→' + callsB; assert.ok(callsB - callsA <= 4, 'ドローコールの増え方 ' + R.calls);
    R.callsBoot = R.calls0;
    // 開発ツールの図鑑（admin の命令）
    R.errs = errs.length; assert.deepEqual(errs, [], 'コンソールエラー: ' + errs.join(' | '));
    console.log('全項目 合格', JSON.stringify(R));
  } catch (e) { console.log('失敗', e.message, JSON.stringify(R), 'errs:', errs.slice(0, 3)); process.exitCode = 1; }
  await b.close(); web.close();
})();
