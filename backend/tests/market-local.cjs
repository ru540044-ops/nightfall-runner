// 結合テスト: お金（通貨 4 種・両替）と株。実際のゲームを開いて、画面・売り買い・10 秒ごとの値動き・もらえる所・夜や拠点とのつながり・保存を確かめる。
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/market-local.cjs [play|world]
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve('../external/nightfall-html/release'), part = process.argv[2] || 'all', port = part === 'world' ? 4407 : 4406;
const page = fs.readFileSync(process.env.PAGE || path.join(root, 'NIGHTFALL-RUNNER.html'));
const web = http.createServer((q, r) => { if (q.url.startsWith('/online-config')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(page); }).listen(port, '127.0.0.1');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const errs = []; const R = {};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }); const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const open = async (q = '', want = true) => { const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await p.goto(`http://127.0.0.1:${port}/?nrdebug${q}`); await p.waitForFunction(() => window.__nrG, null, { timeout: 60000 }); await p.evaluate(() => document.querySelector('button').click());
    await p.waitForFunction((w) => (w ? window.__nrMoney && window.__nrPhone && window.__nrX.agents() : window.__nrX && window.__nrX.agents()), want, { timeout: 60000 });
    await p.evaluate(() => { const k = document.querySelector('#intro .skip'); if (k) k.click(); globalThis.NRT.god = true; globalThis.NRT.hour = 12; }); return p; };
  const ex = (p, m) => p.evaluate((m) => { try { return { ok: true, text: window.__nrAdmin.exec(m) }; } catch (e) { return { ok: false, text: e.message }; } }, m);
  const go = (p, x, y, z) => p.evaluate(([x, y, z]) => { const P = window.__nrG.player; P.p.set(x, y, z); P.v.set(0, 0, 0); }, [x, y, z]);
  const have = (p, id) => p.evaluate((id) => window.__nrMoney.wallet.have(id), id);
  const tap = (p, sel, text) => p.evaluate(([sel, text]) => { const e = [...document.querySelectorAll(sel)].find((x) => x.textContent.includes(text)); if (!e) return null; const r = e.getBoundingClientRect(); e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return r && { x: q.x + q.width / 2, y: q.y + q.height / 2 }; }, [sel, text]).then(async (q) => { assert.ok(q, `${text} がある`); await sleep(80); await p.touchscreen.tap(q.x, q.y); await sleep(150); });
  try {
    if (part !== 'world') {
      const p = await open(); await p.evaluate(() => { window.__nrHome.yen.set(100000); window.__nrPhone.openPhone(); });
      // 1. 株: 指で押して買う。yen が減り、株が増える。買ってすぐ売ると損
      await tap(p, '.nrTabs button', '株'); await tap(p, '.nrAs', 'スーパー SUPER'); await tap(p, '.nrRow button[aria-label$="10 買う"]', '10');
      const a = await p.evaluate(() => ({ n: window.__nrMoney.wallet.have('super'), y: window.__nrHome.yen.balance, note: document.querySelector('.nrPnl.on .nrCols').textContent.includes('買った') })); assert.equal(a.n, 10); assert.ok(a.y < 100000 && a.note); R.buy = JSON.stringify(a);
      // 2. スマホを開いたままでも、10 秒ごとに値段が動いて、画面も変わる
      const t0 = await p.evaluate(() => ({ t: window.__nrMoney.market.t, h: window.__nrMoney.market.h.super.slice(-3) })); await p.waitForFunction((t) => window.__nrMoney.market.t > t, t0.t, { timeout: 30000 }); R.tick = 'ok';
      await tap(p, '.nrRow button[aria-label$="全部 売る"]', '全部'); assert.equal(await have(p, 'super'), 0);
      // 3. お金: 両替。買えない数のボタンは押せない
      await tap(p, '.nrTabs button', 'お金'); await tap(p, '.nrAs', '金'); assert.equal(await p.evaluate(() => document.querySelector('.nrRow button[aria-label$="100 買う"]').disabled), true); await tap(p, '.nrRow button[aria-label$=" 1 買う"]', '1'); assert.equal(await have(p, 'gold'), 1);
      // 4. ボタンは 44px 以上、画面からはみ出さない
      const ui = await p.evaluate(() => [...document.querySelectorAll('.nrPnl.on button')].map((e) => e.getBoundingClientRect()).filter((r) => r.width && (r.width < 44 || r.height < 44)).length + [...document.querySelectorAll('.nrPnl.on .body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length); assert.equal(ui, 0);
      // 5. 保存: 開き直しても、持ち物も値動きも続きから
      const s1 = await p.evaluate(() => ({ t: window.__nrMoney.market.t, s: window.__nrMoney.market.s, yen: window.__nrHome.yen.balance })); await p.close(); const q = await open(); const s2 = await q.evaluate(() => ({ t: window.__nrMoney.market.t, s: window.__nrMoney.market.s, yen: window.__nrHome.yen.balance, gold: window.__nrMoney.wallet.have('gold') }));
      assert.ok(s2.t >= s1.t && s2.t < s1.t + 6, JSON.stringify([s1, s2])); if (s1.t === s2.t) assert.equal(s1.s, s2.s); assert.equal(s2.gold, 1); assert.equal(s2.yen, s1.yen); R.save = 'ok';
      // 6. 命令
      assert.equal((await ex(q, { cmd: 'money', cur: 'nc', n: 500 })).ok, true); assert.equal(await have(q, 'nc'), 500); assert.equal((await ex(q, { cmd: 'money', cur: 'zzz', n: 5 })).ok, false); assert.equal((await ex(q, { cmd: 'money', cur: 'usd', n: '5' })).ok, false); assert.equal(await have(q, 'usd'), 0);
      const pr = () => q.evaluate(() => window.__nrMoney.price('uv')); const p0 = await pr(); assert.equal((await ex(q, { cmd: 'market', op: 'up' })).ok, true); assert.ok((await pr()) > p0 * 1.15); assert.equal((await ex(q, { cmd: 'market', op: 'news' })).ok, true); assert.equal((await ex(q, { cmd: 'market', op: 'x' })).ok, false); assert.equal((await ex(q, { cmd: 'market', op: 'reset' })).ok, true); assert.equal(await have(q, 'nc'), 500, '持っている分は残る'); R.cmd = 'ok';
      // 7. 死んでも、通貨と株は減らない。手持ちの yen だけ 1 割減る
      await q.evaluate(() => { globalThis.NRT.god = false; window.__nrHome.yen.set(1000); window.__died = 0; window.__nrG.onReset((fresh) => { if (!fresh) window.__died++; }); window.__nrG.hp = 0; }); await q.waitForFunction(() => window.__died > 0 && window.__nrG.hp > 0, null, { timeout: 30000 }); await sleep(1500); assert.equal(await have(q, 'nc'), 500); R.death = 'ok'; R.yenAfterDeath = await q.evaluate(() => window.__nrHome.yen.balance);  assert.equal(R.yenAfterDeath, 900); await q.close();
      // 8. ?nophone でも落ちない（スマホの画面は出ない）
      const n = await open('&nophone'); await sleep(1500); assert.equal(await n.evaluate(() => { const x = document.querySelector('.nrPhBtn'); return !x || x.hidden; }), true); await n.close(); R.nophone = 'ok';
    }
    if (part !== 'play') {
      const p = await open(); await p.waitForFunction(() => window.__nrHome.built && window.__nrCity.on, null, { timeout: 60000 });
      // 9. 箱: 宝箱で ドルと金、軍の箱で ドル
      // 場所は city-local と同じ（森の展望台のいちばん上の宝箱・空港の軍の箱）
      const step = (q) => p.evaluate((q) => { window.__hold = q; if (!window.__holdOn) { window.__holdOn = 1; window.__nrG.onUpdate(() => { const c = window.__hold; if (c) { const P = window.__nrG.player; P.p.set(...c); P.v.set(0, 0, 0); } }); } }, q);
      for (const w of [{ at: [-1583, 9.8, 1527], usd: 10, gold: 1 }, { at: [1804.5, -17.9, -326], usd: 5, gold: 0 }]) { const u0 = await have(p, 'usd'), g0 = await have(p, 'gold'); await step(w.at); await p.waitForFunction((n) => window.__nrMoney.wallet.have('usd') >= n, u0 + w.usd, { timeout: 30000 }); assert.equal(await have(p, 'usd'), u0 + w.usd); assert.equal(await have(p, 'gold'), g0 + w.gold); } R.crate = 'ok'; await step(null);
      // 10. ボスと大きな敵
      const u1 = await have(p, 'usd'); await ex(p, { cmd: 'spawn', kind: 'giant', n: 2 }); await p.waitForFunction(() => window.__nrX.agents().filter((a) => a.type === 'giant' && !a.dead && !a.gone).length >= 2, null, { timeout: 30000 }); await p.evaluate(() => { const g = window.__nrX.agents().filter((a) => a.type === 'giant' && !a.dead && !a.gone); g[0].dead = true; g[0].hp = 0; g[1].type = 'boss'; g[1].dead = true; g[1].hp = 0; }); await p.waitForFunction((u) => window.__nrMoney.wallet.have('usd') >= u + 22, u1, { timeout: 30000 }); R.kill = 'ok';
      // 11. 夜になると UV と警備が上がり、朝に戻る。拠点をつけると電力が上がる
      const f = (id) => p.evaluate((id) => { const m = window.__nrMoney.market; return [m.t, m.f[id]]; }, id); let ok = false;
      for (let i = 0; i < 4 && !ok; i++) { const a = await f('uv'); await p.evaluate((h) => { globalThis.NRT.hour = h; }, i % 2 ? 12 : 23); await sleep(2500); const z = await f('uv'); if (a[0] === z[0]) { assert.ok(Math.abs(Math.abs(z[1] - a[1]) - 0.012) < 1e-6 && (z[1] > a[1]) === !(i % 2), `夜 ${a} ${z}`); ok = true; } } assert.ok(ok, '夜の動き'); R.night = 'ok';
      const pw = await p.evaluate(() => { const m = window.__nrMoney.market, a = m.f.power; window.__nrMoney.pad(); return m.f.power - a; }); assert.ok(Math.abs(pw - 0.01) < 1e-9); assert.ok(page.includes('window.__nrMoney.pad()'), '拠点の差し込み');
      // 12. 頼みごとのお礼にユーロ
      const e0 = await have(p, 'eur'); await p.evaluate(() => { const Q = window.__nrSiteQ; Q.step('sq:yes', 'fishers'); for (const x of window.__nrFoodList.slice(0, 4)) window.__nrKitchen.get(x.name, 1, true); Q.step('sq:end', 'fishers'); }); assert.equal(await have(p, 'eur'), e0 + 5); R.quest = 'ok';
      // 13. 町の品物: その町の中でだけ、通貨のまま買える
      const out = await p.evaluate(() => { window.__nrMoney.wallet.give('usd', 100); window.__nrMoney.wallet.give('eur', 50); window.__nrG.player.p.set(0, 1, 6); return window.__nrMoney.buyGood('med'); }); assert.equal(out.ok, false);
      for (const [id, at] of [['med', 'market'], ['food', 'whitenight']]) { const r = await p.evaluate(([id, at]) => { const s = window.__nrX.sites().find((x) => x.id === at), G = window.__nrG; G.player.p.set((s.x0 + s.x1) / 2, 3, (s.z0 + s.z1) / 2); const b0 = G.gear.data().bandages || 0, f0 = Object.values(window.__nrKitchen.bag).reduce((a, n) => a + n, 0), r = window.__nrMoney.buyGood(id); return { ok: r.ok, msg: r.msg, b: (G.gear.data().bandages || 0) - b0, f: Object.values(window.__nrKitchen.bag).reduce((a, n) => a + n, 0) - f0 }; }, [id, at]); assert.equal(r.ok, true, r.msg); if (id === 'med') assert.equal(r.b, 10); else assert.equal(r.f, 8); } R.goods = 'ok'; await p.close();
    }
    assert.deepEqual(errs, []); console.log('OK', part, JSON.stringify(R));
  } catch (e) { console.log('FAIL', part, JSON.stringify(R), String(e.message).slice(0, 700), errs.slice(0, 3)); process.exitCode = 1; }
  await b.close(); web.close(); process.exit(process.exitCode || 0);
})();
