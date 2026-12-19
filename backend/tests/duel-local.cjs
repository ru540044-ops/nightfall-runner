// 統合テスト: 階級つきプレイヤーとの対戦。オフでは当たらない → オンで当たる → 倒すと おめでとう・称号 → Creator を倒すと武器が手に入る。本番には一切つながない
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/duel-local.cjs
const { spawn, execFileSync } = require('node:child_process');
const { rmSync, writeFileSync } = require('node:fs');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
process.env.NO_PROXY = '127.0.0.1,localhost'; process.env.no_proxy = '127.0.0.1,localhost';
const API = 'http://127.0.0.1:8797', ADM = 'http://127.0.0.1:8798', GAME = 'http://127.0.0.1:4394';
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }; const PASS = 'test-pass-123';
rmSync('.state', { recursive: true, force: true });
writeFileSync('admin/.dev.vars', `ADMIN_PASSWORD=${PASS}\nSESSION_SECRET=local-session-secret-for-tests-only-0123456789\n`);
execFileSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'nightfall', '--local', '--persist-to', '.state', '-c', 'api/wrangler.jsonc'], { env, stdio: 'ignore' });
const procs = [['api', 8797, 9341], ['admin', 8798, 9342]].map(([n, port, insp]) => spawn('npx', ['wrangler', 'dev', '-c', `${n}/wrangler.jsonc`, '--local', '--persist-to', '.state', '--port', String(port), '--inspector-port', String(insp), '--ip', '127.0.0.1', ...(n === 'api' ? ['--var', 'ALLOWED_ORIGINS:http://127.0.0.1:4394'] : [])], { env, stdio: 'ignore', detached: true }));   // 本番は許可元を 1 つに絞っているので、ローカル試験だけ上書き
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { if (q.url.split('?')[0] === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }   // 本番の接続先を入れても、試験は常に「設定空」から始める（接続は ?nrapi で明示）
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' }); r.end(d); } }); }).listen(4394, '127.0.0.1');
const stop = () => { procs.forEach((p) => { try { process.kill(-p.pid, 'SIGKILL'); } catch { /* 終了済み */ } }); web.close(); };
process.on('exit', stop);
const until = async (u) => { for (let i = 0; i < 360; i++) { try { await fetch(u); return; } catch { await new Promise((r) => setTimeout(r, 500)); } } throw new Error('起動待ち ' + u); };
let cookie = '';
const adm = async (method, p, body) => { const r = await fetch(ADM + '/admin/api' + p, { method, headers: { 'content-type': 'application/json', 'x-requested-with': 'nr-admin', ...(cookie ? { cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' }); const sc = r.headers.get('set-cookie'); if (sc && sc.startsWith('nr_admin=') && !sc.startsWith('nr_admin=;')) cookie = sc.split(';')[0]; return { status: r.status, body: await r.json().catch(() => null) }; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const log = (m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0)}s] ${m}`);

(async () => {
  const errs = []; let b;
  try {
    await Promise.all([until(API + '/api/health'), until(ADM + '/admin/api/session')]); log('Workers 起動');
    assert.equal((await adm('POST', '/login', { password: PASS })).status, 200);
    b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
    const open = async (name) => {
      const c = await b.newContext({ ...devices['iPhone 13 landscape'] }); const p = await c.newPage();
      p.on('pageerror', (e) => errs.push(name + ': ' + String(e).slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(name + ': ' + m.text().slice(0, 200)); });
      await p.goto(`${GAME}/NIGHTFALL-RUNNER.html?nrdebug&nrapi=${encodeURIComponent(API)}`, { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => window.__nrOnline && window.__nrOnline.enabled && window.__nrG && window.__nrG.gear, null, { timeout: 150000 });
      await p.waitForFunction(() => !!localStorage.getItem('nr-online'), null, { timeout: 30000 });
      await p.evaluate(() => document.querySelector('button').click()); await p.waitForFunction(() => window.__nrX && window.__nrX.agents() && window.__nrPres, null, { timeout: 120000 });
      await p.evaluate(() => { for (const x of document.querySelectorAll('button')) if (/スキップ/.test(x.textContent)) x.click(); });
      const id = await p.evaluate(() => JSON.parse(localStorage.getItem('nr-online')).id); return { p, id, name };
    };
    const A = await open('A'), B = await open('B'); log('2 人とも起動');
    const put = (who, x, z) => who.p.evaluate(([x, z]) => { const P = window.__nrX.player(); P.p.set(x, 0.2, z); P.v.set(0, 0, 0); }, [x, z]);
    await put(A, 0, 6); await put(B, 0, 3.5);   // B は A の正面 2.5m
    await A.p.evaluate(() => { window.__nrG.player.yaw = 0; window.__nrX.weaponNow = () => ({ type: 'adminblade', kind: 'melee' }); window.__nrG.hp = 99999; });
    for (const who of [A, B]) await who.p.evaluate(() => { window.__nrX.player(); window.__tmsg = []; const G = window.__nrG, t = G.toast; G.toast = (m) => { window.__tmsg.push(String(m)); return t.call(G, m); }; });
    for (const who of [A, B]) await who.p.waitForFunction(() => window.__nrPres.count >= 1, null, { timeout: 60000 }); log('お互いが見える');
    const direct = (who, target) => who.p.evaluate(async (t) => window.__nrOnline.online.call('POST', '/api/duel/hit', { target: t, weapon: 'adminblade' }), target);
    const hitCount = () => A.p.evaluate(() => window.__tmsg.length);
    // 1) 階級がないと当たらない（対戦もオフ）
    const bShort = B.id.slice(0, 8);
    let r = await direct(A, bShort); assert.equal(r.hit, false, '階級なしは当たらない'); log('階級なし: 当たらない');
    // 2) 階級だけ付けても、対戦がオフなら当たらない
    assert.equal((await adm('PUT', `/players/${B.id}/tier`, { tier: 'petit' })).status, 200); await sleep(500);
    r = await direct(A, bShort); assert.equal(r.hit, false, '対戦オフは当たらない'); log('対戦オフ: 当たらない');
    // 3) 管理サイトで対戦をオン → A の画面で「⚔」つきの札が出る
    assert.equal((await adm('PUT', `/players/${B.id}/duel`, { on: true })).status, 200);
    await A.p.waitForFunction(() => [...window.__nrPres.others.values()].some((e) => /プチ管理者/.test(e.l.userData.text) && /⚔/.test(e.l.userData.text)), null, { timeout: 90000 }); log('⚔ の札が出た');
    // 4) 画面の攻撃経路（fire）で当てる → 当たりの表示。体力 80 / 38 = 3 回で倒れる
    await sleep(500); await A.p.evaluate(() => window.__nrDuel.fire());
    await A.p.waitForFunction(() => window.__tmsg.some((m) => /プチ|ヒット|当て|HP|%/.test(m)), null, { timeout: 20000 }).catch(() => {});
    const t1 = await A.p.evaluate(() => window.__tmsg.slice()); assert.ok(t1.length >= 1, '当たりの表示が出ない: ' + JSON.stringify(t1)); log('当たりの表示: ' + t1[t1.length - 1]);
    let done = false;
    for (let i = 0; i < 6 && !done; i++) { await sleep(450); await A.p.evaluate(() => window.__nrDuel.fire()); done = await A.p.evaluate(() => /おめでとう/.test(document.body.innerText)); }
    await A.p.waitForFunction(() => /おめでとう/.test(document.body.innerText), null, { timeout: 20000 }); log('おめでとう が出た');
    assert.ok((await A.p.evaluate(() => localStorage.getItem('nr-duel-titles'))).includes('petit'), '称号が保存されない');
    assert.ok((await A.p.evaluate(() => window.__nrDuel.titlesHtml())).includes('プチ管理者を倒した者'), '称号の表示がない'); log('称号 プチ管理者を倒した者');
    await B.p.waitForFunction(() => window.__tmsg.some((m) => /倒された/.test(m)), null, { timeout: 60000 }); log('B に「倒された」の知らせ');
    // 5) 倒した直後は無敵 → 当たらない
    r = await direct(A, bShort); assert.equal(r.hit, false, '直後は無敵'); log('倒した直後: 無敵');
    // 6) Creator に昇格 → 14 秒待って（無敵・同じ相手の連続は数えない 60 秒）→ 倒すと武器
    assert.equal((await adm('PUT', `/players/${B.id}/tier`, { tier: 'creator' })).status, 200);
    await A.p.waitForFunction(() => [...window.__nrPres.others.values()].some((e) => /Creator/.test(e.l.userData.text)), null, { timeout: 90000 }); log('Creator の札が出た');
    log('60 秒待つ（同じ相手の連続は数えない仕組み）'); await sleep(62000);
    await A.p.evaluate(() => { window.__tmsg.length = 0; });
    let got = false;
    for (let i = 0; i < 45 && !got; i++) { await A.p.evaluate(() => window.__nrDuel.fire()); await sleep(450); got = await A.p.evaluate(() => window.__tmsg.some((m) => /手に入れた|いっぱい/.test(m))); }
    const tmsg = await A.p.evaluate(() => window.__tmsg.slice());
    assert.ok(got, 'Creator の報酬が出ない: ' + JSON.stringify(tmsg.slice(-4))); log('報酬: ' + tmsg.filter((m) => /手に入れた|いっぱい/.test(m))[0]);
    assert.ok((await A.p.evaluate(() => localStorage.getItem('nr-duel-titles'))).includes('creator'), 'Creator の称号が保存されない');
    assert.deepEqual(errs, [], 'ページのエラー'); console.log('\n全項目 合格');
  } catch (e) { console.log('失敗:', e.message.slice(0, 700), errs); process.exitCode = 1; }
  try { await b.close(); } catch { /* 終了済み */ } stop(); process.exit(process.exitCode || 0);
})();
