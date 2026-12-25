// 管理者のコマンドを、ゲームに効かせる係
import { nameOfLand } from '../play/tour.js';
import { MODELS } from '../cars/models.js';
import { companyOf } from '../market/data.js';
import { HOMES, LOOKS } from '../play/data.js';
import { STOCK } from '../play/goods.js';
import { TOOLS } from '../play/heist-rules.js';
import { spotAt } from '../play/spots.js';

const stop = (t) => { throw new Error(t); };
export function createAct(X, P) {
  const { G, save, clock, veil } = X; let was = null; const yen = (y) => P.$(y);
  const free = () => { if (G.mode === 'fly' || P.flight.on || P.hold > 0) stop('今は使えません（飛行機に乗っている時など）'); };
  const move = (title, f) => { free(); P.fish.stop(); P.basket.stop(); if (P.corner.seat) P.corner.stand(); if (G.mode === 'car') G.exit(); if (G.mode === 'train') stop('電車から降りてから使ってください'); was = { land: G.land.id, at: G.room ? [...(G.room.out || G.land.start)] : [G.me.x, G.me.y + 0.1, G.me.z, G.me.yaw] }; veil.set(true, title, ''); P.hold = 0.7; P.after = () => { if (G.room) P.rooms.drop(); f(); P.wait = 1; }; };
  const areas = () => G.land.areas.filter((a) => a.name && (a.x1 - a.x0) * (a.z1 - a.z0) > 9000 && !/洋|川/.test(a.name));
  const A = {
    places: () => [...new Set([...areas().map((a) => a.name), ...(G.land.air ? [G.land.air.name] : [])])], carName: (k) => MODELS[k].name,
    hour(v) { if (clock.real) stop('「現実の時計に合わせる」を、設定で切ってください'); clock.hour = v % 24; return `${clock.text()} にしました`; }, weather(k, n) { clock.set(k, true); return `天気を「${n}」にしました`; }, days(n) { clock.addDays(n); return `${n} 日進めました（${clock.day} 日目）`; },
    warp(x, z, name = '') { const b = G.land.bounds, s = spotAt(G.land, Math.max(b.x0 + 60, Math.min(b.x1 - 60, x)), Math.max(b.z0 + 60, Math.min(b.z1 - 60, z))); move(name || '移動中', () => G.place([s.x, 0.2, s.z, 0])); return `${name || `(${Math.round(s.x)}, ${Math.round(s.z)})`} へ飛びます`; },
    go(t) { if (t === G.land.air?.name) return A.warp(G.land.air.out[0], G.land.air.out[2], t); const a = areas().find((q) => q.name === t) || areas().find((q) => q.name.includes(t)); if (!a) { const f = P.atlas.ui.find(t, '')[0]?.q; if (f) return A.warp(f.x, f.z, f.name); stop(`「${t}」は見つかりません`); } return A.warp((a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2, a.name); },
    back() { const w = was; if (!w || w.land !== G.land.id) stop('この街では、まだどこにも飛んでいません'); move('前の所へ', () => G.place(w.at)); return '前にいた所へ戻ります'; },
    home() { const h = P.home.spots[0]; if (!h) stop('この国に、まだ家がありません'); move(h.o.name, () => G.place([h.x, 0.2, h.z, 0])); return `${h.o.name} の前へ飛びます`; },
    land(id) { if (id === G.land.id) stop('もう、その国にいます'); free(); if (G.mode === 'train') stop('電車から降りてから使ってください'); was = null; P.tour.go(id); return `${nameOfLand(id)}へ飛びます`; },
    yen(v, set) { save.yen = set ? v : save.yen + v; X.sound.cash(); return `所持金 ${yen(save.yen)}`; }, stock(j, id) { if (id && !companyOf(id)) stop('その会社はありません'); P.market.shock(j, id); return `${id ? companyOf(id).name : '全部の会社'}の株を${j > 0 ? '上げました' : '下げました'}`; },
    car(k) { free(); if (G.mode !== 'walk' || G.me.y > 3 || G.room) stop('外に出て、車から降りて使ってください'); P.cars.spawn(k, k === 'royal' ? 0x09090c : undefined); X.sound.horn(); return `${MODELS[k].name}を、近くの道に出しました`; }, own(k) { const e = { kind: k, color: k === 'royal' ? 0x09090c : 0xeef0f0, old: false }; P.cars.list().push(e); if (G.mode === 'walk' && !G.room && G.me.y < 3) P.cars.call(e); return `${MODELS[k].name}が、自分の車になりました`; },
    clear() { P.cops.clear(); if (save.heist.cash || save.heist.lv) P.heist.safe(); return '手配を消しました'; }, wanted(n) { P.cops.clear(); P.cops.report(n, 0.2); return `手配レベル ${n}。逃げてください！`; }, safe(v) { P.cops.free = v; return v ? 'つかまらなくなりました' : 'もとに戻しました'; },
    tools() { for (const [k] of TOOLS) save.heist[k] = 1; save.heist.met = 1; P.pins(); return TOOLS.map((t) => t[1]).join('・') + ' をもらいました'; }, open() { save.heist.shut = {}; save.heist.bank = 0; return '全部の店と銀行に、入れるようになりました'; },
    fence() { if (clock.real) stop('「現実の時計に合わせる」を、設定で切ってください'); free(); save.heist.met = 1; if (clock.hour >= 5 && clock.hour < 20) clock.hour = 21; P.fence.step(0); const s = P.fence.spot; if (!s) stop('今夜は、近くに来ていません'); return A.warp(s.x, s.z, '盗難商の近く'); },
    full() { save.food = save.mood = 100; save.dev.batt = 100; return 'おなか・元気・電池が、いっぱいになりました'; }, coat(v) { save.coat = v ? 1 : 0; return v ? '階級の服を着ました' : 'ふつうの服に戻しました'; }, speed(v) { G.gain.run = G.me.boost = v; return `走る速さ ${v} 倍`; }, jump(v) { G.gain.hop = G.me.hop = Math.sqrt(v); return `ジャンプ ${v} 倍`; },
    closet() { for (const k of [...LOOKS.map((q) => q[0]), ...Object.keys(STOCK).filter((k) => STOCK[k].wear)]) if (!save.closet.includes(k)) save.closet.push(k); return `服が ${save.closet.length} 着になりました`; },
    house() { let n = 0; for (const h of HOMES) if (h.land === G.land.id && !h.rent && !save.homes.some((q) => q.id === h.id)) { save.homes.push({ id: h.id, left: 0 }); n++; } P.home.lay(); P.pins(); return n ? `家を ${n} 軒もらいました` : 'この国の家は、もう全部持っています'; }, friends() { const L = Object.values(save.friends); if (!L.length) stop('まだ友だちがいません'); for (const f of L) f.v = 100; return `${L.length} 人と、いちばん仲よくなりました`; },
    crowd(v) { G.gain.crowd = v; if (!v) G.crowd.list.splice(0, G.crowd.list.length, ...G.crowd.list.filter((p) => p.follow || p.tough || p.dead)); return `歩く人 ${v} 倍`; }, traffic(v) { G.gain.cars = v; if (!v) for (const c of [...G.traffic.cars]) G.traffic.remove(c); return `走る車 ${v} 倍`; },
  }; return A;
}
