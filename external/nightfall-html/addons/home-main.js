// 自宅・yen・ガレージの本体（ゲームとの配線）。家を建てる・帰る・買う・倉庫・乗り物の保管・yen の増減をここで束ねる。
// 画面は phone-main.js が受け持つ。`?nophone` で止まる。保存: nr-home（段階・場所・自分のホーム）/ nr-yen / nr-garage / nr-phone-last
import { createYen, killYen, CATALOG, fmt } from './yen-core.js';
import { TIERS, tierOf, nextTier, elevOf } from './home-tiers.js';
import { ESTATE, GROUND_Y, bays, terminal, doorFront, inside } from './home-plan.js';
import { liftPos } from './lux-gen.js';
import { createHomeBuild } from './home-build.js';
import { homeCheck, rideList } from './phone-logic.js';
import { depositWeapon, withdrawWeapon, depositMat, withdrawMat, moveBandages, setParked, loadGarage, saveGarage } from './garage-logic.js';

const HOME_KEY = 'nr-home', LAST = 'nr-phone-last';
const okNum = (n) => Number.isFinite(n) && Math.abs(n) < 5000;
const readJson = (st, k) => { try { return JSON.parse(st.getItem(k)); } catch { return null; } };

export function createHome({ G, X, admin, doc, storage, now = () => Date.now(), enabled = () => true, assets = null }) {
  const yen = createYen(storage), build = createHomeBuild({ X, G, assets, doc });
  let killed = () => {};   // 敵を倒した知らせ（market-main.js が差し込む）
  let powerGate = () => true;   // 発電所が切れていると、豪華な家は UV の安全地帯にならない（home-life.js が差し込む）
  let store = loadGarage(storage), st = { v: 2, tier: 's', pos: enabled() ? { ...ESTATE } : null, custom: null }, seen = new WeakSet(), pending = 0, pendT = 0, placed = new Set(), fade = null, t4 = 0; const born = now(), ageS = () => (now() - born) / 1000;
  const raw = readJson(storage, HOME_KEY);
  if (raw && typeof raw === 'object') {
    if (TIERS.some((t) => t.id === raw.tier)) st.tier = raw.tier;
    if (raw.custom && okNum(raw.custom.x) && okNum(raw.custom.z)) st.custom = { x: raw.custom.x, y: okNum(raw.custom.y) ? raw.custom.y : 0, z: raw.custom.z };
  }
  const save = () => { try { storage.setItem(HOME_KEY, JSON.stringify(st)); } catch { /* 保存できなくても遊べる */ } };
  const saveStore = () => saveGarage(storage, store);
  const P = () => G.player.p, tier = () => tierOf(st.tier);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // 家の基準の高さ = 空中の台の上（その下の道路は「家の中」ではない）
  const baseY = () => GROUND_Y + elevOf(st.tier);
  const homeInside = (x, z, margin, y) => {
    if (!st.pos || !inside(st.tier, st.pos, x, z, margin)) return false;
    if (y === undefined) return true;
    const t = tier(); return y > baseY() - 6 && y < baseY() + (t.floors || 1) * (t.fh || 4) + 12;
  };
  const quiet = (fn) => { const t = G.gear.toast; G.gear.toast = () => {}; try { return fn(); } finally { G.gear.toast = t; } };   // 乗り物を呼ぶときの吹き出しを消す
  const toast = (m) => { try { G.toast(m); } catch { /* 無視 */ } };

  // 地上の安全地帯（UV）として扱う: 家と庭の中は感染タイマーが回復し、追跡が解ける
  const land = G.land, safe0 = land && land.safe;
  if (typeof safe0 === 'function') land.safe = function (t, ...rest) { return safe0.call(this, t, ...rest) || (t && homeInside(t.x, t.z, 1.5, t.y) && !X.deepOn() && (!tier().lux || powerGate())); };

  // 開始から 4 秒は建てない（ゲームの準備を待つ）。置き場所はいつも空中の同じ所（前の版の保存にある地上の場所は使わない）
  const WARM = 4;
  function ensureBuilt() {
    if (!enabled() || X.deepOn() || !X.scene() || !X.solids() || ageS() < WARM) return false;
    return build.build(st.tier, st.pos.x, st.pos.z);
  }
  const homePoint = () => {
    if (st.custom) return { x: st.custom.x, y: st.custom.y, z: st.custom.z, custom: true };
    if (!st.pos) return null; const d = doorFront(st.tier); return { x: st.pos.x + d.x, y: baseY() + 0.3, z: st.pos.z + d.z, custom: false };
  };
  const overlay = () => {
    if (fade) return fade; fade = doc.createElement('div'); fade.id = 'nrFade';
    fade.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:95;transition:opacity .35s'; doc.body.append(fade); return fade;
  };

  const api = {
    yen, get tier() { return st.tier; }, get tierInfo() { return tier(); }, get pos() { return st.pos; }, get custom() { return st.custom; }, get store() { return store; },
    get built() { return build.built; }, get meshCount() { return build.meshCount; }, get shown() { return build.shown; }, get point() { return homePoint(); }, fmt,
    atHome: () => { const h = homePoint(); return homeInside(P().x, P().z, 1.5, P().y) || (!!h && dist(P(), h) < (st.custom ? 6 : 4) && (st.custom || Math.abs(P().y - h.y) < 12)); },   // 玄関の前も「家にいる」に入れる
    toward() { const h = homePoint(); return h ? { x: h.x, z: h.z } : null; },
    // 家に帰る。free = 命令（/home）から。条件を見ない
    goHome({ free = false } = {}) {
      if (!enabled()) return { ok: false, msg: '今は使えません' };
      if (!ensureBuilt() && !st.custom) return { ok: false, msg: '家の準備中です。少し待ってからもう一度' };
      const h = homePoint(); if (!h) return { ok: false, msg: '家がありません' };
      const W = window.__nrCity && window.__nrCity.world; if (!free && W && W.at(P().x) !== W.at(h.x)) { const msg = '家は別の国です。空港の受付から飛行機で帰ってください'; toast(msg); return { ok: false, msg }; }
      const last = Number(storage.getItem(LAST)) || 0;
      const c = homeCheck({ deep: X.deepOn(), driving: !!G.driving, chased: !!G.chased, atHome: api.atHome(), last, now: now(), free }); if (!c.ok) { toast(c.msg); return c; }
      const f = overlay(); f.style.opacity = '1';
      try { admin.exec({ cmd: 'warp', x: h.x, y: h.y, z: h.z }); G.player.yaw = Math.PI; } catch (e) { f.style.opacity = '0'; return { ok: false, msg: (e && e.message) || '移動できませんでした' }; }
      setTimeout(() => { f.style.opacity = '0'; }, 250);
      if (!free) { try { storage.setItem(LAST, String(now())); } catch { /* 無視 */ } }
      toast('家に帰ってきた'); return { ok: true };
    },
    // 空中の邸宅から、街のスタート地点（屋上）へ降りる
    get elevated() { return !!elevOf(st.tier); },
    goStreet() {
      if (P().y < GROUND_Y + 20) return { ok: false, msg: 'いまは空中にいません' };
      const f = overlay(); f.style.opacity = '1';
      try { admin.exec({ cmd: 'warp', to: 'start' }); } catch (e) { f.style.opacity = '0'; return { ok: false, msg: (e && e.message) || '降りられませんでした' }; }
      setTimeout(() => { f.style.opacity = '0'; }, 250); toast('地上へ降りた'); return { ok: true };
    },
    // 今いる所を「ホーム」にする。安全な場所（UV の光・建てた家・自宅）の中だけ
    setHomeHere() {
      if (X.deepOn()) return { ok: false, msg: '地下では決められません' };
      if (!(api.atHome() || X.safeAt(P()))) { toast('安全な場所（建てた家・UV の光・自宅）の中で押してください'); return { ok: false, msg: '安全な場所ではありません' }; }
      st.custom = { x: P().x, y: P().y, z: P().z }; save(); toast('ここをホームにした'); return { ok: true };
    },
    clearCustomHome() { st.custom = null; save(); return { ok: true }; },
    // 家の段階。buy = yen を払う / set = 無料（命令）。小さくする場合も set だけ
    price: (id) => tierOf(id).price,
    buyTier(id) {
      const t = TIERS.find((x) => x.id === id); if (!t) return { ok: false, msg: 'その家はありません' };
      if (TIERS.indexOf(t) <= TIERS.findIndex((x) => x.id === st.tier)) return { ok: false, msg: 'もう持っています' };
      if (!yen.spend(t.price)) return { ok: false, msg: `yen が足りません（${fmt(t.price)}）` };
      return api.setTier(id, `${t.name}を買った`);
    },
    setTier(id, msg) {
      if (!TIERS.some((x) => x.id === id)) return { ok: false, msg: '家の種類は s・m・l・tower・shelter・secure' };
      st.tier = id; save(); build.remove(); placed.clear(); ensureBuilt(); if (store.parked.length > tier().bays) { store.parked = store.parked.slice(0, tier().bays); saveStore(); }
      toast(msg || `家を ${tier().name} にした`); return { ok: true };
    },
    buyItem(id) {
      const it = CATALOG.find((x) => x.id === id); if (!it) return { ok: false, msg: 'その品物はありません' };
      if (!yen.spend(it.price)) return { ok: false, msg: `yen が足りません（${fmt(it.price)}）` };
      const g = it.give, d = G.gear.data();
      if (g.scrap) G.gear.gain(g.scrap);
      if (g.bandages) G.gear.load({ ...d, bandages: (d.bandages || 0) + g.bandages });
      if (g.rope && window.__nrRope && window.__nrRope.add) window.__nrRope.add(g.rope);
      toast(`${it.name} を買った`); return { ok: true };
    },
    // 倉庫（武器・素材・包帯）
    cap: () => tier().storage,
    garageOp(kind, a, b) {
      const bag = G.gear.data(); let r;
      if (kind === 'putW') r = depositWeapon(bag, store, a, tier().storage); else if (kind === 'getW') r = withdrawWeapon(bag, store, a);
      else if (kind === 'putM') r = depositMat(bag, store, a, b, tier().storage); else if (kind === 'getM') r = withdrawMat(bag, store, a, b);
      else if (kind === 'putB') r = moveBandages(bag, store, a, true); else if (kind === 'getB') r = moveBandages(bag, store, a, false); else return { ok: false, msg: '知らない操作です' };
      if (!r.ok) return r;
      G.gear.load(r.bag); store = r.store; saveStore(); return r;
    },
    // 乗り物
    rides: () => { try { return rideList(X.rides().data(), X.rideTypes()); } catch { return []; } },
    callRide(key) {
      const [type, grade] = String(key).split('.'); if (X.deepOn()) return { ok: false, msg: '地下では呼べません' };
      if (window.__nrRides && window.__nrRides.inside) return { ok: false, msg: '乗り物の中です。外に出てから呼んでください' };
      const ok = X.rides().call(type, grade); if (ok) { store = setParked(store, key, false); saveStore(); } return { ok: !!ok, msg: ok ? '呼びました' : '呼べませんでした' };
    },
    parkRide(key) {
      if (!api.atHome()) return { ok: false, msg: '家の敷地の中で押してください' };
      const [type, grade] = String(key).split('.'), list = bays(st.tier), parked = store.parked.filter((k) => k !== key), size = (X.rideTypes()[type] || {}).len;
      if (size && size[1] > 9.2) return { ok: false, msg: '大きすぎて車庫に入りません。「呼ぶ」でいつでも来ます' };
      if (parked.length >= list.length) return { ok: false, msg: 'ガレージがいっぱいです' };
      if (!X.rides().garage.get(key)) quiet(() => X.rides().call(type, grade));
      store = setParked(store, key, true); saveStore(); placed.delete(key); api.placeParked(); return { ok: true, msg: 'ガレージに入れました' };
    },
    placeParked() {
      if (!st.pos || X.deepOn()) return; const list = bays(st.tier);
      store.parked.forEach((key, i) => {
        const [type, grade] = key.split('.'), bay = list[i % list.length]; if (!bay || placed.has(key)) return;
        let v = X.rides().garage.get(key); if (!v) { quiet(() => X.rides().call(type, grade)); v = X.rides().garage.get(key); } if (!v) return;
        v.p.set(st.pos.x + bay.x, baseY() + 0.1, st.pos.z + bay.z); v.yaw = bay.yaw; v.speed = 0; placed.add(key);
      });
    },
    // エレベーター（タワマン・セキュリティーハウス）。乗り場の近くで押すと次の階へ。いちばん上の次は 1 階
    liftInfo() {
      const t = tier(), L = t.lux && st.pos && !X.deepOn() && !G.driving ? liftPos(st.tier) : null; if (!L || (t.floors || 1) < 2) return null;
      const px = st.pos.x + L.x, pz = st.pos.z + L.z, h = P().y - baseY(); if (dist(P(), { x: px, z: pz }) > 2.4 || h < -1 || h > t.floors * t.fh) return null;
      const f = Math.min(t.floors - 1, Math.max(0, Math.round((h - 0.1) / t.fh))); return { x: px, z: pz, floor: f, next: (f + 1) % t.floors, floors: t.floors, fh: t.fh };
    },
    useLift() {
      const i = api.liftInfo(); if (!i) return { ok: false, msg: 'エレベーターの乗り場の上で押してください' };
      G.player.p.set(i.x, baseY() + i.next * i.fh + 0.1, i.z); if (G.player.v && G.player.v.set) G.player.v.set(0, 0, 0);
      toast(`${i.next + 1} 階`); return { ok: true, floor: i.next };
    },
    nearTerminal() { if (!st.pos || X.deepOn() || G.driving) return false; const t = terminal(st.tier); return dist(P(), { x: st.pos.x + t.x, z: st.pos.z + t.z }) < 3.4 && Math.abs(P().y - baseY()) < 4; },
    onKill(fn) { killed = fn; }, setPowerGate(fn) { powerGate = typeof fn === 'function' ? fn : () => true; }, setLights(on) { build.setLights(on); },
    // 毎フレーム（dt 秒）。重い処理は 0.25 秒ごと
    tick(dt) {
      if (!enabled()) return; t4 += dt;
      let day = 1; try { day = X.ls(); } catch { /* 無視 */ } build.tick(day, now() / 1000);
      if (t4 < 0.25) return; const step = t4; t4 = 0;
      if (!build.built) ensureBuilt();
      let sum = 0; const ne = X.ne() || {};
      for (const a of X.agents() || []) if (a.dead && !seen.has(a)) { seen.add(a); if (!a.gone || a.hp <= 0) { sum += killYen(a.type, (ne[a.type] || {}).exp); killed(a); } }
      if (sum) { yen.add(sum); pending += sum; }
      pendT += step; if (pending && pendT > 4) { toast(`+${fmt(pending)}`); pending = 0; pendT = 0; }
      if (G.hp > 0 && api.atHome() && !X.deepOn()) {   // 家の中・庭では、ゆっくり回復する
        if (G.hp < G.maxHp) G.hp = Math.min(G.maxHp, G.hp + 2 * step); const pl = G.player; if (typeof pl.energy === 'number' && pl.energy < 1) pl.energy = Math.min(1, pl.energy + 0.25 * step);
      }
      if (st.pos && Math.hypot(P().x - st.pos.x, P().z - st.pos.z) < 90) api.placeParked();
    },
    reset() { build.remove(); placed.clear(); },
    dispose() { build.remove(); if (fade) fade.remove(); },
  };
  return api;
}
