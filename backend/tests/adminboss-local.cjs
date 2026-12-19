// 結合テスト: 管理者ボス（夜に出現・倍率・倒すと称号と武器とおめでとう・記録パネル・朝の片付け）。本物のゲーム。本番にはつながない
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/adminboss-local.cjs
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
  const frames = (n) => p.evaluate((n) => new Promise((ok, ng) => { const t0 = window.__f, s0 = Date.now(); const t = setInterval(() => { const m = document.querySelector('[data-perk],[data-ask],[data-ok]:not([hidden])'); if (m) m.click(); const sk = [...document.querySelectorAll('button')].find((x) => /^スキップ$/.test(x.textContent.trim()) && x.offsetParent); if (sk) sk.click(); const rs = [...document.querySelectorAll('button')].find((x) => /^RESUME/.test(x.textContent.trim()) && x.offsetParent); if (rs) rs.click(); if (window.__f - t0 >= n) { clearInterval(t); ok(); } else if (Date.now() - s0 > 80000) { clearInterval(t); ng(new Error('frames timeout')); } }, 100); }), n);
  const st = () => p.evaluate(() => { const s = window.__nrAdminBoss.state(); return { ...s, agent: s.agent ? { type: s.agent.type, night: s.agent.night, hunt: s.agent.hunt, hp: s.agent.hp, full: s.agent.full, dead: s.agent.dead } : null }; });
  const killNow = () => p.evaluate(() => { const X = window.__nrX, P = X.player(), a = window.__nrAdminBoss.state().agent; a.p.set(P.p.x, P.p.y, P.p.z - 1.5); X.hurt(a, 999999); return a.dead || a.hp <= 0; });
  try {
    await p.goto('http://127.0.0.1:4393/NIGHTFALL-RUNNER.html?nrdebug'); await until(() => window.__nrG);
    await p.evaluate(() => { localStorage.removeItem('nr-adminboss'); localStorage.removeItem('nr-live'); document.querySelector('button').click(); }); await until(() => window.__nrAdminBoss && window.__nrX.agents() && window.__nrLynel);
    await p.evaluate(() => { window.__f = 0; window.__nrG.onUpdate(() => { window.__f++; }); }); await until(() => window.__f > 4);
    await p.evaluate(() => { globalThis.NRT.god = true; });   // 強い敵に殴られても死なない（遅い描画で、倒す前に死ぬのを防ぐ）
    // ---- 1. 昼は出ない。夜になると「夜の経過」が進む
    await p.evaluate(() => { globalThis.NRT.hour = 12; }); await frames(6);
    let s = await st(); assert.equal(s.active, false); assert.equal(s.nightSec, 0, '昼は夜の経過が進まない'); assert.equal(s.failed, false);
    await p.evaluate(() => { globalThis.NRT.hour = 0; }); await frames(6);
    s = await st(); R.night = s.nightSec; assert.ok(s.nightSec > 0, '夜になると進む'); assert.equal(s.active, false, '夜になってすぐは出ない');
    // ---- 2. プチ管理者を出す: 夜の敵として変身・敵の表の体力と同じ・目印が出る
    assert.equal(await p.evaluate(() => window.__nrAdminBoss.summon(0)), true);
    await frames(4); s = await st(); R.petit = s.agent;
    assert.equal(s.active, true); assert.equal(s.tier, 'petit'); assert.equal(s.agent.type, 'adm_petit'); assert.equal(s.agent.night, true); assert.equal(s.agent.hunt, true);
    const tableHp = () => p.evaluate(() => window.__nrX.ne().adm_petit.hp); assert.equal(s.agent.full, await tableHp()); assert.equal(s.viewVisible, true, '足元の輪と名札が出る');
    // ---- 3. 敵の強さの倍率（ライブ設定）が管理者にも効く
    const base = await tableHp();
    await p.evaluate(() => window.__nrLive.set({ mul: { enemy: 2, drop: 1, exp: 1, screws: 1 }, events: [] })); await frames(3);
    assert.equal(await tableHp(), base * 2); s = await st(); assert.equal(Math.round(s.agent.full), Math.round(base * 2), '出ている個体の体力も倍になる'); R.mul = [base, await tableHp()];
    await p.evaluate(() => window.__nrLive.set({ mul: { enemy: 1, drop: 1, exp: 1, screws: 1 }, events: [] })); await frames(3); assert.equal(await tableHp(), base);
    // ---- 4. 倒す: おめでとう・称号・報酬。持ち物かネジが増える
    await p.evaluate(() => { const d = window.__nrG.gear.data(); d.weapons = d.weapons.slice(0, 2); window.__nrG.gear.load(d); });
    const before = await p.evaluate(() => ({ scrap: window.__nrG.gear.data().scrap, n: window.__nrG.gear.data().weapons.length }));
    assert.ok(await killNow(), '倒せる');   // 倒した瞬間の表示を見る（数秒で自動で消えるため）
    const cong = await p.evaluate(() => { const e = document.getElementById('nrCong'); return { on: e.classList.contains('on'), text: e.textContent }; }); await frames(3);
    R.cong = cong.text; assert.ok(cong.on); assert.match(cong.text, /おめでとう！/); assert.match(cong.text, /プチ管理者/); assert.match(cong.text, /称号「プチ管理者を倒した者」/);
    const after = await p.evaluate(() => ({ scrap: window.__nrG.gear.data().scrap, n: window.__nrG.gear.data().weapons.length }));
    assert.ok(after.scrap > before.scrap, 'ネジが増える'); assert.ok(after.n > before.n, '武器が増える'); R.reward = [before, after];
    s = await st(); assert.equal(s.active, false); assert.equal(s.killed.petit, 1);
    assert.deepEqual(await p.evaluate(() => window.__nrAdminBoss.titles()), ['petit']);
    assert.equal(JSON.parse(await p.evaluate(() => localStorage.getItem('nr-adminboss'))).killed.petit, 1, '保存される');
    // ---- 5. 記録パネルに称号が出る
    await p.evaluate(() => document.getElementById('nrPgBtn').click());
    const panel = await p.evaluate(() => document.getElementById('nrPg').textContent); assert.match(panel, /称号（管理者ボス）/); assert.match(panel, /★ プチ管理者を倒した者/); assert.match(panel, /ヘッドadminを倒した者/); R.panel = true;
    await p.evaluate(() => document.querySelector('#nrPg [data-close]').click());
    // ---- 6. ヘッドadmin: 初回の撃破で固有武器「管理者の剣」が持ち物に入る（攻撃は弱い階級より強い）
    assert.equal(await p.evaluate(() => window.__nrX.wname('adminblade')), '管理者の剣');
    await p.evaluate(() => { window.__nrAdminBoss.reset(); const d = window.__nrG.gear.data(); d.weapons = d.weapons.slice(0, 2); window.__nrG.gear.load(d); });
    const dm = await p.evaluate(() => { const N = window.__nrX.ne(); return ['adm_petit', 'adm_normal', 'adm_full', 'adm_head'].map((k) => N[k].dmg); }); R.dmg = dm; assert.ok(dm[0] < dm[1] && dm[1] < dm[2] && dm[2] < dm[3]);
    assert.equal(await p.evaluate(() => window.__nrAdminBoss.summon(3)), true); await frames(3); s = await st(); assert.equal(s.agent.type, 'adm_head');
    assert.ok(await killNow()); await frames(3);
    const gotBlade = await p.evaluate(() => window.__nrG.gear.data().weapons.some((w) => w.type === 'adminblade')); assert.ok(gotBlade, '固有武器が入る'); R.blade = true;
    // ---- 7. 朝: 明るくなると自分で元の敵に戻し、目印を消して次を待つ
    await p.evaluate(() => { window.__nrAdminBoss.reset(); }); await frames(2);
    assert.equal(await p.evaluate(() => window.__nrAdminBoss.summon(0)), true); await frames(3);
    const agent0 = await p.evaluate(() => window.__nrAdminBoss.state().agent.was);
    await p.evaluate(() => { globalThis.NRT.hour = 12; });
    let dawn = false; for (let i = 0; i < 30 && !dawn; i++) { await frames(3); dawn = !(await st()).active; }
    assert.ok(dawn, '朝になっても戻らない'); R.dawn = true;
    s = await st(); assert.equal(s.viewVisible, false, '目印が消える');
    assert.equal(await p.evaluate(() => window.__nrAdminBoss.state().agent), null);
    const left = await p.evaluate(() => window.__nrX.agents().filter((a) => String(a.type).startsWith('adm_') && !a.dead).length); assert.equal(left, 0, '管理者のまま残らない');
    assert.ok(agent0 && !String(agent0).startsWith('adm_'), '元の種類を控えていた');
    // ---- 8. 追跡が終わって元ゲームが元に戻したとき（calm 相当）も、片付けて次を待つ
    await p.evaluate(() => { globalThis.NRT.hour = 0; window.__nrAdminBoss.reset(); }); await frames(2);
    assert.equal(await p.evaluate(() => window.__nrAdminBoss.summon(1)), true); await frames(3);
    await p.evaluate(() => { const a = window.__nrAdminBoss.state().agent; a.boss = a.night = a.hunt = false; a.type = a.was; }); await frames(3);
    s = await st(); assert.equal(s.active, false); assert.equal(s.viewVisible, false); R.calm = true;
    assert.deepEqual(errs, []);
    console.log('合格', JSON.stringify(R));
  } catch (e) {
    console.log('失敗', e.message.split('\n').slice(0, 5).join(' / '), JSON.stringify(R), errs.slice(0, 3)); process.exitCode = 1;
    try { console.log('診断', JSON.stringify(await p.evaluate(() => ({ f: window.__f, hp: window.__nrG.hp, txt: document.body.innerText.slice(0, 300), panel: document.getElementById('nrPg').className }))));
      await p.screenshot({ path: process.env.NR_SHOT || '/tmp/claude-0/s/527590748943/scratchpad/ab-fail.png' }); } catch { /* 診断は付け足し */ }
  }
  await b.close(); web.close();
})();
