// 暮らしのまとめ役: 店・仕事・車・家・友だち・警察・釣り・スマホを、街とつなぐ
import { MODELS } from '../cars/models.js';
import { chat } from '../core/social.js';
import { money } from '../core/money.js';
import { findRoute } from '../life/route.js';
import { createWork } from './work.js';
import { createCrime } from './crime.js';
import { createPals } from './pals.js';
import { createArsenal } from './arms.js';
import { createCash } from './cash.js';
import { createFight } from './fight.js';
import { createMug } from './mug.js';
import { createToughs } from './toughs.js';
import { createStream } from './stream.js';
import { createWatch } from './watch.js';
import { createLiveFans } from './live-fans.js';
import { createFishing, waterAhead } from './fishing.js';
import { createGarage } from './garage.js';
import { createHomeUi } from './homeui.js';
import { createKitchen } from './kitchen.js';
import { createHouse } from './house.js';
import { createDesk } from './desk.js';
import { createEv } from './ev.js';
import { createTour } from './tour.js';
import { createTransit } from './transit.js';
import { createRooms } from './room.js';
import { createStore } from './store.js';
import { createFlight } from './flight.js';
import { createBasket } from './basket.js';
import { createAdmin } from '../admin/index.js';
import { createDrifting } from './drift.js';
import { createMusic } from './music.js';
import { spotAt } from './spots.js';
import { createBathing } from './bathing.js';
import { createRyokan } from './ryokan.js';
import { createFun } from './fun/index.js';
import { createCivic } from './civic.js';
import { createBusRide } from './bus.js';
import { createAtlas } from './atlas.js';
import { createStreet } from './street.js';
import { createLocalLine } from './local-line.js';
import { createStation } from './rail/station.js';
import { FUN_PINS } from '../world/fun/pins.js';
import { FOOT_SIGN, INN_SIGN } from '../world/jp/art.js';
import { createCorner, hasRoom } from './corner.js';
import { createFence } from './fence.js';
import { createHeist } from './heist.js';
import { createMarket } from './market.js';
import { createRaids } from './raids/index.js';
import { createSns } from './sns.js';
import { drain } from './devices.js';
import { BRANDS } from '../world/shop/brands.js';
import { createShopUi, TITLE } from './shopui.js';
import { nearShop, shopOf } from './shops.js';
import { setupPhone } from './phone-apps.js';
import { goalOf } from './jobs.js';
import { eat, fill, live, settle, vigor } from './wallet.js';

export function createPlay(X) {
  const { G, save, hud, dialog, clock, sound, veil, map, beacon, phone, gauge } = X; G.gauge = gauge; fill(save); let mark = null, signs = [], look = 0, target = null, route = 0, hungry = 60, day = save.day;
  const P = {
    hold: 0, get busy() { return P.basket.on || X.rhythm?.open || !!P.fun?.game || !!P.watch?.on; }, after: null, again: null, $: (y) => money(y, G.land), model: (k) => MODELS[k], can: (y) => save.yen >= y,
    earn(y, why) { save.yen += y; sound.cash(); hud.say(`${why}　+${P.$(y)}`, 3.5); }, pay(y) { if (save.yen < y) { sound.blip(0); return false; } save.yen -= y; if (y) sound.cash(); return true; },
    treat(it) { P.pals.treat(it); if (it.food) P.sns.event('eat', { f: it.t || '' }); }, fresh() {},
    /** 行きたい所に印をつける */
    mark(p, name, ask = 0) { mark = { x: p.x, z: p.z, name, ask }; route = 0; hud.say(`「${name}」に、印をつけました。地図の線にそって進めます。`, 4); P.pins(); }, get marked() { return mark; }, unmark() { mark = null; P.pins(); },
    /** 地図の印を並べ直す */
    pins() {
      const L = []; for (const q of P.home.spots) L.push({ x: q.x, z: q.z, mark: '家', color: '#7cc7ff' }); for (const r of G.rides) if (r.owned && r !== G.ride) L.push({ get x() { return r.x; }, get z() { return r.z; }, mark: '車', color: '#b9e08a' }); const a = G.land.air?.out; if (a) L.push({ x: a[0], z: a[2], mark: '空', color: '#d5dbe2' }); for (const d of P.fun.doors) L.push({ x: d.x, z: d.z, mark: '遊', color: '#ffb14a' }); for (const [x, z] of [...(FUN_PINS[G.land.id] || []), ...P.fun.tees]) L.push({ x, z, mark: '遊', color: '#ffb14a' }); if (P.pals.pal) { const p = P.pals.pal; L.push({ get x() { return p.x; }, get z() { return p.z; }, mark: '友', color: '#ff9ac0' }); }
      if (mark) L.push({ x: mark.x, z: mark.z, mark: '！', color: '#ffffff', far: 1 }); const j = P.work.job; if (j) { const g = goalOf(j); L.push({ x: g.x, z: g.z, mark: '仕', color: '#ffc24a', far: 1 }); } L.push(...P.ev.pins(), ...P.raids.pins(), ...P.civic.pins(), ...P.bus.pins(), ...P.local.pins(), ...P.station.pins()); if (P.fence.spot) L.push({ ...P.fence.spot, mark: '盗', color: '#b79aff' }); for (const u of P.cops.units) L.push({ get x() { return u.x; }, get z() { return u.z; }, mark: '警', color: '#ff6b5a', far: 1 }); G.pins = L; P.units = P.cops.units.length; route = 0;
    },
    /** 看板が変わった時（区画の出入り）に、店の表を作り直す */
    signs(list) { signs = []; const inns = [], feet = []; for (const s of list) { if (s[2] < 6.6 && shopOf(G.land.base, s[0])) signs.push(s); else if (s[0][0] === 'n' && G.land.base === 'jp') { const n = +s[0].slice(1); if (n >= INN_SIGN && n < FOOT_SIGN) inns.push(s); else if (n === FOOT_SIGN) feet.push(s); } } P.ryokan.signs(inns); P.bathing.signs(feet); P.fun.signs(list); P.atlas.signs(signs); },
    /** 近くでできる事 */
    near(m) {
      if (P.fun.game) return P.fun.near(m); const w = P.bathing.foot(m) || P.ryokan.door(m); if (w) return w; if (P.fish.on) return act(P.fish.label(), P.fish.use); const h = P.home.near(m); if (h) return act('家に入る', () => P.house.enter(h)); const b = P.basket.near(m) || P.raids.near(m); if (b) return b; const s = P.store.door(m); if (s) return act(`${BRANDS[s.id].name}に入る`, () => P.store.enter(s)); const f = P.fun.door(m) || P.civic.door(m) || P.bus.near(m) || P.station.near(m) || P.street.near(m) || P.fence.near(m) || P.heist.dress(); if (f) return f; const k = target && P.heist.door(target); if (k) return k; if (target) return act(`${TITLE[target.kind]}に入る`, () => (hasRoom(target.kind) ? P.corner.enter(target) : P.shop.open(target))); if ((m.speed || 0) < 0.4 && water) return act(P.fish.label(), P.fish.use); return null;
    },
    /** 寝る・泊まる。to = 起きる時刻 */
    sleep(to = 7, text = '朝になりました') { const next = to <= clock.hour; veil.set(true, 'おやすみなさい', ''); P.hold = 2.6; P.after = () => { if (next) clock.addDays(1); if (!clock.real) clock.hour = to; save.mood = 100; save.food = Math.max(12, save.food - 22); clock.set(clock.weather); veil.set(false); hud.say(text + (P.ev.slept() ? '。車の電池も満タンです' : ''), 3); X.keep(); }; },
    photo() { P.sns.camera(); },
    /** 国が変わった時 */
    go() { P.fans.lost(); P.watch.lost(); P.fight.reset(); P.fight.death.clear(); P.toughs.clear(); P.cash.lost(); mark = null; signs = []; target = null; P.pals.lost(); P.cops.go(); P.home.lay(); P.store.lay(); P.fun.lay(); P.civic.lay(); P.bus.lay(); P.local.lay(); P.station.lay(); P.fence.lay(); P.raids.lay(); P.ev.lay(); P.atlas.lay(); if (!P.up) { P.up = 1; P.heist.resume(); } P.fish.stop(); P.basket.stop(); if (P.work.job) P.work.quit(); P.pins(); },
    onTalk(p) { if (p.tough) return P.toughs.talk(p); P.sns.event('talkto'); chat(G, p, { clock, dialog, picks: (q, again) => [...P.fans.picks(q), ...P.pals.picks(q, again), ...P.mug.picks(q)] }); if (p.pal && save.friends[p.pal]) save.mood = Math.min(100, save.mood + 1); },
    onSteal: (kind) => P.cops.steal(kind), onHurt: (p, v) => { P.cops.hurt(v); P.fight.death.run(p, v); if (v > 3.5) P.sns.event('hurt'); }, onCrash(r) { if (r.hitCar?.police) P.cops.crash({ police: 1 }); r.hitCar = null; P.work.crash(); }, onExit() { P.pins(); },
    step(dt) {
      const m = G.me; if (X.I.take('camera') && !(P.hold > 0)) P.photo(); if (P.hold > 0 && (P.hold -= dt) <= 0) { const f = P.after; P.after = null; f?.(); } if (P.wait && !(X.busy() > 0) && (P.wait -= dt * 0.8) <= 0) { P.wait = 0; veil.set(false); }
      live(save, P.bathing.calm ? dt * 0.5 : dt, m.speed > 3 ? 1.7 : 1); m.fit = vigor(save) * (P.bathing.calm ? 1.25 : 1); hungry -= dt; if (hungry < 0) { hungry = 100; if (save.food < 16) hud.say('おなかがすきました。何か食べましょう。', 3); else if (save.mood < 16) hud.say('疲れました。コーヒーを飲むか、寝ると元気が出ます。', 3); }
      if (clock.day !== day) { day = clock.day; const s = settle(save); P.cars.day(); P.sns.day(); P.stream.day(); P.market.day(); P.civic.day(); if (s.due && s.paid) hud.say(`${day} 日目。家の支払い −${P.$(s.due)}`, 4); else if (s.lost.length) { hud.say('支払いが続けて止まったので、家を手ばなしました…。', 6); P.home.lay(); P.pins(); } else if (s.due) hud.say(`家の支払い（${P.$(s.due)}）が足りません。あと ${4 - save.miss} 日で、家を失います。`, 6); }
      look -= dt; if (look < 0) { look = 0.18; target = G.mode === 'walk' ? nearShop(G.land.base, signs, m.x, m.z, m.y) : null; water = G.mode === 'walk' && waterAhead(G.land, m); hud.life(save.food, save.mood); if (P.cops.units.length !== P.units) P.pins(); } if (mark && Math.hypot(mark.x - m.x, mark.z - m.z) < 7) { hud.say(`「${mark.name}」に着きました。`, 3); P.unmark(); }
      route -= dt; if (route < 0) { route = 1.6; const j = P.work.job, g = j ? goalOf(j) : mark; map.route = g && G.mode !== 'train' && G.land.streets ? G.land.streets.way.guide(G.ride || m, g, G.mode === 'car') : g && G.mode !== 'train' ? [[m.x, m.z], ...findRoute(G.land.roads, m.x, m.z, g.x, g.z, 900).slice(1, -1).map((n) => [n.x, n.z]), [g.x, g.z]] : null; }
      if (P.again && (P.again.t -= dt) < 0) P.again = null; gauge.step(dt); P.rooms.step(dt); P.kitchen.step(); P.bathing.walk(dt); P.ryokan.tidy(dt); { const t = clock.day * 24 + clock.hour, d = t - hours; hours = t; P.sns.step(dt, d > 0 && d < 30 ? d : 0); P.market.step(dt, d > 0 && d < 30 ? d : 0); if (d > 0 && d < 30) { const was = save.dev.batt, b = drain(save, d, (G.room && !P.store.id) || G.mode === 'car'); if (was > 15 && b <= 15) hud.say('電話の電池が、残り少なくなりました。家か車で充電できます。', 4); } } P.fish.step(dt); P.basket.step(dt); P.drift.step(dt); P.music.step(); P.ev.step(dt); P.work.step(dt); P.cops.step(G.still ? 0 : dt); P.heist.step(dt); P.raids.step(dt); P.fence.step(dt); P.pals.step(dt); P.fight.step(dt); P.toughs.step(G.still ? 0 : dt); P.cash.step(dt); P.stream.step(dt); P.watch.step(dt); P.fun.outside(dt); P.civic.walk(dt); P.bus.step(dt); P.street.step(dt); P.local.step(dt); P.station.step(G.still ? 0 : dt); P.atlas.step(dt); P.admin.step(dt); for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) later.splice(i, 1)[0].f();
    },
    draw(cars, D, see) { P.cash.draw((x, z) => see(x, z, 3)); P.cops.draw(cars, null, D, see); P.raids.draw(cars, D, see); P.local.draw(cars, D, see); beacon.begin(); P.work.draw(beacon); P.civic.draw(beacon); if (mark && !P.work.job) beacon.add(mark.x, 0.1, mark.z, 1.6, 34, 0xd8e6f4); for (const q of P.home.spots) if (!G.room && Math.hypot(q.x - G.me.x, q.z - G.me.z) < 90) beacon.add(q.x, 0.1, q.z, 0.8, 1.6, 0x4a9fe0); beacon.end(); }, people(people, D) { P.cops.people(people, D); P.fence.people(people, D); P.raids.people(people, D); P.bus.people(people, D); P.street.people(people, D); P.station.acc.people(people, D); P.admin.events.people(people, D); if (!G.room) P.fun.game?.people?.(people, D); P.rooms.people(people, D); }, panic() { (P.corner.on ? P.corner : P.store).panic(); },
    /** 画面を暗くして、場面を切り替える */
    fade(title, text, sec, f) { dialog.close(); veil.set(true, title, text); P.hold = sec; P.after = () => { f(); veil.set(false); }; },
    /** 少し待ってから */
    after2(t, f) { later.push({ t, f }); },
  }; let later = [], water = false, hours = clock.day * 24 + clock.hour; const act = (label, f) => ({ what: 'act', label, f });
  map.onPick = (x, z) => { const s = spotAt(G.land, x, z); map.toggle(false); P.mark(s, '地図の印'); P.after2(0.4, () => P.transit.offer(s)); };   // すぐ出すと、地図を押した指の click が、出たばかりのボタンに当たる
  P.transit = createTransit(X, P); P.tour = createTour(X, P);
  P.market = createMarket(X, P); P.fence = createFence(X, P); P.heist = createHeist(X, P); P.cops = createCrime(X, P); P.work = createWork(X, P); P.pals = createPals(X, P); P.fish = createFishing(X, P); P.basket = createBasket(X, P); P.drift = createDrifting(X, P); P.music = createMusic(X, P); P.cars = createGarage(X, P); P.ev = createEv(X, P); P.home = createHomeUi(X); P.rooms = createRooms(X); P.house = createHouse(X, P); P.kitchen = createKitchen(X, P); P.bathing = createBathing(X, P); P.ryokan = createRyokan(X, P); P.store = createStore(X, P); P.fun = createFun(X, P); P.civic = createCivic(X, P); P.bus = createBusRide(X, P); P.atlas = createAtlas(X, P); P.street = createStreet(X, P); P.local = createLocalLine(X, P); P.raids = createRaids(X, P); P.corner = createCorner(X, P); P.desk = createDesk(X, P); P.flight = createFlight(X, P); P.shop = createShopUi(X, P); P.sns = createSns(X, P); P.arms = createArsenal(X, P); P.fight = createFight(X, P); P.station = createStation(X, P); P.mug = createMug(X, P); P.toughs = createToughs(X, P); P.clips = X.clips; P.fans = createLiveFans(X, P); P.stream = createStream(X, P); { const on = P.sns.event; P.sns.event = (k, d) => { on(k); P.stream.event(k, d); }; } P.cash = createCash(X, P); P.watch = createWatch(X, P); P.admin = createAdmin({ ...X, phone }, P); setupPhone({ ...X, phone }, P); void eat; return P;
}
