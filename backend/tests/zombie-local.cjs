// 結合テスト: 敵 14 種と武器の新しい見た目（スマホ横向き 844×390）。使い方: NODE_PATH=$(npm root -g) node backend/tests/zombie-local.cjs [look|die|weapon|old] [写真を置くフォルダ]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'); const { chromium } = require('playwright');
const html = fs.readFileSync(path.join(__dirname, '../../external/nightfall-html/release/NIGHTFALL-RUNNER.html')), part = process.argv[2] || 'all', shots = process.argv[3], R = {}, bad = [], sleep = (ms) => new Promise((f) => setTimeout(f, ms));
const web = http.createServer((q, r) => { if (q.url.startsWith('/online-config')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); });
const TYPES = 'walker runner bloater ripper crawler screamer exploder armored spitter leaper shadow giant hunter king'.split(' ');
(async () => {
  await new Promise((f) => web.listen(0, f)); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (query = '') => {
    const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); p.on('pageerror', (e) => bad.push(String(e))); p.on('console', (m) => { if (/THREE\.|INVALID|GL_/.test(m.text()) && !/Performance/.test(m.text())) bad.push(m.text().slice(0, 300)); });
    await p.goto(`http://127.0.0.1:${web.address().port}/?nrdebug${query}`); await p.waitForFunction(() => window.__nrG, null, { timeout: 40000 }); await p.evaluate(() => document.querySelector('button').click()); await p.waitForFunction(() => window.__nrX && window.__nrX.agents() && window.__nrX.agents().length > 20 && window.__nrDis, null, { timeout: 40000 });
    await p.evaluate(() => {   // 敵を決めた場所に並べて止める。__line = 種類の列
      const k = document.querySelector('#intro .skip'); if (k) k.click(); globalThis.NRT.hour = 12; globalThis.NRT.god = true; globalThis.NRT.tierAuto = false; const G = window.__nrG, A = window.__nrX.agents(), P = G.player, o = { x: P.p.x, y: P.p.y, z: P.p.z }; window.__f = 0; window.__line = []; window.__go = false;
      G.onUpdate(() => { window.__f++; P.p.set(o.x, o.y, o.z); P.v.set(0, 0, 0); P.yaw = 0; P.pitch = -0.1; A.forEach((a, i) => { if (i < window.__line.length) { if (a.gone || a.dead) return; a.type = window.__line[i]; a.stun = 60; a.p.set(o.x + (i - (window.__line.length - 1) / 2) * 1.5, o.y, o.z - 3.4); a.hp = a.full = 400; } else a.p.set(o.x + 900, o.y, o.z + 900 + i); }); });
    }); return p;
  };
  const frames = (p, n) => p.evaluate((q) => { window.__u = window.__f + q; }, n).then(() => p.waitForFunction(() => window.__f >= window.__u, null, { timeout: 40000 })), shot = (p, n) => (shots ? p.screenshot({ path: path.join(shots, n + '.png') }) : null);
  const line = async (p, t) => { await p.evaluate((q) => { window.__line = q; window.__nrX.agents().slice(0, 8).forEach((a) => { a.dead = a.gone = false; a.lost = null; a.bound = false; }); }, t); await p.waitForFunction((q) => q.every((k) => window.__nrZV && window.__nrZV.sets[k] && window.__nrZV.sets[k].on), t, { timeout: 30000 }); await frames(p, 3); };
  try {
    if (part === 'all' || part === 'look') {
      const p = await open(); R.seen = []; for (let i = 0; i < 14; i += 5) { const t = TYPES.slice(i, i + 5); await line(p, t); const s = await p.evaluate(() => window.__nrZV.stat); assert.ok(s.near + s.far >= t.length, JSON.stringify([t, s])); R.seen.push([s.near, s.far, s.draws, s.tris]); await shot(p, 'look' + i / 5); }
      assert.equal(await p.evaluate(() => Object.keys(window.__nrZV.sets).length), 14); await p.context().close();
    }
    if (part === 'all' || part === 'die') {
      const p = await open(), mask = (k) => p.evaluate((q) => { const s = window.__nrZV.sets[q]; let m = 0; for (const o of s.meshes) for (let i = 0; i < o.im.count; i++) m = Math.max(m, o.g.attributes.iB.array[i * 4 + 1]); return m; }, k);
      await line(p, ['walker', 'ripper', 'hunter']); assert.equal(await mask('walker'), 0, '最初は全部ある');
      await p.evaluate(() => { const a = window.__nrX.agents()[0]; a.lost = { 1: true, 2: true }; window.__nrLop(a, 1, a.p.clone().sub(window.__nrG.player.p)); }); await frames(p, 2); assert.ok(await mask('walker') > 0, '取れた頭と腕は描かない'); assert.equal(await p.evaluate(() => window.__nrZV.corpses), 1, '頭が飛ぶ'); await shot(p, 'lop');
      const kill = async (i, dmg) => { const c = await p.evaluate(() => window.__nrZV.corpses); await p.evaluate(([i, dmg]) => { const a = window.__nrX.agents()[i]; a.hp = 1; window.__nrX.hurt(a, dmg); }, [i, dmg]); await p.waitForFunction((q) => window.__nrZV.corpses > q, c, { timeout: 20000 }); };
      await kill(1, 5); await kill(2, 900); await frames(p, 5); await shot(p, 'die1'); await frames(p, 14); await shot(p, 'die2'); R.corpses = await p.evaluate(() => window.__nrZV.corpses);
      await line(p, ['walker', 'giant', 'king']); await p.evaluate(() => { for (const a of window.__nrX.agents().slice(0, 2)) a.bound = true; }); await frames(p, 6); await shot(p, 'rope'); R.finite = await p.evaluate(() => Object.values(window.__nrZV.sets).every((s) => s.meshes.every((o) => o.im.instanceMatrix.array.slice(0, o.im.count * 16).every(Number.isFinite)))); assert.ok(R.finite); await p.context().close();
    }
    if (part === 'all' || part === 'weapon') {
      const p = await open(); const hold = async (list) => { await p.evaluate((q) => { const g = window.__nrG.gear, d = g.data(); d.weapons = q; d.index = 0; g.load(d); }, list); await frames(p, 2); };
      for (const w of [{ type: 'katana', grade: 'rich', mat: 'saw', dur: 50 }, { type: 'rifle', grade: 'std', mat: null, dur: 50 }, { type: 'bow', grade: 'poor', mat: null, dur: 50 }, { type: 'watch', grade: 'std', mat: null, dur: 50 }]) { await hold([w]); await p.waitForFunction(() => window.__nrWeap.stat.waiting === 0, null, { timeout: 10000 }); await shot(p, 'hold-' + w.type); }
      R.weap = await p.evaluate(() => window.__nrWeap.stat); assert.ok(R.weap.made >= 4 && R.weap.scans >= 1); await p.context().close();
    }
    if (part === 'all' || part === 'old') {   // 元の見た目に戻す旗
      const p = await open('&oldzombies&oldweapons'); await p.evaluate(() => { window.__line = ['walker', 'bloater']; }); await frames(p, 6); R.old = await p.evaluate(() => [!!window.__nrZV, !!window.__nrWeap]); assert.deepEqual(R.old, [false, false]); await p.evaluate(() => { const a = window.__nrX.agents()[0]; a.hp = 1; window.__nrX.hurt(a, 50); }); await frames(p, 4); assert.ok(await p.evaluate(() => window.__nrG.crowd.corpses) > 0, '元の倒れ方'); await p.context().close();
    }
    assert.deepEqual([...new Set(bad)], []); console.log('OK', part, JSON.stringify(R));
  } catch (e) { console.log('NG', part, e.message.slice(0, 900), JSON.stringify(R), [...new Set(bad)].join('\n').slice(0, 600)); process.exitCode = 1; } finally { await b.close(); web.close(); }
})();
