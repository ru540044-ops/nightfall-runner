// スマホとガレージ端末の配線（画面の中身を作り、操作を home-main に渡す）。開いている間はゲームを止める。`?nophone` で止まる。
import { createPanel, createPhoneUi } from './phone-ui.js';
import { TABS, toward, isNight } from './phone-logic.js';
import { fmt, CATALOG } from './yen-core.js';
import { TIERS } from './home-tiers.js';
import { used } from './garage-logic.js';
import { lifeBlocks, orderBlocks } from './phone-life.js';
import { createMoneyUi } from './phone-money.js';
import { createBankUi } from './phone-bank.js';

const wName = (G, w) => { try { return (window.__nrX && window.__nrX.wname ? window.__nrX.wname(w.type) : w.type) + (w.grade ? `（${w.grade}）` : ''); } catch { return w.type; } };

export function createPhone({ G, X, home, life = null, money = null, bank = null, doc, getPc = () => (typeof window === 'undefined' ? null : window.__nrPc), getOnline = () => null, getRides = () => (typeof window === 'undefined' ? null : window.__nrRides), enabled = () => true }) {
  let tab = 'home', me = null, clockEl = null, t4 = 0, t1 = 0, msg = '';
  const phone = createPanel({ doc, label: 'スマホ', onTab: (id) => { if (id === 'pc') { phone.close(); getPc().open(); return; } if (cash && (id === 'money' || id === 'stock')) cash.home(id); if (safe) safe.home(); tab = id; if (id === 'online') loadMe(); paint(); }, onAct: (id) => { act(id); paint(); } });
  const garage = createPanel({ doc, label: 'ガレージ端末', onTab: () => {}, onAct: (id) => { gact(id); paintG(); } });
  const ui = createPhoneUi({ doc, onOpen: (w) => { if (w === 'phone') { phone.open(); paint(); } else { garage.open(); paintG(); } }, onLift: () => { const r = home.useLift(); if (!r.ok) G.toast(r.msg); } });
  G.onPause(() => phone.isOpen || garage.isOpen);
  const root = doc.documentElement, cash = money ? createMoneyUi({ money, yen: home.yen, width: () => (root.clientWidth || 390) - 28, height: () => (root.clientHeight < 480 ? 130 : 170) }) : null, showsCash = () => phone.isOpen && (tab === 'money' || tab === 'stock');
  const safe = bank ? createBankUi({ bank, yen: home.yen }) : null, tabs = TABS.filter(([id]) => id !== 'bank' || safe), shown = () => tabs.filter(([id]) => id !== 'pc' || getPc()).map(([id, n]) => [id, id === 'pc' && getPc().unread ? `PC（${getPc().unread}）` : n]);
  let late = false; const fresh = () => { late = false; if (!showsCash()) return; if (phone.busy) { late = true; setTimeout(() => late && fresh(), 600); } else paint(); }; if (money) money.onTick(fresh);   // 値段が動いたら描き直す

  const q = (s) => doc.querySelector(s), text = (s) => (q(s) ? q(s).textContent.trim() : '');
  const clock = () => {
    if (!clockEl || !clockEl.isConnected) clockEl = [...doc.querySelectorAll('body *')].find((e) => !e.children.length && /^\d{1,2}:\d{2}$/.test(e.textContent.trim()) && !e.closest('#bio,#nrPgT,#nrdev,.nrPnl')) || null;
    return clockEl ? clockEl.textContent.trim() : '--:--';
  };
  async function loadMe() { const o = getOnline(); if (!o || !o.online) { me = { offline: true }; return; } try { me = await o.online.call('GET', '/api/me'); } catch { me = { offline: true }; } if (phone.isOpen && tab === 'online') paint(); }

  function homeBlocks() {
    const P = G.player.p, h = home.point, b = [];
    b.push({ t: 'h', text: 'ホーム' });
    b.push({ t: 'kv', k: '場所', v: !h ? 'まだありません' : home.custom ? '自分で決めたホーム' : home.tierInfo.name });
    if (h) { const w = toward(P, h); b.push({ t: 'kv', k: '距離・方角', v: `${w.dist} m・${w.dir}` }); }
    b.push({ t: 'kv', k: 'いま', v: home.atHome() ? '家にいる' : '外にいる' });
    b.push({ t: 'btn', id: 'go', label: '🏠 家に帰る', sub: '追われている間・地下・運転中は不可。待ち時間 2 分（夜は帰れます）' });
    if (home.elevated) b.push({ t: 'btn', id: 'down', label: '⬇ 地上へ降りる', sub: '空中の邸宅から、街のスタート地点へ戻ります' });
    b.push({ t: 'btn', id: 'sethome', label: '📍 ここをホームにする', sub: '建てた家・UV の光・自宅の中でだけ決められます' });
    if (home.custom) b.push({ t: 'btn', id: 'clearhome', label: '自宅に戻す', sub: '帰る先を、最初の自宅へ戻します' });
    b.push({ t: 'p', text: '家の中と庭は安全です（感染タイマーが回復し、HP がゆっくり戻ります）。' });
    return b;
  }
  function rideBlocks() {
    const list = home.rides(), parked = new Set(home.store.parked), b = [{ t: 'h', text: '乗り物' }];
    if (!list.length) b.push({ t: 'p', text: '乗り物を持っていません。画面の「乗る」から作れます（ネジ）。' });
    for (const r of list) { const k = `${r.type}.${r.grade}`; b.push({ t: 'item', text: `${r.label}${parked.has(k) ? '（ガレージ）' : ''}`, acts: [{ id: `call:${k}`, label: '呼ぶ' }, { id: `park:${k}`, label: '車庫へ', off: !home.atHome() }] }); }
    const R = getRides(); if (R) { b.push({ t: 'h', text: 'yen で買う（特別な乗り物）' }, { t: 'kv', k: '持っている yen', v: fmt(home.yen.balance) }); for (const r of R.info()) b.push({ t: 'item', text: `${r.name}　最高 時速 ${r.kmh} km　${r.owned ? '持っている' : fmt(r.yen)}　${r.text}`, acts: [{ id: `buyride:${r.type}`, label: '買う', off: r.owned || home.yen.balance < r.yen }] }); }
    b.push({ t: 'p', text: '「車庫へ」は家の敷地の中で押すと、ガレージに停めます。台数は家の大きさで決まります。' });
    return b;
  }
  function mapBlocks() {
    const P = G.player.p, h = home.point, w = h ? toward(P, h) : null, d = G.gear.data();
    return [{ t: 'h', text: '時刻・状態' }, { t: 'kv', k: '時刻', v: clock() }, { t: 'kv', k: '昼夜', v: isNight(text('#phase')) ? '夜' : '昼' },
      { t: 'kv', k: '感染タイマー', v: `${text('#bio strong') || '--:--'}　${text('#bio span')}` }, { t: 'kv', k: 'Lv', v: String(G.level.lv) }, { t: 'kv', k: 'HP', v: `${Math.ceil(G.hp)} / ${G.maxHp}` },
      { t: 'kv', k: 'ネジ', v: String(d.scrap | 0) }, { t: 'kv', k: '位置', v: `x ${Math.round(P.x)}　z ${Math.round(P.z)}` }, { t: 'kv', k: '家', v: w ? `${w.dist} m・${w.dir}` : '—' },
      { t: 'btn', id: 'map', label: '🗺 街の地図を開く', sub: 'スマホを閉じて、ゲームの地図を開きます' }];
  }
  function onlineBlocks() {
    const o = getOnline(), pres = window.__nrPres, near = pres && pres.list ? pres.list : [], b = [{ t: 'h', text: 'オンライン' }];
    const on = !!(o && o.enabled);
    b.push({ t: 'kv', k: 'つながり', v: me && me.offline ? 'つながっていません' : on ? 'つながっています' : 'オフ（右上の設定から）' });
    if (me && !me.offline) { b.push({ t: 'kv', k: 'お知らせ', v: `${(me.messages || []).filter((m) => !m.read).length} 件の未読` }); b.push({ t: 'kv', k: '階級', v: me.tier ? String(me.tier) : 'なし' }); }
    b.push({ t: 'h', text: `近くのプレイヤー（${near.length} 人）` });
    for (const p of near.slice(0, 8)) b.push({ t: 'kv', k: p.name || '名無し', v: `${p.tier || ''}　${String(p.id || '').slice(0, 8)}` });
    b.push({ t: 'btn', id: 'code', label: '🔑 引換コードを入れる', sub: 'ゲームのコード画面を開きます' });
    return b;
  }
  function shopBlocks() {
    const b = [{ t: 'h', text: `持っている yen` }, { t: 'kv', k: 'yen', v: fmt(home.yen.balance) }, { t: 'h', text: '家' }];
    for (const t of TIERS) { const own = TIERS.indexOf(t) <= TIERS.findIndex((x) => x.id === home.tier), cost = t.price;
      b.push({ t: 'item', text: `${t.name}　${t.w}×${t.d} m${t.floors > 1 ? `・${t.floors} 階` : ''}${t.lux ? '・寝室 10' : ''}・ガレージ ${t.bays} 台・倉庫 ${t.storage} 枠　${own ? '持っている' : fmt(cost)}`, acts: [{ id: `tier:${t.id}`, label: '買う', off: own || home.yen.balance < cost }] }); }
    b.push({ t: 'h', text: '品物' });
    for (const it of CATALOG) b.push({ t: 'item', text: `${it.name}　${fmt(it.price)}`, acts: [{ id: `item:${it.id}`, label: '買う', off: home.yen.balance < it.price }] });
    b.push({ t: 'p', text: 'yen は敵を倒す・日替わり目標で貯まります。死ぬと、手持ちの yen の 1 割を失います（銀行に預けた分は守られます）。' });
    return b;
  }
  function paint() {
    const mb = () => (cash ? cash.blocks(tab) : []), bl = { home: homeBlocks, money: mb, stock: mb, bank: () => (safe ? safe.blocks() : []), ride: rideBlocks, life: () => (life ? lifeBlocks({ life, home }) : []), order: () => (life ? orderBlocks({ life, home, now: Date.now() }) : []), map: mapBlocks, online: onlineBlocks, shop: shopBlocks }[tab]();
    if (msg) bl.unshift({ t: 'p', text: msg });
    phone.render({ title: '📱 スマホ', chip: fmt(home.yen.balance), tabs: shown(), tab, blocks: bl });
  }
  function act(id) {
    msg = ''; const [k, v] = id.split(':'); let r = null;
    if (cash && k === 'm') { const c = cash.act(id.slice(2)); if (c.top) phone.top(); if (c.close) phone.close(); }
    else if (safe && k === 'b') safe.act(id.slice(2)); else if (k === 'go') { r = home.goHome(); if (r.ok) phone.close(); } else if (k === 'down') { r = home.goStreet(); if (r.ok) phone.close(); } else if (k === 'sethome') r = home.setHomeHere(); else if (k === 'clearhome') r = home.clearCustomHome();
    else if (k === 'call') { r = home.callRide(v); if (r.ok) phone.close(); } else if (k === 'park') r = home.parkRide(v); else if (k === 'buyride') { const R = getRides(); if (R) r = R.buy(v); }
    else if (k === 'tier') r = home.buyTier(v); else if (k === 'item') r = home.buyItem(v);
    else if (life && k === 'sleep') { r = life.sleep(); if (r.ok) phone.close(); } else if (life && k === 'power') r = life.setPower(v === 'on');
    else if (life && k === 'eat') r = life.eat(v); else if (life && k === 'pick') r = life.pickup(+v); else if (life && k === 'order') r = life.order(v);
    else if (life && k === 'dog') { const ids = life.dogs.followers, n = +v; r = life.follow(ids.includes(n) ? ids.filter((x) => x !== n) : [...ids, n]); }
    else if (k === 'map') { phone.close(); doc.defaultView.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM' })); return; }
    else if (k === 'code') { const b = [...doc.querySelectorAll('button')].find((x) => x.textContent.includes('🔑')); phone.close(); if (b) b.click(); return; }
    if (r && r.msg) msg = r.msg;
  }
  // ガレージ端末: 倉庫（武器・素材・包帯）と、停めている乗り物
  function garageBlocks() {
    const d = G.gear.data(), s = home.store, cap = home.cap(), b = [{ t: 'kv', k: '倉庫', v: `${used(s)} / ${cap} 枠` }, { t: 'h', text: '持ち物の武器 → 預ける' }];
    d.weapons.forEach((w, i) => b.push({ t: 'item', text: wName(G, w), acts: [{ id: `putW:${i}`, label: '預ける', off: d.weapons.length <= 1 }] }));
    b.push({ t: 'h', text: '倉庫の武器 → 出す' }); if (!s.weapons.length) b.push({ t: 'p', text: '空です' });
    s.weapons.forEach((w, i) => b.push({ t: 'item', text: wName(G, w), acts: [{ id: `getW:${i}`, label: '出す' }] }));
    b.push({ t: 'h', text: '素材' });
    for (const [id, n] of Object.entries(d.mats || {})) b.push({ t: 'item', text: `持ち物の ${id} ×${n}`, acts: [{ id: `putM:${id}`, label: '全部預ける' }] });
    for (const [id, n] of Object.entries(s.mats)) b.push({ t: 'item', text: `倉庫の ${id} ×${n}`, acts: [{ id: `getM:${id}`, label: '全部出す' }] });
    b.push({ t: 'item', text: `包帯　持ち物 ${d.bandages | 0}　倉庫 ${s.bandages}`, acts: [{ id: 'putB', label: '預ける', off: !(d.bandages > 0) }, { id: 'getB', label: '出す', off: !(s.bandages > 0) }] });
    return b;
  }
  const paintG = () => garage.render({ title: '🚗 ガレージ端末', chip: msg, tabs: [], blocks: garageBlocks() });
  function gact(id) {
    const [k, v] = id.split(':'); const r = k === 'putW' || k === 'getW' ? home.garageOp(k, +v) : k === 'putM' || k === 'getM' ? home.garageOp(k, v) : home.garageOp(k, 0);
    msg = r.msg || '';
  }
  return {
    tick(dt) {
      t1 += dt; if (t1 >= 1) { t1 = 0; if (phone.isOpen && tab === 'order') paint(); }   // 注文の残り秒を更新
      t4 += dt; if (t4 < 0.25) return; t4 = 0; const on = enabled();
      ui.showPhone(on && !phone.isOpen && !garage.isOpen); ui.showGarage(on && home.nearTerminal() && !phone.isOpen && !garage.isOpen);
      const li = on && !phone.isOpen && !garage.isOpen ? home.liftInfo() : null; ui.showLift(!!li, li ? `🛗 ${li.floor + 1} 階 → ${li.next + 1} 階` : '');
      if (!on && (phone.isOpen || garage.isOpen)) { phone.close(); garage.close(); }
    },
    get open() { return phone.isOpen || garage.isOpen; }, openPhone(t) { if (t && t !== 'pc' && tabs.some(([id]) => id === t)) { tab = t; msg = ''; if (safe) safe.home(); } phone.open(); phone.top(); paint(); }, openGarage() { msg = ''; garage.open(); paintG(); }, closeAll() { phone.close(); garage.close(); },
    dispose() { ui.dispose(); phone.dispose(); garage.dispose(); },
  };
}
