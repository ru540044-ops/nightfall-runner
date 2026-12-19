// 結合テスト: レベルの進み方（本物のゲーム）。画面が止まらない・既存セーブの換算・山場まで待たせる・強化ボタン・あと少し・?classiclevel。本番にはつながない
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/levelpace-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(4395, '127.0.0.1');
const errs = []; const R = {};
const OLD_270 = 270;   // 元の式で Lv5 の途中（30+50+70+90=240 に 30）
(async () => {
  const L = await import('file://' + path.resolve('../external/nightfall-html/addons/level-pace.js'));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (query, autoPerk = false) => {
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }); const p = await ctx.newPage();
    await p.addInitScript((t) => { if (!sessionStorage.__seed) { sessionStorage.__seed = '1'; localStorage.setItem('nr-exp', String(t)); localStorage.removeItem('nr-exp-curve'); localStorage.removeItem('nr-exp-held'); } }, OLD_270);
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push('console: ' + m.text().slice(0, 160)); });
    await p.goto('http://127.0.0.1:4395/NIGHTFALL-RUNNER.html?nrdebug' + query); await p.waitForFunction(() => window.__nrG, null, { timeout: 90000 });
    await p.evaluate(() => document.querySelector('button').click()); await p.waitForFunction(() => window.__nrPace && window.__nrX.agents(), null, { timeout: 120000 });
    await p.evaluate(() => { window.__f = 0; window.__nrG.onUpdate(() => { window.__f++; }); globalThis.NRT.god = true; globalThis.NRT.hour = 12; }); if (!autoPerk) await p.waitForFunction(() => window.__f > 4, null, { timeout: 60000 });
    const frames = (n) => p.evaluate((n) => new Promise((ok, ng) => { const t0 = window.__f, s0 = Date.now(); const t = setInterval(() => { const m = document.querySelector('[data-ask],[data-ok]:not([hidden])'); if (m) m.click(); const sk = [...document.querySelectorAll('button')].find((x) => /^スキップ$/.test(x.textContent.trim()) && x.offsetParent); if (sk) sk.click(); const rs = [...document.querySelectorAll('button')].find((x) => /^RESUME/.test(x.textContent.trim()) && x.offsetParent); if (rs) rs.click(); if (window.__f - t0 >= n) { clearInterval(t); ok(); } else if (Date.now() - s0 > 80000) { clearInterval(t); ng(new Error('frames timeout')); } }, 100); }), n);
    return { p, frames };
  };
  const info = (p) => p.evaluate(() => ({ lv: window.__nrG.level.lv, total: window.__nrG.level.total, held: window.__nrPace.held, pending: window.__nrG.spree.pending, choosing: window.__nrG.spree.choosing, modal: !!(document.querySelector('[data-perk]') && document.querySelector('[data-perk]').offsetParent), curve: localStorage.getItem('nr-exp-curve') }));
  try {
    // ---------- 新しい進み方
    const { p, frames } = await open(''); await frames(4);
    let s = await info(p); R.start = s;
    assert.equal(s.lv, 5, '既存セーブは換算されて、同じレベルのまま'); assert.equal(s.curve, 'v2'); assert.equal(s.pending, L.perkPoints(5), 'Lv5 の強化ポイントは 2 つ（2 レベルごと）'); assert.equal(s.modal, false, '始まってすぐも、強化の画面は自動で出ない');
    // 1) あと少し: 95% のとき、脈打って「あと N」が出る
    await p.evaluate((x) => window.__nrG.reward(0, x), Math.round(L.needNew(5) * 0.95) - L.levelOf(s.total).into); await frames(4);
    const near = await p.evaluate(() => { const e = document.getElementById('level'); return { cls: e.className, left: (document.getElementById('nrLvLeft') || {}).textContent }; });
    R.near = near; assert.ok(/nrNear/.test(near.cls) && /nrShow/.test(near.cls), 'あと少しで脈打つ'); assert.match(near.left, /^あと \d+$/);
    // 2) 大量の経験値: レベルは山場まで上がらず、画面も止まらない（強化の選択画面が出ない）
    const lvBefore = (await info(p)).lv; await p.evaluate(() => window.__nrG.reward(0, 3000)); await frames(10);
    s = await info(p); R.held = s; assert.equal(s.lv, lvBefore, '満タンで待つ'); assert.ok(s.held > 0); assert.equal(s.modal, false, '強化の画面は自動で出ない');
    const full = await p.evaluate(() => ({ cls: document.getElementById('level').className, left: document.getElementById('nrLvLeft').textContent })); assert.ok(/nrFull/.test(full.cls)); assert.equal(full.left, '満タン！');
    // 3) 20 秒たつと出る（山場の代わり）→ 上がる・強化ボタンが出る・まだ画面は止まらない
    await p.evaluate(() => window.__nrPace.tick(25)); await frames(6);
    s = await info(p); R.released = s; assert.ok(s.lv > lvBefore, '山場で上がる'); assert.equal(s.held, 0);
    assert.equal(s.modal, false, '上がっても自動では出ない'); assert.ok(s.pending > L.perkPoints(5), '強化ポイントがたまる');
    // 4) 「強化 ×N」ボタン: 見えていて 44px 以上、他に隠れていない。押すと選択画面が開く
    await frames(4);
    const btn = await p.evaluate(() => { const e = document.getElementById('nrPerkBtn'), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { on: e.classList.contains('on'), w: r.width, h: r.height, top: t === e, text: e.textContent }; });
    R.btn = btn; assert.ok(btn.on && btn.w >= 44 && btn.h >= 44 && btn.top, JSON.stringify(btn)); assert.equal(btn.text, '強化 ×' + s.pending);
    await p.evaluate(() => { const e = document.getElementById('nrPerkBtn'); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); e.click(); });
    await p.waitForFunction(() => { const e = document.querySelector('[data-perk]'); return e && e.offsetParent; }, null, { timeout: 20000 }); R.opened = true;
    const before = (await info(p)).pending; await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelector('[data-perk]').click()); await frames(6);
    s = await info(p); assert.equal(s.pending, before - 1); assert.equal(s.modal, false, '1 つ選んだあとも、次の画面は自動で出ない');
    // 5) 敵を倒したときの経験値: 基本の量か、ひらめきの 3 倍（配線が生きている）
    const k = await p.evaluate(() => { const X = window.__nrX, P = X.player(), a = X.agents().find((q) => !q.dead && !q.boss); const base = X.ne()[a.type].exp, t0 = window.__nrG.level.total, h0 = window.__nrPace.held; a.p.set(P.p.x, P.p.y, P.p.z - 1.5); X.hurt(a, 999999); return { base, t0, h0 }; });
    await frames(4); const after = await p.evaluate(() => window.__nrG.level.total + window.__nrPace.held); const gain = after - k.t0 - k.h0; R.kill = { base: k.base, gain };
    assert.ok(gain === k.base || gain === k.base * 3, `倒したときの経験値は ${k.base} か ${k.base * 3}: ${gain}`);
    await p.screenshot({ path: process.env.NR_SHOT || '/tmp/claude-0/s/527590748943/scratchpad/levelpace.png' });
    // ---------- ?classiclevel: 元のゲームどおり（自動で出る・毎レベル・待たせない）
    await p.context().close();   // 描画が遅いので、1 つ目を閉じてから 2 つ目を開く
    const c = await open('&classiclevel', true);
    await c.p.waitForFunction(() => { const e = document.querySelector('[data-perk]'); return e && e.offsetParent; }, null, { timeout: 60000 }); R.classicModal = true;   // classic は、始まってすぐ強化の画面が自動で出る（元のゲームどおり）
    s = await info(c.p); R.classicStart = s; assert.equal(s.lv, 5, 'classic は元の式のまま'); assert.equal(s.curve, null, 'classic は換算しない'); assert.equal(s.pending, 3, 'classic は毎レベル 1 つ（元のゲームは読み込み時に最大 3 つまで）');
    assert.equal(await c.p.evaluate(() => document.getElementById('nrPerkBtn') ? getComputedStyle(document.getElementById('nrPerkBtn')).display : 'none'), 'none', 'classic は強化ボタンを出さない');
    for (let i = 0; i < 6; i++) { await c.p.waitForTimeout(800); const vis = await c.p.evaluate(() => { const e = document.querySelector('[data-perk]'); if (e && e.offsetParent) { e.click(); return true; } return false; }); if (!vis) break; }   // 3 つ選ぶまで、次の画面が自動で出る（元のゲームどおり）
    await c.p.waitForFunction(() => window.__f > 4, null, { timeout: 60000 });
    await c.p.evaluate(() => window.__nrG.reward(0, 400)); await c.p.waitForTimeout(500);   // 上がると強化の画面がすぐ出てゲームが止まるので、フレームは待たない
    s = await info(c.p); assert.ok(s.lv > 5, '待たせず、すぐ上がる'); assert.equal(s.held, 0);
    assert.deepEqual(errs, []); console.log('合格', JSON.stringify(R));
  } catch (e) { console.log('失敗', e.message.split('\n').slice(0, 5).join(' / '), JSON.stringify(R), errs.slice(0, 3)); process.exitCode = 1; }
  await b.close(); web.close();
})();
