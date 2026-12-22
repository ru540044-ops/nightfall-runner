// 結合テスト: ライブ設定がゲームの敵・経験値・ネジ・ドロップ・ライネルに効く（本物のゲーム。本番にはつながない）
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/live-game-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(4392, '127.0.0.1');
const errs = []; const R = {};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 160)); });
  const until = (fn, arg, ms = 90000) => p.waitForFunction(fn, arg, { timeout: ms });
  // レベルアップの選択画面が出ると、ゲームが止まるので、押して閉じながら待つ
  const frames = (n) => p.evaluate((n) => new Promise((ok, ng) => { const t0 = window.__f, s0 = Date.now(); const t = setInterval(() => { const m = document.querySelector('[data-perk],[data-ask],[data-ok]:not([hidden])'); if (m) m.click(); if (window.__f - t0 >= n) { clearInterval(t); ok(); } else if (Date.now() - s0 > 80000) { clearInterval(t); ng(new Error('frames timeout')); } }, 100); }), n);
  const set = (mul, extra = {}) => p.evaluate(([m, x]) => window.__nrLive.set({ mul: { enemy: 1, drop: 1, exp: 1, screws: 1, ...m }, events: [], ...x }), [mul, extra]);
  try {
    await p.goto('http://127.0.0.1:4392/NIGHTFALL-RUNNER.html?nrdebug'); await until(() => window.__nrG);
    await p.evaluate(() => { localStorage.removeItem('nr-live'); document.querySelector('button').click(); }); await until(() => window.__nrLive && window.__nrX.agents() && window.__nrLynel);
    await p.evaluate(() => { window.__f = 0; window.__nrG.onUpdate(() => { window.__f++; }); }); await until(() => window.__f > 4);
    // ---- 1. 敵の強さ: 倍率をかけ、戻すと元に戻る（レベル連動と掛け合わさる）
    const hp = () => p.evaluate(() => window.__nrX.ne().walker.hp), dmg = () => p.evaluate(() => window.__nrX.ne().walker.dmg);
    const base = await hp(), baseD = await dmg();
    await set({ enemy: 2 }); await frames(3);
    R.enemyHp = [base, await hp()]; assert.equal(await hp(), base * 2); assert.equal(await dmg(), Math.round(baseD * 2));
    await set({}); await frames(3);
    assert.equal(await hp(), base); R.enemyBack = true;
    // ---- 2. 経験値・ネジ: 敵を 1 体倒す（夜にして、ボーナスの経験値も出す）
    await p.evaluate(() => { globalThis.NRT.hour = 0; });
    const kill = () => p.evaluate(() => { const X = window.__nrX, P = X.player(); const a = X.agents().filter((q) => q.type === 'walker' && !q.dead && !q.gone)[0]; a.hp = 0.5; a.lost = null; a.p.set(P.p.x, P.p.y, P.p.z - 1.5); X.hurt(a, 999); return a.dead || a.hp <= 0; });
    const snap = () => p.evaluate(() => ({ exp: window.__nrG.level.total + (window.__nrPace ? window.__nrPace.held : 0), scrap: window.__nrG.gear.data().scrap }));
    const gain = async () => { const s0 = await snap(); assert.ok(await kill()); await frames(2); const s1 = await snap(); return { exp: s1.exp - s0.exp, scrap: s1.scrap - s0.scrap }; };
    await p.evaluate(() => { window.__nrG.gear.gain(0); });
    // 基準の 1 体。たまに出る「ひらめき（経験値 ×3）」に当たったら測り直す（当たったままだと、2 倍と比べられない）
    const plain = await p.evaluate(() => window.__nrX.ne().walker.exp * 2);
    let g1 = await gain(); for (let i = 0; i < 3 && g1.exp > plain; i++) g1 = await gain(); R.gain1 = g1;
    await set({ exp: 2, screws: 3 });
    let g2 = null; for (let i = 0; i < 6 && !g2; i++) { const g = await gain(); if (g.scrap > 0) g2 = g; }
    R.gain2 = g2; assert.ok(g1.exp > 0, '経験値が増えない');
    assert.ok(g2.exp >= g1.exp * 2 - 1, `経験値が約 2 倍にならない ${g1.exp} → ${g2.exp}`);
    // ネジは「倒したときの報酬」の個数がばらつくので、3 倍の整数倍になっていることを見る
    assert.equal(g2.scrap % 3, 0, `ネジが 3 の倍数でない ${g2.scrap}`);
    // ---- 3. ドロップ率: 上限の ×5 でも壊れない（確率は 1 を超えても動く）
    await set({ drop: 5 }); assert.equal(await p.evaluate(() => window.__nrLive.drop(0.5)), 2.5);
    // ---- 4. ライネル: イベント中は復活が早い
    assert.equal(await p.evaluate(() => window.__nrLive.lynelRespawn(600)), 600);
    await set({}, { lynelRush: true, events: [{ id: 'x', kind: 'lynel', title: 'ライネル大量出現', ends_at: Date.now() + 36e5 }] });
    assert.equal(await p.evaluate(() => window.__nrLive.lynelRespawn(600)), 45); R.rush = true;
    // ---- 5. 端末に控えた値で、再読み込み直後から効く。サーバーの値が無いときは ×1 のまま
    await p.reload(); await until(() => window.__nrLive);
    R.cached = await p.evaluate(() => window.__nrLive.lynelRush()); assert.equal(R.cached, true);
    await p.evaluate(() => window.__nrLive.set(null)); assert.equal(await p.evaluate(() => window.__nrLive.mul('exp')), 1);
    assert.deepEqual(errs, []);
    console.log('合格', JSON.stringify(R));
  } catch (e) { console.log('失敗', e.message.split('\n').slice(0, 5).join(' / '), JSON.stringify(R), errs.slice(0, 3)); process.exitCode = 1; }
  await b.close(); web.close();
})();
