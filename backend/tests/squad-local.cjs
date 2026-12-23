// 結合テスト: 部隊の兵隊が人間の体で出る・戦う・倒れる・数と動きは元のまま・重さの上限・?nopeople で元の箱に戻る。使い方: NODE_PATH=$(npm root -g) node backend/tests/squad-local.cjs [look|old]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'); const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.PAGE || path.join(__dirname, '../../external/nightfall-html/release/NIGHTFALL-RUNNER.html')), part = process.argv[2] || 'all', R = {}, bad = [];
const web = http.createServer((q, r) => { if (q.url.startsWith('/online-config')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); });
const sleep = (ms) => new Promise((f) => setTimeout(f, ms));
(async () => {
  await new Promise((f) => web.listen(0, f)); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (q) => {
    const p = await (await b.newContext({ viewport: { width: 640, height: 300 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); p.on('pageerror', (e) => bad.push(String(e))); p.on('console', (m) => { if (/THREE\.|WebGL.*error|shader/i.test(m.text())) bad.push(m.text().slice(0, 300)); });
    await p.goto(`http://127.0.0.1:${web.address().port}/?nrdebug${q}`); await p.waitForFunction(() => window.__nrG, null, { timeout: 40000 }); await p.evaluate(() => document.querySelector('button').click()); await p.waitForFunction(() => window.__nrX && window.__nrX.agents() && window.__nrX.agents().length && window.__nrX.squads(), null, { timeout: 60000 });
    await p.evaluate(() => { const k = document.querySelector('#intro .skip'), G = window.__nrG, s = window.__nrX.towns()[0].site; if (k) k.click(); globalThis.NRT.god = true; globalThis.NRT.hour = 12; globalThis.__at = [s.x, s.z + 16, 0]; G.onUpdate(() => { const q = globalThis.__at; G.player.p.x = q[0]; G.player.p.z = q[1]; G.player.v.set(0, 0, 0); G.player.yaw = q[2]; G.player.pitch = -0.05; globalThis.__n = (globalThis.__n || 0) + 1; }); });
    await sleep(700); R.kinds = await p.evaluate(() => { const s = window.__nrX.squads(); s.load(200); for (let i = 0; i < 950; i++) s.tick(0.1); const o = {}; for (const f of s.list) if (!f.home) o[f.kind] = (o[f.kind] || 0) + 1; return o; }); return p;
  };
  const frames = (p, n) => p.evaluate((n) => { globalThis.__n0 = globalThis.__n + n; }, n).then(() => p.waitForFunction(() => globalThis.__n >= globalThis.__n0, null, { timeout: 40000 }));
  // 敵を兵の前に置いて、兵が倒せるか（攻撃はゲームのまま）
  const fight = (p) => p.evaluate(() => { const X = window.__nrX, s = X.squads(), a = X.agents().find((q) => !q.dead && q.hp > 0), f = s.list.find((q) => q.kind === 'sword' && !q.home && !q.dead); if (!a || !f) return null; const hp0 = a.hp; let swings = 0; for (let i = 0; i < 160 && !a.dead && a.hp > 0; i++) { a.p.set(f.p.x + 1.1, f.p.y, f.p.z + 0.4); s.tick(0.05); if (s.list.some((q) => q.swing > 0)) swings++; } return { hp0, hp: a.hp, swings }; });
  try {
    if (part !== 'old') {
      const p = await open(''); assert.deepEqual(R.kinds, { spear: 5, bow: 4, sword: 4, gun: 4 }, '隊の人数は元のまま'); await frames(p, 16);
      const st = await p.evaluate(() => { const Q = window.__nrSquad, L = window.__nrX.squads().list; const box = []; window.__nrX.scene().traverse((o) => { if (o.isInstancedMesh && o.instanceMatrix.count > 2000) box.push(o.count); }); return { ...Q.stat, all: L.length, box }; }); R.view = st;
      assert.ok(st.near >= 1 && st.near <= 5, `近い兵 ${st.near}`); assert.ok(st.far >= 1); assert.ok(st.draws <= 16, `描く回数 ${st.draws}`); assert.ok(st.tris <= 60000, `三角形 ${st.tris}`); assert.ok(!st.box.some((n) => n > 60), '元の箱の兵隊は描かない ' + st.box);
      R.fight = await fight(p); assert.ok(R.fight && R.fight.swings > 0 && R.fight.hp < R.fight.hp0, '兵が敵を攻撃する ' + JSON.stringify(R.fight)); await frames(p, 4);
      R.fin = await p.evaluate(() => { let n = 0; const ok = []; window.__nrX.scene().traverse((o) => { if (!o.isInstancedMesh || !o.geometry.attributes.iQ || !o.count) return; n++; for (const a of [o.instanceMatrix, ...['iA', 'iP', 'iQ', 'iG', 'iC'].map((k) => o.geometry.attributes[k]).filter(Boolean)]) ok.push(a.array.slice(0, o.count * a.itemSize).every(Number.isFinite)); }); return { n, ok: ok.every(Boolean) }; }); assert.ok(R.fin.n >= 3 && R.fin.ok, '壊れた数字が混ざらない');
      // 倒れる → 消える。部隊を帰す / 見えなくする と、体も消える
      await p.evaluate(() => { const f = window.__nrX.squads().list.find((q) => !q.dead); f.dead = 0.01; }); await frames(p, 3); assert.equal(await p.evaluate(() => window.__nrX.squads().list.filter((q) => q.dead).length >= 1), true);
      R.hide = await p.evaluate(() => { const s = window.__nrX.squads(); s.show(false); let n = 0; window.__nrX.scene().traverse((o) => { if (o.isInstancedMesh && o.geometry.attributes.iQ && o.visible) n++; }); s.show(true); return n; }); assert.equal(R.hide, 0, '隠すと全部消える');
      R.hud = await p.evaluate(() => window.__nrPeople.ready); assert.ok(R.hud, '住人も今まで通り');
    }
    if (part !== 'look') {
      const p = await open('&nopeople'); await frames(p, 4); const o = await p.evaluate(() => { let n = 0; window.__nrX.scene().traverse((q) => { if (q.isInstancedMesh && q.instanceMatrix.count > 500 && q.castShadow && q.count > 100) n = Math.max(n, q.count); }); return { squad: !!window.__nrSquad, box: n }; }); R.old = o; assert.equal(o.squad, false); assert.ok(o.box > 100, '?nopeople は元の箱の兵隊'); const f = await fight(p); assert.ok(f && f.hp < f.hp0); R.oldFight = f;
    }
    assert.deepEqual([...new Set(bad)], []); console.log('OK', JSON.stringify(R));
  } catch (e) { console.log('NG', e.message.slice(0, 900), JSON.stringify(R), [...new Set(bad)].join('\n').slice(0, 700)); process.exitCode = 1; } finally { await b.close(); web.close(); }
})();
