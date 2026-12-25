// 電気自動車で遊ぶ所: 電池・充電・自動運転・迎えに来る・レッカー車。決まりは battery.js、道は route-plan.js
import { edgeNear } from '../life/navi.js';
import { createPilot } from '../player/autopilot.js';
import { createPathline } from '../render/pathline.js';
import { createEvHud } from '../ui/evhud.js';
import { stations } from '../world/charge.js';
import { PLUG, TOW, charge, reach, use, warned } from './battery.js';
import { bayAt, freeBay, planTo, slot, wander } from './route-plan.js';
import * as real from '../world/real/pilot.js';
import { goalOf } from './jobs.js';

const WHY = { road: 'ここからは、自分で道に出られません。道の近くまで運転してください。', goal: 'そこへ行ける道が見つかりません。', dead: 'この先は行き止まりで、向きも変えられません。少し動かしてから使ってください。' }, km = (m) => (m < 950 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1) + ' km');
export function createEv(X, P) {
  const { G, save, hud, dialog, sound, clock, scene } = X, line = createPathline(scene), view = createEvHud(hud), env = { push: (p, r) => G.solids.push(p, r, 0.5, 1.4), may: null, free: null, blocked: null, cars: [], things: [], dirs: null, near: 1 }; let list = [], auto = null, plug = null, pick = null, tell = 0, owe = 0;
  const isEv = (r) => !!r?.model.ev, level = (r) => (r.own ? (r.own.batt ??= 100) : (r.batt ??= 45 + Math.random() * 50)), put = (r, v) => { const q = Math.max(0, Math.min(100, v)); if (r.own) r.own.batt = q; else r.batt = q; };
  const busy = (b) => G.rides.some((r) => Math.hypot(r.x - b.x, r.z - b.z) < 2.6), feed = () => { const T = G.traffic, R = G.land.streets || G.land.roads; env.may = T.may; env.free = T.free; env.blocked = G.crowd.onCross; env.cars = T.cars; env.things = G.things; env.dirs = R.dirs; env.near = R.near; return env; };
  /** 近い順の充電スタンド */
  const near = (x, z) => list.map((s) => ({ s, d: Math.hypot(s.x - x, s.z - z) })).sort((a, b) => a.d - b.d);
  /** 車 r を (x, z, yaw) に置くと、建物やほかの車に当たるか */
  const bump = (r) => { const m = r.model, y = r.y ?? 0.1, p = { x: 0, z: 0 }, N = G.rides.filter((o) => o !== r && Math.hypot(o.x - r.x, o.z - r.z) < 40), test = (pad) => (x, z, yaw) => { const w = m.W + pad, k = m.L / 2 - m.W, S = Math.sin(yaw), C = Math.cos(yaw); for (let i = -1; i <= 1; i++) { p.x = x + S * k * i; p.z = z + C * k * i; if (G.solids.push(p, w, y + 0.42, y + 1.3)) return true; for (const o of N) { const u = p.x - o.x, v = p.z - o.z, s = Math.sin(o.yaw), c = Math.cos(o.yaw); if (Math.abs(u * s + v * c) < o.model.L / 2 + w && Math.abs(u * c - v * s) < o.model.W + w) return true; } } return false; }; return [0.42, 0.15, -0.12].map(test).filter((f, i) => i === 2 || !f(r.x, r.z, r.yaw)); };
  /** 道を作って、運転をまかせる。to = { name, x, z } か { name, station } か { name, free: 1 } */
  function make(r, to) {
    if (G.land.streets) { if (to.free) return real.wander(G.land.streets, r); if (to.station && !(to.bay && !G.rides.some((o) => o !== r && Math.hypot(o.x - to.bay.x, o.z - to.bay.z) < 2.6)) && !(to.bay = freeBay(to.station, busy))) return 'full'; return real.planTo(G.land.streets, r, to.bay || to); }
    const R = G.land.roads, b = to.station && freeBay(to.station, busy); if (to.station && !b) return 'full'; let q = 'road'; for (const hit of bump(r)) { q = to.free ? wander(R, r, list, Math.random, hit) : planTo(R, r, list, b ? { bay: b } : to, hit); if (q !== 'road' && q !== 'dead') break; } return q;   // すき間を広くとる動きから順に試す
  }
  function begin(r, to) { const q = make(r, to); if (typeof q === 'string') { hud.say(q === 'full' ? 'その充電スタンドは、いま満車です。' : WHY[q], 4); return null; } return { r, to, pilot: createPilot(q.path, { legs: q.legs }), wait: 0 }; }
  /** 道から外れた・長く止まった時に、今の場所から道を作り直す */
  function again(A) { const q = make(A.r, A.to); if (typeof q === 'string') return false; G.traffic.free(A.pilot); A.pilot = createPilot(q.path, { legs: q.legs }); A.wait = 0; return true; }
  /** 1 こま進めて、運転の入力を返す。終わったら ev = 'done' | 'lost' */
  function run(A, dt) {
    const i = A.pilot.step(A.r, dt, feed()); A.ev = ''; if (A.pilot.done && !A.to.free) A.ev = 'done'; else if (A.pilot.lost || A.pilot.hold > 45 || (A.to.free && A.pilot.left < 60)) { A.wait -= dt; if (A.wait <= 0) { A.wait = 0.7; if (!again(A) && (A.pilot.lost || A.pilot.left < 4)) A.ev = 'lost'; } } return i;
  }
  const off = (t) => { if (!auto) return; G.traffic.free(auto.pilot); auto.r.turn = 0; auto = null; line.hide(); if (t) hud.say(t, 3); };
  const IDLE = { gas: 0, brake: 0, x: 0, hand: true }, DEAD = { gas: 0, brake: 0, x: 0, hand: false };
  const S = {
    get auto() { return auto; }, get plug() { return plug; }, get pick() { return pick; }, get list() { return list; }, level, isEv, near, line, busy,
    /** 国が変わった時 */
    lay() { list = stations(G.land.id); auto = plug = pick = null; line.hide(); }, pins: () => list.map((s) => ({ x: s.x, z: s.z, mark: '電', color: '#58f0a0' })),
    /** ボタンの文字 */
    label(r) { return auto ? 'とめる' : plug && plug.r === r ? '充電中' : level(r) <= 0 ? 'レッカー' : '自動運転'; },
    /** 運転席の入力を差しかえる（game.js が毎こま呼ぶ）。I = 自分の入力 */
    input(r, I, i, dt) {
      if (!isEv(r)) return i; const hand = Math.abs(I.x) > 0.3 || I.gas > 0 || I.brake > 0 || I.hand; if (I.take('auto')) S.press(r); if (auto && auto.r !== r) off();
      if (auto) { if (P.cops.level > 0) off('追われているので、自動運転を止めました。'); else if (hand && (auto.own = (auto.own || 0) + dt) > 0.12) off('自分の運転にもどりました。'); else { if (!hand) auto.own = 0; const A = auto, q = run(A, dt); r.turn = A.pilot.back ? 2 : A.pilot.turn; if (A.ev === 'lost') off('道から外れたので、自動運転を止めました。'); else if (A.ev === 'done') { auto = null; line.hide(); r.turn = 0; sound.blip(2); if (A.to.station) S.connect(r, true); else hud.say(`「${A.to.name}」に着きました。`, 3.5); } if (level(r) > 0) return q; } }
      if (plug && plug.r === r) { if (hand) S.unplug('充電を止めました。'); else return IDLE; } if (level(r) <= 0) { DEAD.x = i.x; DEAD.brake = r.v > 0.6 ? i.brake : 0; return DEAD; } return i;
    },
    /** 走った分だけ減らす */
    drain(r, dist, v) { if (!isEv(r) || dist <= 0) return; const a = level(r), b = a - use(r.model, dist, v); put(r, b); const w = warned(a, b); if (w) hud.say(`電池が、あと ${w} % です。${w > 5 ? '充電スタンドは、地図の「電」の印です。' : '早めに充電しましょう。'}`, 4.5); if (a > 0 && b <= 0) { off(); sound.blip(0); hud.say(`電池が切れました。「自動運転」のボタン（T）で、レッカー車を呼べます（${P.$(TOW)}）。`, 7); } },
    /** ボタン（T）を押した時 */
    press(r) {
      if (auto) return off('自動運転を止めました。'); const L = [], m = { x: r.x, z: r.z }, go = (to) => () => { dialog.close(); S.start(r, to); }; if (level(r) <= 0) { return dialog.show({ who: 'レッカー車', text: `いちばん近い充電スタンドまで、車を運びます。`, near: m, picks: [{ t: '呼ぶ', note: P.$(TOW), off: !P.can(TOW), f: () => { dialog.close(); S.tow(r); } }, { t: 'やめる' }] }); }
      const b = bayAt(list, r), [n] = near(r.x, r.z), j = P.work.job, g = j && goalOf(j), M = P.marked; if (b && level(r) < 99.5) L.push({ t: plug ? '充電を止める' : '充電する', note: `1 % ${P.$(40)}`, f: () => { dialog.close(); if (plug) S.unplug('充電を止めました。'); else S.connect(r); } });
      if (g) L.push({ t: '仕事の行き先まで', note: km(Math.hypot(g.x - r.x, g.z - r.z)), f: go({ name: '仕事の行き先', x: g.x, z: g.z }) }); if (M) L.push({ t: `「${M.name}」まで`, note: km(Math.hypot(M.x - r.x, M.z - r.z)), f: go({ name: M.name, x: M.x, z: M.z }) }); for (const h of P.home.spots.slice(0, 2)) L.push({ t: `${h.o.name}まで`, note: km(Math.hypot(h.x - r.x, h.z - r.z)), f: go({ name: h.o.name, x: h.x, z: h.z }) });
      if (n && !b) L.push({ t: 'いちばん近い充電スタンドまで', note: km(n.d), f: go({ name: n.s.name + ' の充電スタンド', station: near(r.x, r.z).find((q) => freeBay(q.s, busy))?.s || n.s }) }); L.push({ t: '道なりに走る', f: go({ name: '道なり', free: 1 }) }, { t: 'やめる' }); dialog.show({ who: '自動運転', text: `電池 ${Math.ceil(level(r))} %（あと約 ${reach(r.model, level(r)).toFixed(0)} km）${M ? '' : '　地図を開いて押すと、好きな所に印をつけられます。'}`, near: m, picks: L });
    },
    start(r, to, again = false) { if (P.cops.level > 0) return hud.say('警察に追われている間は、使えません。', 3); if (plug) S.unplug(); const Y = G.land.streets; if (Y && !again && make(r, to) === 'road') { const q = real.laneFrom(Y, r.x, r.z); if (q && Math.hypot(q.x - r.x, q.z - r.z) < 30) { X.veil.set(true, '自動運転', '車の向きを直しています'); P.hold = 1.1; P.after = () => { Object.assign(r, { x: q.x, z: q.z, yaw: q.yaw, vx: 0, vz: 0, v: 0 }); G.me.x = r.x; G.me.z = r.z; G.cam.snap(); P.wait = 1; S.start(r, to, true); }; return; } } const A = begin(r, to); if (!A) return; auto = A; auto.own = -0.4; sound.blip(1); hud.say(to.free ? '道なりに走ります。ハンドルにさわると、自分の運転にもどります。' : `「${to.name}」まで、自動で走ります。ハンドルにさわると、自分の運転にもどります。`, 4.5); },
    /** 充電を始める・止める */
    connect(r, arrived = false) { const b = bayAt(list, r, 2.4); if (!b) return hud.say('充電の場所に、車を止めてください。', 3); if (level(r) >= 99.5) return hud.say(arrived ? '着きました。電池は満タンです。' : '電池は満タンです。', 3); if (save.yen < 40) return hud.say('お金が足りません。', 3); plug = { r, x: r.x, z: r.z, paid: 0, from: level(r) }; r.vx = r.vz = 0; sound.blip(1); hud.say(`${arrived ? '着きました。' : ''}充電を始めます（1 % ${P.$(40)}）。車から降りて、待つこともできます。`, 4.5); },
    unplug(t) { if (!plug) return; const c = plug; plug = null; if (t) hud.say(`${t}　${P.$(Math.round(c.paid))}`, 3); X.keep(); },
    tow(r) { if (!P.pay(TOW)) return hud.say('お金が足りません。', 3); off(); if (!list.length) { put(r, 40); sound.blip(1); return hud.say('充電の車が来て、その場で 40 % まで充電しました。', 4); } const q = near(r.x, r.z).map((v) => [v.s, freeBay(v.s, busy)]).find((v) => v[1]); if (!q) return; X.veil.set(true, 'レッカー車', `${q[0].name} の充電スタンドまで`); P.hold = 2.8; P.after = () => { const b = q[1], m = G.me; clock.pass(0.5); [r.x, r.z] = slot(b, r.model); m.x = r.x; m.z = r.z; r.y = m.y = 0.2; r.yaw = b.yaw; r.vx = r.vz = r.v = 0; G.cam.snap(); P.wait = 1; S.connect(r); }; },
    /** 街に置いたままの、電池の切れた車を運ぶ（自分は乗らない） */
    haul(e) { const m = G.me, q = near(m.x, m.z).map((v) => [v.s, freeBay(v.s, busy)]).find((v) => v[1]); if (!q || !P.pay(TOW)) return hud.say(q ? 'お金が足りません。' : '空いている充電スタンドがありません。', 3); let r = P.cars.out(e); const b = q[1]; if (!r) { r = G.newRide({ ...e, x: b.x, y: 0.2, z: b.z, yaw: b.yaw, owned: true }); r.own = e; G.rides.push(r); } Object.assign(r, { y: 0.2, yaw: b.yaw, vx: 0, vz: 0, v: 0 }); [r.x, r.z] = slot(b, r.model); hud.say(`${q[0].name} の充電スタンドへ運びました。`, 4); S.connect(r); P.pins(); },
    /** 家で寝た後: 家の充電器で満タンになる */
    slept() { if (!save.plug || !P.house.data) return false; let n = 0; for (const e of save.owned) if (P.model(e.kind)?.ev && (e.batt ?? 100) < 99.5) { e.batt = 100; n++; } return n > 0; },
    fit() { if (save.plug) return; if (!P.pay(PLUG)) return hud.say('お金が足りません。', 3); save.plug = 1; hud.say('家に充電器がつきました。寝ている間に、電気自動車が満タンになります。', 5); X.keep(); },
    /** 迎えに来てもらう */
    summon(e) {
      const m = G.me, R = G.land.roads; if (G.mode !== 'walk' || m.y > 3 || G.room) return hud.say('道の近くで呼んでください。', 3); if ((e.batt ?? 100) < 1) return hud.say('電池が切れているので、来られません。', 3); if (P.cops.level > 0) return hud.say('警察に追われている間は、使えません。', 3); let r = P.cars.out(e), A = null; const to = { name: 'あなた', x: m.x, z: m.z }, far = r ? Math.hypot(r.x - m.x, r.z - m.z) : 1e9; if (far < 14) return hud.say('車は、すぐ近くにあります。', 3);
      if (r && far < 420) { const q = make(r, to); if (typeof q !== 'string' && q.path.len < 900) A = { r, to, pilot: createPilot(q.path, { legs: q.legs }), wait: 0 }; }
      for (let k = 0; !A && G.land.streets && k < 40; k++) { const p = real.laneAround(G.land.streets, m.x, m.z, 110, 200); if (!p || G.rides.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 7) || G.traffic.cars.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 9)) continue; const q = make({ model: P.model(e.kind), ...p }, to); if (typeof q === 'string' || q.path.len > 900) continue; if (r) G.rides.splice(G.rides.indexOf(r), 1); r = G.newRide({ ...e, x: p.x, y: 0.05, z: p.z, yaw: p.yaw, owned: true }); r.own = e; G.rides.push(r); A = { r, to, pilot: createPilot(q.path, { legs: q.legs }), wait: 0 }; }
      for (let k = 0; !A && !G.land.streets && k < 40; k++) { const a = Math.random() * 6.283, D = 130 + Math.random() * 60, g = edgeNear(R, m.x + Math.cos(a) * D, m.z + Math.sin(a) * D); if (!g || g.dist > 20) continue; const d = g.d + (Math.random() < 0.5 ? 2 : 0), p = R.point(d === g.d ? g.n : R.to(g.n, g.d), d, 1, d === g.d ? g.along : (g.d % 2 ? R.CZ : R.CX) - g.along); if (G.rides.some((o) => Math.hypot(o.x - p[0], o.z - p[1]) < 7) || G.traffic.cars.some((o) => Math.hypot(o.x - p[0], o.z - p[1]) < 9)) continue; const t = { model: P.model(e.kind), x: p[0], z: p[1], yaw: Math.atan2(R.dirs.DX[d], R.dirs.DZ[d]) }, q = make(t, to); if (typeof q === 'string' || q.path.len > 520) continue; if (r) G.rides.splice(G.rides.indexOf(r), 1); r = G.newRide({ ...e, x: t.x, y: 0.05, z: t.z, yaw: t.yaw, owned: true }); r.own = e; G.rides.push(r); A = { r, to, pilot: createPilot(q.path, { legs: q.legs }), wait: 0 }; }
      if (!A) return P.cars.call(e); if (pick) pick.r.vx = pick.r.vz = 0; pick = A; P.pins(); hud.say(`${r.model.name}が、ひとりで迎えに来ます。あと ${km(A.pilot.left)}。`, 4.5);
    },
    step(dt) {
      const r = G.mode === 'car' ? G.ride : null, ev = isEv(r); if (auto && auto.r !== r) off();
      if (plug) { const c = plug, q = c.r; if (!G.rides.includes(q) || Math.hypot(q.x - c.x, q.z - c.z) > 1.2) S.unplug(); else { const b = level(q), k = charge(b, dt, save.yen); put(q, b + k.up); c.paid += k.pay; owe += k.pay; if (owe >= 1) { const w = Math.floor(owe); save.yen = Math.max(0, save.yen - w); owe -= w; } if (level(q) >= 99.99) { put(q, 100); sound.blip(2); S.unplug('満タンになりました。'); } else if (save.yen < 40 && k.up <= 0.001) S.unplug('お金が足りないので、充電を止めました。'); } }
      if (pick) { const A = pick, q = A.r; if (G.ride === q || !G.rides.includes(q)) pick = null; else { const i = run(A, dt); G.drive(q, i, dt, G.traffic.cars, clock.w.wet); q.lights = G.lamps > 0.2 ? 1 : 0; q.turn = A.pilot.turn; const v = Math.hypot(q.vx, q.vz), a = level(q); put(q, Math.max(1, a - use(q.model, v * dt, v))); if (A.ev) { pick = null; q.vx = q.vz = q.v = 0; q.turn = 2; A.t = 0; if (A.ev === 'done' || Math.hypot(q.x - G.me.x, q.z - G.me.z) < 40) { sound.horn(); hud.say(`${q.model.name}が、迎えに来ました。`, 3.5); setTimeout(() => { if (G.ride !== q) q.turn = q.lights = 0; }, 4000); } else P.cars.call(q.own); P.pins(); } } }
      tell -= dt; if (tell > 0) return; tell = 0.12; const A = auto; view.set(ev ? level(r) : null, A ? `${A.pilot.back ? 'うしろに動きます' : A.pilot.wait === 'signal' ? '信号待ち' : '自動運転'}　${A.to.free ? '道なり' : `${A.to.name}　${km(A.pilot.left)}`}` : plug && plug.r === r ? `充電中　${P.$(Math.round(plug.paid))}` : '', A ? 'auto' : plug && plug.r === r ? 'charge' : ''); hud.onEv?.(ev ? S.label(r) : '');
      if (A) line.show(A.pilot.way, A.pilot.at, r.y + 0.07, A.pilot.back); else if (line.mesh.visible) line.hide();
    },
  }; return S;
}
