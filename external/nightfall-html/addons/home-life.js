// 家の暮らしの本体（ゲームとの配線）。部屋の効果（寝る・サウナ・大浴場・発電所）・食料庫・デリバリーの注文・犬。画面は phone-life.js / phone-main.js が受け持つ。
// 保存: nr-life（電力・食料庫・注文中・届いた箱・ついてくる犬）。`?nophone` で止まる。豪華な家（タワマン・シェルター・セキュリティーハウス）の部屋だけが対象。
import { loadLife, saveLife } from './life-state.js';
import { roomAt, bonusRate, sleepClock, KIND_NAME } from './rooms-logic.js';
import { mealOf, placeOrder, arriveOrders, pickupBox, eatMeal, pantryCount, priceOf, MAX_OPEN } from './delivery-logic.js';
import { createDogs } from './dogs-main.js';
import { GROUND_Y } from './home-plan.js';
import { elevOf } from './home-tiers.js';

export function createLife({ G, X, home, doc, storage, now = () => Date.now(), enabled = () => true, dogModel = null }) {
  let life = loadLife(storage), room = null, acc = 0, fade = null, wasPower = true;
  const dogs = createDogs({ G, X, home, enabled, model: dogModel }), P = () => G.player.p;
  const save = () => saveLife(storage, life), toast = (m) => { try { G.toast(m); } catch { /* 無視 */ } };
  const night = () => { try { return X.ls() < 0.45; } catch { return false; } };
  const baseY = () => GROUND_Y + elevOf(home.tier), lux = () => !!home.tierInfo.lux && !!home.pos;
  const foodCap = () => (lux() ? 60 : 10), set = (l) => { life = l; save(); };
  const overlay = () => { if (fade) return fade; fade = doc.createElement('div'); fade.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:95;transition:opacity .5s'; doc.body.append(fade); return fade; };
  const bad = (msg) => ({ ok: false, msg });
  dogs.follow(life.follow); home.setPowerGate(() => life.power); home.setLights(life.power);

  const api = {
    dogs, get life() { return life; }, get room() { return room; }, get roomName() { return room ? KIND_NAME[room.kind] || room.kind : ''; }, get power() { return life.power; },
    get pantryCount() { return pantryCount(life); }, get foodCap() { return foodCap(); }, get open() { return life.orders.length + life.boxes.length; }, maxOpen: MAX_OPEN,
    // 発電所の切り替え。発電所の部屋の中でだけ（free = 命令なら、どこでも）。切ると家の明かりが落ち、サウナ・大浴場が止まり、UV の安全地帯が消える
    setPower(on, { free = false } = {}) {
      if (!lux()) return bad('豪華な家の発電所です'); if (!free && !(room && room.kind === 'power')) return bad('発電所の部屋の中で押してください');
      set({ ...life, power: !!on }); home.setLights(!!on); toast(on ? '発電所を入れた（明かりが戻った）' : '発電所を切った（家が暗くなった）'); return { ok: true, msg: on ? '発電所: 入' : '発電所: 切' };
    },
    // 寝る。ベッドルームの中でだけ（free なら、どこでも）。夕方〜夜に、夜明けまで時計を進めて全回復
    sleep({ free = false } = {}) {
      if (!free && !(lux() && room && room.kind === 'bedroom')) return bad('ベッドルームの中で押してください');
      const r = sleepClock(X.clock()); if (!r.ok) return r; const f = overlay(); f.style.opacity = '1';
      X.clock(r.to); G.hp = G.maxHp; if (typeof G.player.energy === 'number') G.player.energy = 1; setTimeout(() => { f.style.opacity = '0'; }, 600); toast('ぐっすり眠った。朝になった'); return { ok: true, msg: '夜明けまで眠った' };
    },
    // 注文・受け取り・食べる
    order(key) {
      if (!home.pos) return bad('家の準備中です'); const meal = mealOf(key); if (!meal) return bad('その品物はありません');
      const d = Math.hypot(P().x - home.pos.x, P().z - home.pos.z), r = placeOrder(life, { key, balance: home.yen.balance, now: now(), dist: d, night: night() });
      if (!r.ok) return r; if (!home.yen.spend(r.cost)) return bad('yen が足りません'); set(r.life); toast(r.msg); return r;
    },
    price: (key, n = night()) => { const m = mealOf(key); return m ? priceOf(m, n) : 0; }, night,
    pickup(id) { if (!home.atHome()) return bad('家の玄関の前で受け取ってください'); const r = pickupBox(life, id, foodCap()); if (r.ok) { set(r.life); toast(r.msg); } return r; },
    eat(key) {
      const pl = G.player, r = eatMeal(life, key, { hp: G.hp, maxHp: G.maxHp, en: typeof pl.energy === 'number' ? pl.energy : 1 }); if (!r.ok) return r;
      G.hp = Math.min(G.maxHp, G.hp + r.addHp); if (typeof pl.energy === 'number') pl.energy = Math.min(1, pl.energy + r.addEn); set(r.life); toast(r.msg); return r;
    },
    follow(ids) { const l = dogs.follow(ids); set({ ...life, follow: l }); return { ok: true, ids: l }; },
    // 命令・テスト用: 食料庫へ料理を直接入れる
    stock(key, n = 1) { if (!mealOf(key)) return bad('その品物はありません'); const p = { ...life.pantry, [key]: (life.pantry[key] || 0) + n }; set({ ...life, pantry: p }); return { ok: true }; },
    tick(dt) {
      if (!enabled()) return; dogs.tick(dt); acc += dt; if (acc < 0.25) return; const step = acc; acc = 0;
      const arrived = arriveOrders(life, now()); if (arrived.arrived.length) { set(arrived.life); toast(`${arrived.arrived.map((m) => m.name).join('・')}が届きました（玄関の前）`); }
      const pos = home.pos, h = P().y - baseY(), t = home.tierInfo; room = null;
      if (pos && lux() && !X.deepOn() && h > -1.5 && h < (t.floors || 1) * (t.fh || 4) + 3) room = roomAt(home.tier, P().x - pos.x, P().z - pos.z, h);
      if (G.hp > 0 && room) { const b = bonusRate(room, life.power); if (b.hp && G.hp < G.maxHp) G.hp = Math.min(G.maxHp, G.hp + b.hp * step); const pl = G.player; if (b.en && typeof pl.energy === 'number' && pl.energy < 1) pl.energy = Math.min(1, pl.energy + b.en * step); }
      if (life.power !== wasPower) { wasPower = life.power; home.setLights(life.power); }
    },
    reset() { dogs.dispose(); }, dispose() { dogs.dispose(); if (fade) fade.remove(); },
  };
  return api;
}
