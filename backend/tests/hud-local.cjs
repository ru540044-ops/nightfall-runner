// 結合テスト: 縦に持ったスマホで、ボタンどうしが重ならない・画面からはみ出さない・44px 以上・上に別の物がかぶっていない。横画面の位置は前のまま。使い方: NODE_PATH=$(npm root -g) node backend/tests/hud-local.cjs [a|b]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'); const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.PAGE || path.join(__dirname, '../../external/nightfall-html/release/NIGHTFALL-RUNNER.html')), part = process.argv[2] || 'all', R = {}, bad = [];
const web = http.createServer((q, r) => { if (q.url.startsWith('/online-config')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); });
const sleep = (ms) => new Promise((f) => setTimeout(f, ms));
// 出るかもしれないボタンを全部出す（mode = 地下 / 自分の家）
const force = (mode) => { const on = (q) => { for (const e of document.querySelectorAll(q)) { e.hidden = false; e.style.setProperty('display', 'block', 'important'); } }; on('#chest,#nrSayBtn,#nrCmdBtn,#nrPhBtn,#nrPgBtn,#nrPerkBtn'); document.querySelector('#nrPerkBtn').textContent = '強化 ×3'; document.querySelector('#chest').innerHTML = '宝箱<b>×20</b>'; if (mode === 'home') on('.nrGrBtn,.nrLfBtn'); if (mode === 'deep') on('#nrLayerBtn'); };
const look = () => {
  const L = [], out = [], small = [], under = []; for (const e of document.querySelectorAll('button,#missions,#nrquest,#level,#radar,footer,.bio,#pad,aside')) {
    const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || e.closest('#nrdev,#menu,#options,#bag,#talk,#nrSay')) continue; const q = e.getBoundingClientRect(); if (q.width < 8 || q.height < 8) continue; let o = 1, z = e; while (z && z !== document.body) { o *= +getComputedStyle(z).opacity; z = z.parentElement; } if (o < 0.1) continue;
    const n = `${e.id || e.className || e.tagName}:${(e.textContent || '').trim().slice(0, 6)}`, r = [n, Math.round(q.x), Math.round(q.y), Math.round(q.right), Math.round(q.bottom)]; L.push(r); if (q.x < -1 || q.y < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) out.push(r.join(' '));
    if (e.tagName === 'BUTTON') { if (q.width < 43.5 || q.height < 43.5) small.push(r.join(' ')); const t = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); if (t && t !== e && !e.contains(t)) under.push(`${n} の上に ${t.id || t.className || t.tagName}`); }
  }
  const hit = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1 && Math.min(a[4], b[4]) - Math.max(a[2], b[2]) > 1) hit.push(`${a.join(' ')} × ${b.join(' ')}`); } return { n: L.length, hit, out, small, under };
};
(async () => {
  await new Promise((f) => web.listen(0, f)); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (w, h) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); p.on('pageerror', (e) => bad.push(String(e))); await p.goto(`http://127.0.0.1:${web.address().port}/?nrdebug`); await p.waitForFunction(() => window.__nrG, null, { timeout: 40000 }); await p.evaluate(() => document.querySelector('button').click()); await p.waitForFunction(() => window.__nrX && window.__nrX.agents() && window.__nrPg && window.__nrPres && document.getElementById('nrPerkBtn') && document.getElementById('nrCmdBtn') && document.querySelector('.nrGrBtn'), null, { timeout: 60000 }); await p.evaluate(() => { const k = document.querySelector('#intro .skip'); if (k) k.click(); globalThis.NRT.god = true; }); await sleep(900); return p; };
  try {
    if (part !== 'b') {
      const p = await open(393, 695); for (const [w, h] of [[393, 695], [375, 553], [375, 629], [360, 640], [430, 739]]) for (const mode of ['', 'home', 'deep']) {
        await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => { for (const e of document.querySelectorAll('.nrGrBtn,.nrLfBtn,#nrLayerBtn')) e.style.setProperty('display', 'none', 'important'); }); await p.evaluate(force, mode); await sleep(450);
        const v = await p.evaluate(look), k = `${w}×${h}${mode}`; R[k] = v.n; assert.ok(v.n >= 20, k + ' ボタンが少なすぎる'); for (const q of ['hit', 'out', 'small', 'under']) assert.deepEqual(v[q], [], `${k} ${{ hit: '重なり', out: 'はみ出し', small: '小さい', under: 'かぶり' }[q]}`);
      }
      // 武器の名前が長くて段が増えても、目標と宝箱は下へずれる
      await p.setViewportSize({ width: 393, height: 739 }); await p.evaluate(() => { for (const e of document.querySelectorAll('.nrGrBtn,.nrLfBtn,#nrLayerBtn')) e.style.setProperty('display', 'none', 'important'); const t = document.getElementById('tools'), x = t.querySelector('button').cloneNode(true); x.textContent = 'とても長い名前の武器その一'; x.hidden = false; const y = x.cloneNode(true); t.append(x, y); }); await sleep(600); const v = await p.evaluate(look); assert.deepEqual(v.hit, [], '段が増えた時の重なり'); R.tools = await p.evaluate(() => document.documentElement.style.getPropertyValue('--nr-tools'));
    }
    if (part !== 'a') {   // 横画面: 前の版と同じ場所（左下・右下・下の列）
      const p = await open(844, 390), q = await p.evaluate(() => Object.fromEntries(['pad', 'Space', 'nrPgBtn', 'nrdev-btn', 'missions', 'chest'].map((id) => { const e = document.getElementById(id); e.hidden = false; const r = e.getBoundingClientRect(); return [id, [Math.round(r.x), Math.round(r.y)]]; }))); R.land = q;
      for (const [k, [x, y]] of Object.entries({ pad: [20, 250], Space: [754, 233], nrPgBtn: [398, 342], missions: [20, 170], chest: [766, 168], 'nrdev-btn': [793, 164] })) assert.ok(Math.abs(q[k][0] - x) <= 3 && Math.abs(q[k][1] - y) <= 3, `${k} が前と違う場所 ${q[k]}`);
    }
    assert.deepEqual([...new Set(bad)], []); console.log('OK', JSON.stringify(R));
  } catch (e) { console.log('NG', e.message.slice(0, 1500), JSON.stringify(R), [...new Set(bad)].join('\n').slice(0, 500)); process.exitCode = 1; } finally { await b.close(); web.close(); }
})();
