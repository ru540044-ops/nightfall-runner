// 結合テスト: ゲーム内コマンドセンターの「/」入力。階級ごとの可否・入力欄の使いやすさ・ほかの人に効くコマンドの送り方（オンラインは見せかけ）・ゲームのキー操作が動かないこと。
// 階級なしはボタンなし・入力欄は 44px 以上で 16px 以上・入力中のキーはゲームへ漏れない・階級が足りない入力はサーバーへ送らない・/tp /lv などが実際に効く。
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/cmdslash-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict'); const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(4383, '127.0.0.1');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const errs = []; const R = {};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }); const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }); const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  const until = (fn, arg, ms = 90000) => p.waitForFunction(fn, arg, { timeout: ms });
  const slash = async (line) => { await p.evaluate(() => { const i = document.querySelector('#nrCmd input'); i.focus(); document.querySelector('#nrCmd pre.out').textContent = '…'; }); await p.fill('#nrCmd input', line); await p.press('#nrCmd input', 'Enter');
    await until(() => { const o = document.querySelector('#nrCmd pre.out'); return o && o.textContent !== '…'; }, undefined, 15000); return p.evaluate(() => { const o = document.querySelector('#nrCmd pre.out'); return { text: o.textContent, err: o.classList.contains('err') }; }); };
  const setTier = async (t) => { await p.evaluate(() => { const c = document.querySelector('#nrCmd .close'); if (c) c.click(); }); await p.evaluate((t) => { window.__T = t; }, t); await until((t) => window.__nrCmd.tier === t, t, 30000); await p.evaluate(() => document.getElementById('nrCmdBtn').click()); };   // 開いている間はゲームが止まり階級を読み直さないので、閉じてから切り替える
  try {
    await p.goto('http://127.0.0.1:4383/NIGHTFALL-RUNNER.html?nrdebug'); await until(() => window.__nrG);
    await p.evaluate(() => document.querySelector('button').click()); await until(() => window.__nrCmd && window.__nrAdmin && window.__nrPower);
    await p.evaluate(() => {
      window.__T = null; Object.defineProperty(window.__nrPower, 'tier', { get: () => window.__T });
      window.__calls = []; window.__reply = { ok: true, status: 200, message: '○○ を BAN した' };
      const call = async (m, path, body) => { window.__calls.push({ m, path, body }); if (path === '/api/me') return { ok: true, id: 'aaaaaaaa-1111-2222-3333-444444444444' }; return window.__reply; };
      window.__nrOnline = { enabled: false, online: new Proxy({ call }, { get: (t, k) => (k in t ? t[k] : (k === 'hasCreds' ? () => false : () => Promise.resolve({ ok: false }))) }) };   // ほかの機能は触れない（enabled=false）。コマンド用の call だけ見せかけ
      window.__keys = 0; window.addEventListener('keydown', () => { window.__keys++; });
    });
    await p.evaluate(() => { const k = document.querySelector('#intro .skip'); if (k) k.click(); }); await sleep(300); R.intro = await p.evaluate(() => !document.getElementById('intro'));   // 導入場面はキー入力をゲームが先に取る。飛ばしてから確かめる
    // 階級なし: ボタンが出ない
    await sleep(600); R.noTier = await p.evaluate(() => document.getElementById('nrCmdBtn').hidden); assert.equal(R.noTier, true, '階級なしは CMD ボタンが出ない');
    // プチ管理者: 入力欄・44px・16px 以上（iOS の拡大を防ぐ）
    await setTier('petit');
    const box = await p.evaluate(() => { const i = document.querySelector('#nrCmd input'), g = document.querySelector('#nrCmd form button'); const r = i.getBoundingClientRect(), gr = g.getBoundingClientRect(); return { h: r.height, w: r.width, fs: parseFloat(getComputedStyle(i).fontSize), gh: gr.height, gw: gr.width, ac: i.autocapitalize, sp: i.spellcheck }; });
    R.box = JSON.stringify(box); assert.ok(box.h >= 44 && box.gh >= 44 && box.gw >= 44 && box.w >= 150 && box.fs >= 16, '入力欄の大きさ: ' + R.box); assert.equal(box.ac, 'none'); assert.equal(box.sp, false);
    // 文字を打ってもゲームのキー操作が動かない
    const k0 = await p.evaluate(() => window.__keys); await p.focus('#nrCmd input'); await p.keyboard.type('wasd '); R.keysLeak = (await p.evaluate(() => window.__keys)) - k0; assert.equal(R.keysLeak, 0, '入力中のキーがゲームへ漏れた: ' + R.keysLeak); await p.fill('#nrCmd input', '');
    let r = await slash('/help'); assert.equal(r.err, false); assert.match(r.text, /\/hour/); assert.doesNotMatch(r.text, /\/ban|\/god|\/unban/, 'プチには ban/god は載らない');
    r = await slash('/hour 23'); R.hour = r.text; assert.equal(r.err, false, r.text);
    r = await slash('/god on'); assert.equal(r.err, true); assert.match(r.text, /以上で使えます/);
    r = await slash('/ban abc12345'); assert.equal(r.err, true); r = await slash('/zzz'); assert.equal(r.err, true); r = await slash('hello'); assert.equal(r.err, true);
    assert.equal(await p.evaluate(() => window.__calls.length), 0, '階級が足りない・形が違う入力はサーバーへ送らない');
    // ヘッドadmin: /who /ban は送る。/unban は目安で断る
    await setTier('head');
    r = await slash('/ban abc12345 spam 3'); assert.equal(r.err, false, r.text); assert.equal(r.text, '○○ を BAN した');
    const call = await p.evaluate(() => window.__calls[window.__calls.length - 1]); R.call = JSON.stringify(call); assert.deepEqual(call, { m: 'POST', path: '/api/cmd', body: { cmd: 'ban', target: 'abc12345', reason: 'spam', days: 3 } });
    await p.evaluate(() => { window.__reply = { ok: false, status: 403, error: 'not_lower', message: '自分より低い階級の人にしか使えません' }; });
    r = await slash('/ban abc12345'); assert.equal(r.err, true); assert.equal(r.text, '自分より低い階級の人にしか使えません');
    const n1 = await p.evaluate(() => window.__calls.length); r = await slash('/unban abc12345'); assert.equal(r.err, true); assert.equal(await p.evaluate(() => window.__calls.length), n1, '/unban は送らない');
    await p.evaluate(() => { window.__reply = { ok: true, status: 200, info: { id: '12345678-aaaa-bbbb', name: 'テスト', tierName: 'なし', banned: false } }; });
    r = await slash('/who 12345678'); assert.match(r.text, /テスト（12345678）階級: なし \/ BAN なし/);
    r = await slash('/id'); assert.match(r.text, /aaaaaaaa-1111/);
    // Creator: 端末のコマンドが実際にゲームへ効く
    await setTier('creator');
    r = await slash('/lv 30'); assert.equal(r.err, false, r.text); r = await slash('/hp 50%'); assert.equal(r.err, false, r.text); r = await slash('/hpmax 1000'); assert.equal(r.err, false, r.text);
    const lv = await p.evaluate(() => ({ hp: window.__nrG.hp, max: window.__nrG.maxHp })); R.hp = JSON.stringify(lv); assert.ok(lv.max >= 1000, '最大 HP: ' + R.hp);
    r = await slash('/tp 120 -80'); assert.equal(r.err, false, r.text); await sleep(300); const pos = await p.evaluate(() => { const P = window.__nrG.player; return { x: P.p.x, z: P.p.z }; }); R.tp = JSON.stringify(pos); assert.ok(Math.abs(pos.x - 120) < 3 && Math.abs(pos.z + 80) < 3, '/tp: ' + R.tp);
    r = await slash('/unban abc12345'); assert.equal(r.err, false, r.text); assert.equal((await p.evaluate(() => window.__calls[window.__calls.length - 1])).body.cmd, 'unban');
    r = await slash('/ban abc12345 perm'); assert.equal((await p.evaluate(() => window.__calls[window.__calls.length - 1])).body.days, 'perm');
    // 履歴に残る
    const hist = await p.evaluate(() => window.__nrCmd.history.slice(0, 3)); R.hist = hist.length; assert.ok(hist.some((h) => /\/ban abc12345 perm/.test(h)), '履歴: ' + hist.join(' | '));
    assert.deepEqual(errs, [], 'エラー: ' + errs.join(' | '));
    console.log('PASS cmdslash-local', JSON.stringify(R));
  } catch (e) { console.log('FAIL', e.message.slice(0, 700)); console.log(JSON.stringify(R)); console.log('pageerrors', errs.join(' | ')); try { console.log('state', JSON.stringify(await p.evaluate(() => ({ G: !!window.__nrG, cmd: !!window.__nrCmd, adm: !!window.__nrAdmin, pw: !!window.__nrPower, btns: [...document.querySelectorAll('button')].slice(0, 4).map((b) => b.textContent.trim().slice(0, 12)), body: document.body.innerText.slice(0, 120) })))); } catch (e2) { console.log('state?', String(e2).slice(0, 100)); } process.exitCode = 1; }
  await b.close(); web.close(); process.exit(process.exitCode || 0);
})();
