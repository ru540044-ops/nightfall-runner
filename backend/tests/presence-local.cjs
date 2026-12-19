// 統合テスト: ブラウザ 2 つで同じ街に入り、お互いが見える・肩書きの札・定型文のあいさつ・遠いと見えない。本番には一切つながない
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/presence-local.cjs
const { spawn, execFileSync } = require('node:child_process');
const { rmSync, writeFileSync } = require('node:fs');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
process.env.NO_PROXY = '127.0.0.1,localhost'; process.env.no_proxy = '127.0.0.1,localhost';
const API = 'http://127.0.0.1:8787', ADM = 'http://127.0.0.1:8788', GAME = 'http://127.0.0.1:4199';
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }; const PASS = 'test-pass-123';
rmSync('.state', { recursive: true, force: true });
writeFileSync('admin/.dev.vars', `ADMIN_PASSWORD=${PASS}\nSESSION_SECRET=local-session-secret-for-tests-only-0123456789\n`);
execFileSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'nightfall', '--local', '--persist-to', '.state', '-c', 'api/wrangler.jsonc'], { env, stdio: 'ignore' });
const procs = [['api', 8787, 9331], ['admin', 8788, 9332]].map(([n, port, insp]) => spawn('npx', ['wrangler', 'dev', '-c', `${n}/wrangler.jsonc`, '--local', '--persist-to', '.state', '--port', String(port), '--inspector-port', String(insp), '--ip', '127.0.0.1', ...(n === 'api' ? ['--var', 'ALLOWED_ORIGINS:http://127.0.0.1:4199'] : [])], { env, stdio: 'ignore', detached: true }));   // 本番は許可元を 1 つに絞っているので、ローカル試験だけ上書き
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { if (q.url.split('?')[0] === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }   // 本番の接続先を入れても、試験は常に「設定空」から始める（接続は ?nrapi で明示）
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' }); r.end(d); } }); }).listen(4199, '127.0.0.1');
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
    await put(A, 0, 6); await put(B, 12, 8);
    // 1) お互いが見える（2 秒ごとの送受信 → 数回待つ）
    for (const who of [A, B]) await who.p.waitForFunction(() => window.__nrPres.count >= 1, null, { timeout: 60000 }); log('お互いが見える');
    const labelOf = (who) => who.p.evaluate(() => [...window.__nrPres.others.values()].map((e) => e.l.userData.text));
    assert.ok((await labelOf(B)).length >= 1);
    // 2) 肩書き: 管理サイトで A に「プチ管理者」→ B の画面の札に出る
    assert.equal((await adm('PUT', `/players/${A.id}/tier`, { tier: 'petit' })).status, 200);
    await B.p.waitForFunction(() => [...window.__nrPres.others.values()].some((e) => /プチ管理者/.test(e.l.userData.text)), null, { timeout: 90000 }); log('肩書きの札が出た');
    // 2b) 階級の能力: プチ管理者は 移動 +8%・スタミナ消費 -10%。階級を上げると増え、外すと 0 に戻る
    await A.p.waitForFunction(() => window.__nrPower && Math.abs(window.__nrPower.speed - 1.08) < 1e-6, null, { timeout: 90000 }); log('能力が付いた（移動 ×1.08）');
    assert.equal(await A.p.evaluate(() => window.__nrPower.hpAdd), 0);
    assert.equal((await adm('PUT', `/players/${A.id}/tier`, { tier: 'creator' })).status, 200);
    await A.p.waitForFunction(() => window.__nrPower.hpAdd === 250, null, { timeout: 90000 }); log('Creator: 最大体力 +250');
    assert.equal(await A.p.evaluate(() => window.__nrG.maxHp - (100 + (window.__nrG.level.lv - 1) * 15)), 250, '最大体力に反映される');
    // 2c) ゲーム内コマンドセンター（Creator）: CMD ボタン・全機能・自分のゲームにだけ効く・履歴。B からは A の豪華な服装が見える
    await A.p.waitForFunction(() => window.__nrCmd && window.__nrCmd.tier === 'creator' && !document.getElementById('nrCmdBtn').hidden, null, { timeout: 90000 });
    const cb = await A.p.evaluate(() => { const e = document.getElementById('nrCmdBtn'), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { w: r.width, h: r.height, top: t === e }; });
    assert.ok(cb.w >= 44 && cb.h >= 44 && cb.top, 'CMD ボタン: ' + JSON.stringify(cb));
    const clickCmd = (who, text) => who.p.evaluate((text) => { const b = [...document.querySelectorAll('#nrCmd button')].find((x) => x.textContent.trim() === text); if (!b) throw new Error('ボタンがない: ' + text); b.click(); }, text);
    await A.p.evaluate(() => document.getElementById('nrCmdBtn').click()); assert.equal(await A.p.evaluate(() => window.__nrCmd.open), true);
    const labels = await A.p.evaluate(() => [...document.querySelectorAll('#nrCmd button')].map((x) => x.textContent.trim()));
    for (const t of ['夜', '全回復（HP・スタミナ）', '無敵 ON', 'ネジ +1000', '開発ツールを開く', '閉じる']) assert.ok(labels.includes(t), `Creator の機能: ${t}`);
    await clickCmd(A, '夜'); assert.equal(await A.p.evaluate(() => window.NRT.hour), 23); await clickCmd(A, 'ネジ +1000');
    await A.p.evaluate(() => { window.__nrG.hp = 5; }); await clickCmd(A, '全回復（HP・スタミナ）'); assert.equal(Math.round(await A.p.evaluate(() => window.__nrG.hp)), await A.p.evaluate(() => window.__nrG.maxHp));
    await clickCmd(A, 'スタート地点へ'); assert.equal(Math.round(await A.p.evaluate(() => window.__nrG.player.p.x)), 0);
    const hist = await A.p.evaluate(() => window.__nrCmd.history); assert.ok(hist.length >= 4 && /夜/.test(hist[hist.length - 1]), hist.join(' | ')); log('コマンドセンターが動いた');
    assert.equal(await B.p.evaluate(() => window.NRT.hour), -1, 'B の時刻は変わらない（自分のゲームだけに効く）');
    await clickCmd(A, '閉じる'); assert.equal(await A.p.evaluate(() => window.__nrCmd.open), false); await A.p.evaluate(() => { window.NRT.hour = -1; });
    await B.p.waitForFunction(() => [...window.__nrPres.others.values()].some((e) => e.fit && e.fit.tier === 'creator' && e.fit.items.length >= 9), null, { timeout: 90000 }); log('Creator の服装が見える');
    assert.equal((await adm('PUT', `/players/${A.id}/tier`, { tier: 'petit' })).status, 200);
    await A.p.waitForFunction(() => window.__nrPower.hpAdd === 0, null, { timeout: 90000 }); log('階級を戻すと能力も戻る');
    await A.p.waitForFunction(() => window.__nrCmd.tier === 'petit', null, { timeout: 60000 });
    const petitLabels = await A.p.evaluate(() => { document.getElementById('nrCmdBtn').click(); const l = [...document.querySelectorAll('#nrCmd button')].map((x) => x.textContent.trim()); document.querySelector('#nrCmd .close').click(); return l; });
    assert.ok(petitLabels.includes('朝') && !petitLabels.includes('ネジ +1000') && !petitLabels.includes('開発ツールを開く') && !petitLabels.includes('無敵 ON'), 'プチは少ない機能: ' + petitLabels.join(','));
    await B.p.waitForFunction(() => [...window.__nrPres.others.values()].some((e) => e.fit && e.fit.tier === 'petit' && e.fit.items.length === 1), null, { timeout: 90000 }); log('プチの服装は足元の輪だけ');
    // 3) 定型文: A があいさつ → B に出る
    await A.p.evaluate(() => window.__nrPres.say(2));
    await B.p.waitForFunction(() => [...window.__nrPres.others.values()].some((e) => /ありがとう/.test(e.l.userData.text)), null, { timeout: 90000 }); log('定型文が届いた');
    // 4) 遠くへ行くと見えなくなる
    await put(B, 1500, 1500); await B.p.waitForFunction(() => window.__nrPres.count === 0, null, { timeout: 60000 }); log('遠いと見えない');
    // 5) 画面: 💬 ボタンが出ていて、44px 以上、他のボタンに隠れていない
    const btn = await A.p.evaluate(() => { const e = document.getElementById('nrSayBtn'), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { w: r.width, h: r.height, ok: t === e, hidden: e.hidden }; });
    assert.ok(!btn.hidden && btn.w >= 44 && btn.h >= 44 && btn.ok, JSON.stringify(btn));
    assert.equal((await adm('PUT', `/players/${A.id}/tier`, { tier: null })).status, 200);
    await A.p.waitForFunction(() => document.getElementById('nrCmdBtn').hidden && window.__nrCmd.tier === null, null, { timeout: 90000 }); log('階級を外すと CMD ボタンも消える');
    assert.deepEqual(errs, [], 'ページのエラー'); console.log('\n全項目 合格');
  } catch (e) { console.log('失敗:', e.message.slice(0, 600), errs); process.exitCode = 1; }
  try { await b.close(); } catch { /* 終了済み */ } stop(); process.exit(process.exitCode || 0);
})();
