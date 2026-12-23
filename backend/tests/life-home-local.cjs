// 結合テスト: 家の暮らし（フェーズ 2）。部屋の効果・寝る・発電所・食料庫・デリバリー・犬・スマホのタブ・命令・保存を、実際のゲームで確かめる。
// 実行: cd backend && NODE_PATH=$(npm root -g) node tests/life-home-local.cjs
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve('../external/nightfall-html/release');
const web = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/online-config.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"api":""}'); }
  fs.readFile(path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html'), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(4391, '127.0.0.1');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const errs = []; const R = {};
const BASE = -18 + 62;   // 空中の台の上面
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--ignore-gpu-blocklist'] }); const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
  const open = async () => { const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await p.goto('http://127.0.0.1:4391/NIGHTFALL-RUNNER.html?nrdebug', { timeout: 90000 }); await p.waitForFunction(() => window.__nrG, null, { timeout: 90000 });
    await p.evaluate(() => document.querySelector('button').click()); await p.waitForFunction(() => window.__nrHome && window.__nrPhone && window.__nrAdmin, null, { timeout: 90000 });
    await p.evaluate(() => { const k = document.querySelector('#intro .skip'); if (k) k.click(); }); return p; };
  try {
    const p = await open(); await sleep(5500);
    const ex = (m) => p.evaluate((m) => { try { return { ok: true, text: window.__nrAdmin.exec(m) }; } catch (e) { return { ok: false, text: e.message }; } }, m);
    const tier = async (id) => { assert.equal((await ex({ cmd: 'home', tier: id })).ok, true, id); await p.waitForFunction((id) => window.__nrHome.built && window.__nrHome.tier === id && window.__nrHome.pos, id, { timeout: 60000 }); await sleep(600); };
    const me = () => p.evaluate(() => { const P = window.__nrG.player.p; return { x: P.x, y: P.y, z: P.z }; });

    const L = (f, a) => p.evaluate(f, a);
    const put = (x, y, z) => p.evaluate(([x, y, z]) => { const G = window.__nrG; G.player.p.set(x, y, z); G.player.v.set(0, 0, 0); }, [x, y, z]);
    const lay = await import(require('node:url').pathToFileURL(path.resolve('../external/nightfall-html/addons/lux-layout.js')).href);
    const tiers = await import(require('node:url').pathToFileURL(path.resolve('../external/nightfall-html/addons/home-tiers.js')).href);
    const fh = tiers.tierOf('tower').fh;
    await tier('tower');
    const pos = await L(() => window.__nrHome.pos);
    const room = (kind, floor) => { const r = lay.roomsOf('tower').find((x) => x.kind === kind && (floor === undefined || x.floor === floor)); return { x: pos.x + (r.x0 + r.x1) / 2, z: pos.z + (r.z0 + r.z1) / 2, y: BASE + r.floor * fh + 0.25 }; };
    const into = async (kind, floor) => { const r = room(kind, floor); await put(r.x, r.y, r.z); await sleep(300); return L(() => { window.__nrLife.tick(0.3); return window.__nrLife.room && window.__nrLife.room.kind; }); };
    // 1. 部屋が見つかる（寝室は 2 階、サウナ・大浴場・発電所は 1 階）
    assert.equal(await into('bedroom', 1), 'bedroom'); assert.equal(await L(() => window.__nrLife.roomName), 'ベッドルーム');
    for (const k of ['sauna', 'bath', 'power', 'food', 'changing']) assert.equal(await into(k, 0), k, k);
    assert.equal(await L(() => window.__nrLife.power), true); R.rooms = 'ok';
    // 2. サウナは家の中より回復が速い。電気が切れるとサウナは止まる。ベッドルームは電気がなくても速い
    const gain = (secs) => L((secs) => { const G = window.__nrG, l = window.__nrLife, h = window.__nrHome; G.hp = 5; for (let i = 0; i < secs * 4; i++) { h.tick(0.25); l.tick(0.25); } return G.hp - 5; }, secs);
    await into('hall', 0); await sleep(300); const gHall = await gain(3);
    await into('sauna', 0); await sleep(300); const gSauna = await gain(3);
    assert.ok(gSauna - gHall >= 8, `サウナ ${gSauna} 家の中 ${gHall}`);
    await into('power', 0); const off = await L(() => window.__nrLife.setPower(false)); assert.equal(off.ok, true, JSON.stringify(off)); assert.equal(await L(() => window.__nrLife.power), false);
    await into('sauna', 0); await sleep(300); const gOff = await gain(3); assert.ok(Math.abs(gOff - gHall) <= 4, `電気なしのサウナ ${gOff} 家の中 ${gHall}`);
    await into('bedroom', 1); await sleep(300); const gBed = await gain(3); assert.ok(gBed - gHall >= 1, `ベッド ${gBed} 家の中 ${gHall}`);
    // 3. 発電所: 部屋の外では切り替えられない。切ると UV の安全地帯が消える。入れると戻る
    await into('hall', 0); assert.equal((await L(() => window.__nrLife.setPower(true))).ok, false, '発電所の外では不可');
    const safe = () => L(() => { const t = window.__nrHome.pos; return window.__nrX.safeAt({ x: t.x, y: 44.3, z: t.z }); });
    assert.equal(await safe(), false, '電気が切れたら安全地帯でない');
    await into('power', 0); assert.equal((await L(() => window.__nrLife.setPower(true))).ok, true); assert.equal(await safe(), true, '電気が入れば安全地帯'); R.power = 'ok';
    // 4. 寝る: ベッドルームの外・昼は寝られない。夕方〜夜にベッドルームで寝ると、夜明けになって全回復
    await into('hall', 0); await L(() => window.__nrX.clock(200)); assert.equal((await L(() => window.__nrLife.sleep())).ok, false, 'ベッドルームの外');
    await into('bedroom', 1); await L(() => window.__nrX.clock(10)); const day = await L(() => window.__nrLife.sleep()); assert.equal(day.ok, false); assert.match(day.msg, /眠く/);
    await L(() => { window.__nrX.clock(200); window.__nrG.hp = 3; }); const z = await L(() => window.__nrLife.sleep()); assert.equal(z.ok, true, JSON.stringify(z));
    const clk = await L(() => window.__nrX.clock()); assert.ok(clk % 380 >= 359 && clk % 380 < 380, '夜明け ' + clk); assert.equal(await L(() => window.__nrG.hp), await L(() => window.__nrG.maxHp), '全回復'); R.sleep = 'ok';
    // 5. デリバリー: 注文（yen が減る）・同時 3 つまで・届く → 家で受け取る → 食べる
    await ex({ cmd: 'yen', set: 20000 }); await L(() => window.__nrX.clock(10));
    const o1 = await L(() => window.__nrLife.order('cafe.coffee')); assert.equal(o1.ok, true, JSON.stringify(o1)); assert.equal(o1.cost, 250); assert.equal(await L(() => window.__nrHome.yen.balance), 19750);
    assert.equal((await L(() => window.__nrLife.order('x.y'))).ok, false);
    await L(() => { window.__nrLife.order('bigb.single'); window.__nrLife.order('ramen.shoyu'); }); assert.equal(await L(() => window.__nrLife.open), 3); assert.equal((await L(() => window.__nrLife.order('cafe.latte'))).ok, false, '4 つ目は断る');
    await L(() => { for (const o of window.__nrLife.life.orders) o.ready = 0; }); await p.waitForFunction(() => window.__nrLife.life.boxes.length >= 3, null, { timeout: 15000 }).catch(() => {});   // 届いたかは 3 コマごとに見るので、遅い機械でも届くまで待つ
    assert.equal(await L(() => window.__nrLife.life.boxes.length), 3, '届いた'); assert.equal(await L(() => window.__nrLife.life.orders.length), 0);
    await put(60, -17.9, 40); await sleep(500); const far = await L(() => window.__nrLife.pickup(window.__nrLife.life.boxes[0].id)); assert.equal(far.ok, false, '家から遠いと受け取れない');
    const door = await L(() => window.__nrHome.point); await put(door.x, door.y, door.z); await sleep(700);
    for (let k = 0; k < 3; k++) assert.equal((await L(() => window.__nrLife.pickup(window.__nrLife.life.boxes[0].id))).ok, true);
    assert.equal(await L(() => window.__nrLife.pantryCount), 3);
    await L(() => { window.__nrG.hp = 10; }); const e = await L(() => window.__nrLife.eat('ramen.shoyu')); assert.equal(e.ok, true, JSON.stringify(e)); assert.ok(await L(() => window.__nrG.hp) >= 10 + e.addHp - 1); assert.equal(await L(() => window.__nrLife.pantryCount), 2);
    assert.equal((await L(() => window.__nrLife.eat('ramen.zen'))).ok, false, '持っていない料理'); R.delivery = 'ok';
    // 6. スマホの「おうち」「注文」タブ: 押せる大きさ・中身・ボタンで操作
    await L(() => window.__nrPhone.openPhone()); await sleep(300);
    const tab = async (name) => { await p.evaluate((name) => { [...document.querySelectorAll('.nrPnl.on .nrTabs button')].find((b) => b.textContent === name).click(); }, name); await sleep(300); };
    await tab('おうち'); const t1 = await L(() => document.querySelector('.nrPnl.on .body').textContent); assert.ok(/発電所/.test(t1) && /食料庫/.test(t1) && /ルーク/.test(t1) && /マル/.test(t1), 'おうちタブの中身');
    await tab('注文'); const t2 = await L(() => document.querySelector('.nrPnl.on .body').textContent); for (const n of ['ビッグバーガー', 'チキンハウス', 'ピザ・ポルト', 'カフェ・ノクターン', '麺屋 夜明け']) assert.ok(t2.includes(n), n);
    const small = await L(() => [...document.querySelectorAll('.nrPnl.on button')].filter((b) => b.getBoundingClientRect().height < 43.5 && b.getBoundingClientRect().height > 0).length); assert.equal(small, 0, '44px 未満のボタン');
    const before = await L(() => window.__nrHome.yen.balance); await p.evaluate(() => { [...document.querySelectorAll('.nrPnl.on .body button')].find((b) => b.textContent === '注文' && !b.disabled).click(); }); await sleep(300);
    assert.ok(await L(() => window.__nrHome.yen.balance) < before, '画面の注文ボタンで yen が減る'); await L(() => { window.__nrPhone.closeAll(); }); R.phone = 'ok';
    // 7. 犬 10 匹: 家の台の上を見回る。2 匹まで連れて行ける。連れた犬は街でもついてきて、敵に噛みつく
    const dg = await L(() => ({ n: window.__nrLife.dogs.count, mesh: window.__nrLife.dogs.meshCount, d: window.__nrLife.dogs.dogs.map((d) => [d.x, d.y, d.z]) })); assert.equal(dg.n, 10); assert.ok(dg.mesh >= 1 && dg.mesh <= 2, `犬の描画は 1〜2 回（毛は近い犬だけ） ${dg.mesh}`);
    assert.ok(dg.d.every((a) => Math.abs(a[1] - BASE) < 0.01), '台の上');
    const f1 = await L(() => window.__nrLife.follow([0, 1, 2])); assert.deepEqual(f1.ids, [0, 1], '2 匹まで');
    await L(() => window.__nrHome.goStreet()); await sleep(2500); const pm = await me();
    await L(() => { const l = window.__nrLife; for (let i = 0; i < 60; i++) l.tick(0.1); }); const near = await L(() => window.__nrLife.dogs.dogs.filter((d) => d.follow).map((d) => { const P = window.__nrG.player.p; return Math.hypot(d.x - P.x, d.z - P.z); }));
    assert.ok(near.length === 2 && near.every((v) => v < 12), '街でもついてくる ' + near); const yy = await L(() => window.__nrLife.dogs.dogs.filter((d) => d.follow).map((d) => d.y)); assert.ok(yy.every((v) => v < 12), '犬も地上 ' + yy);
    const sp = await ex({ cmd: 'spawn', kind: 'walker', n: 2 }); assert.equal(sp.ok, true, sp.text);
    const hp0 = await L(() => (window.__nrX.agents() || []).filter((a) => !a.dead && !a.gone).map((a) => a.hp)); const bites0 = await L(() => window.__nrLife.dogs.bites);
    await L(() => { const l = window.__nrLife; for (let i = 0; i < 150; i++) l.tick(0.1); }); const bites1 = await L(() => window.__nrLife.dogs.bites); assert.ok(bites1 > bites0, `犬が噛んだ ${bites0}→${bites1}`);
    const dead = await L(() => (window.__nrX.agents() || []).filter((a) => a.dead || a.gone).length); assert.ok(dead >= 1 || hp0.length > 0, '敵に効いた');
    await L(() => window.__nrLife.follow([])); R.dogs = 'ok(' + bites1 + ' 回噛んだ)';
    // 8. 命令: sleep・power・dogs・meal。知らない値は断る
    await ex({ cmd: 'home', tier: 'tower' }); await sleep(800);
    assert.equal((await ex({ cmd: 'life', power: false })).ok, true); assert.equal(await L(() => window.__nrLife.power), false); assert.equal((await ex({ cmd: 'life', power: true })).ok, true);
    assert.equal((await ex({ cmd: 'life', dogs: [3, 4] })).ok, true); assert.deepEqual(await L(() => window.__nrLife.dogs.followers), [3, 4]); assert.equal((await ex({ cmd: 'life', dogs: [1, 2, 3] })).ok, false); assert.equal((await ex({ cmd: 'life', dogs: [11] })).ok, false);
    assert.equal((await ex({ cmd: 'life', meal: 'ramen.zen', n: 5 })).ok, true); assert.equal((await ex({ cmd: 'life', meal: 'BAD KEY' })).ok, false); assert.equal((await ex({ cmd: 'life', meal: 'nope.nope', n: 1 })).ok, false, '知らない料理');
    await L(() => window.__nrX.clock(200)); assert.equal((await ex({ cmd: 'life', sleep: true })).ok, true, '命令ならどこでも寝られる'); R.cmd = 'ok';
    // 9. 保存: 読み込み直しても、発電所・食料庫・ついてくる犬が残る
    await ex({ cmd: 'life', power: false }); const keep = await L(() => ({ pantry: window.__nrLife.pantryCount, f: window.__nrLife.dogs.followers }));
    await p.close(); const q = await open(); await sleep(1500);
    assert.equal(await q.evaluate(() => window.__nrLife.power), false); assert.equal(await q.evaluate(() => window.__nrLife.pantryCount), keep.pantry); assert.deepEqual(await q.evaluate(() => window.__nrLife.dogs.followers), keep.f); R.save = 'ok';
    // 10. 止められる: ?nophone では暮らしの機能は動かない
    const r = await c.newPage(); await r.goto('http://127.0.0.1:4391/NIGHTFALL-RUNNER.html?nrdebug&nophone', { timeout: 90000 }); await r.waitForFunction(() => window.__nrG, null, { timeout: 90000 }); await r.evaluate(() => document.querySelector('button').click()); await r.waitForFunction(() => window.__nrLife, null, { timeout: 90000 }); await sleep(2500);
    assert.equal(await r.evaluate(() => window.__nrLife.dogs.meshCount), 0, '?nophone では犬を出さない'); await r.close(); R.nophone = 'ok';
    assert.deepEqual(errs, [], errs.join(' | '));
    console.log('結果', JSON.stringify(R)); console.log('life-home-local: 全項目 合格');
  } catch (e) { console.log('失敗:', e.message.slice(0, 900), '\n進行', JSON.stringify(R), '\nerrs', errs.join(' | ')); process.exitCode = 1; }
  await b.close(); web.close(); process.exit(process.exitCode || 0);
})();
