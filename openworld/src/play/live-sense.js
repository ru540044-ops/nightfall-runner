// 配信中のようすを見る: 時間・天気・場所・乗り物・服・電池など。変わった時（雨が降りだした・着いた・ぶつけた など）は知らせる
import { placeOf } from '../core/place.js';
import { BRANDS } from '../world/shop/brands.js';
import { chicOf } from './goods.js';

const NEAR = 20, EAT = /izakaya|ramen|gyudon|sushi|yakiniku|takoyaki|curry|soba|chinese|bakery|cafe|diner|burger|pizza|taco|donut|deli|grill|italian|icecream/;
export function createSense(X, P, tell) {
  const { G, save, clock } = X, c = { d: {} }; let was = null, wait = 0, still = 0, run = 0, hops = 0, air = false, jam = 0, sky = '', place = '', stay = 0, shot = 0;
  const room = () => (!G.room ? '' : P.flight.on ? (P.flight.stage === 'cabin' || P.flight.stage === 'fly' ? 'plane' : 'airport') : P.store.id ? (BRANDS[P.store.id]?.rank === 'lux' ? 'lux' : 'store') : P.fun.on ? 'play' : P.ryokan.on ? 'inn' : P.corner.on ? (P.corner.kind === 'bank' ? 'bank' : EAT.test(P.corner.kind) ? 'eatery' : 'store') : P.civic.id ? 'civic' : 'home');
  const skyOf = () => (clock.snow || clock.w.snow > 0.25 ? 'snow' : clock.w.rain > 0.35 ? 'rain' : clock.weather === 'mist' ? 'mist' : clock.weather === 'cloudy' ? 'cloudy' : 'sunny');
  /** 今のようす。R = 今の配信 */
  function look(R) {
    const m = G.me, r = G.ride, E = P.admin.events, B = save.bags || [], spec = P.arms.spec, name = placeOf(G.land, m), km = r ? Math.hypot(r.vx, r.vz) * 3.6 : 0, robe = P.ryokan.robe(), v = Math.round(R.v);
    Object.assign(c, { us: G.land.id === 'us', hour: clock.hour, sky: skyOf(), place: name, room: room(), mode: G.mode === 'train' && G.train?.bus ? 'bus' : G.mode, car: r?.kind || '', kmh: km, high: !!r && r.y > 3, jam, auto: !!P.ev.auto, wreck: !!r && r.hp < 45, still, run, hops, seat: !!G.seat, crowd: G.crowd.list.filter((p) => !p.hidden && Math.hypot(p.x - m.x, p.z - m.z) < NEAR).length, batt: save.dev.batt, food: save.food, mood: save.mood, lv: Math.ceil(P.cops.level), heist: P.heist.inside, arm: spec ? (spec.gun ? 'gun' : 'club') : '', cash: P.cash.on, mask: P.heist.mask, robe: !!P.admin.robe(), yukata: !!robe, chic: chicOf(save), bags: B.length > 0, self: R.self, pal: !!P.pals.pal || !!P.fans.mate, fly: !!m.sky && m.y > 2, size: m.size || 1, ufo: !!E.ufo, festival: !!E.festival, parade: !!E.parade, fire: shot > 0, first: G.cam.first, job: !!P.work.job, yen: save.yen, v, t: R.t, basket: P.basket.on, fish: P.fish.on });
    Object.assign(c.d, { p: name.split('・').pop(), c: r ? r.model.name.split('・').pop() : '', k: Math.round(km), h: Math.floor(clock.hour) % 12 || 12, v: v.toLocaleString('ja-JP'), n: spec?.n || '', m: P.cash.on ? P.cash.name : '' }); return c;
  }
  return {
    look, sky: skyOf, /** 花火が上がった */ fire() { shot = 14; }, reset() { was = null; still = run = hops = jam = 0; sky = ''; place = ''; },
    step(dt) {
      const m = G.me, r = G.ride; if (G.mode === 'walk') { const v = m.speed || 0; still = v > 0.3 || m.act ? 0 : still + dt; run = v > 4 ? run + dt : 0; if (!m.on && air && m.vy > 1) hops++; air = m.on; } else still = run = 0; hops = Math.max(0, hops - dt * 0.25); shot -= dt; if (r) { const v = Math.hypot(r.vx, r.vz); jam = v < 2.6 && r.gas !== 0 ? jam + dt : Math.max(0, jam - dt * 2); } else jam = 0;
      if (r && was?.ride === r && was.hp - r.hp > 2.6) { tell('crash'); was.hp = r.hp; } if ((wait -= dt) > 0) return; wait = 0.5; const s = skyOf(), p = G.room ? '' : placeOf(G.land, m), n = { ride: r, hp: r?.hp ?? 0, crime: save.stats.crime || 0, lv: P.cops.level, wear: save.who + JSON.stringify(save.wear), jobs: save.stats.jobs || 0, fish: save.caught || 0, loot: save.heist?.cash || 0, inside: P.heist.inside };
      if (was) {
        if (sky && s !== sky && !G.room) tell(s === 'rain' ? 'rainstart' : s === 'snow' ? 'snowstart' : (sky === 'rain' || sky === 'snow') && s === 'sunny' ? 'sunback' : ''); if (p && p !== place) { if ((stay += 0.5) >= 2) { if (place && p !== G.land.name) tell('enter'); place = p; stay = 0; } } else stay = 0;
        if (r && !was.ride) tell(n.crime > was.crime ? 'steal' : 'ridein'); if (n.inside && !was.inside) tell('heist'); if (was.loot && !n.loot && n.lv <= 0) tell('got'); else if (was.lv > 0.6 && n.lv <= 0) tell('lost'); if (n.wear !== was.wear) tell('dress'); if (n.jobs > was.jobs) tell('job'); if (n.fish > was.fish) tell('fishon');
      } else place = p; sky = s; was = n;
    },
  };
}
