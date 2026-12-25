// 飛行機の旅の流れ: カウンター → 保安検査 → 搭乗口かラウンジ → 機内の席 → 離陸 → 食事・映画・睡眠 → 着陸
// お金は、カウンターで席を決めた時に払う。乗る前にやめたら全部もどる（途中でゲームを閉じた時も、次に開いた時にもどる）
import { routesOf } from '../core/routes.js';
import { buildRoom } from '../world/home/build.js';
import { AIR } from '../world/air/plans.js';
import { MINE, SEATS, buildCabin, trayOf } from '../world/air/cabin.js';
import { CLASSES, CLASS_IDS, createTrip, pad2 } from './air.js';
import { STOCK } from './goods.js';
import { UP } from './room.js';
import { add, eat } from './wallet.js';

const FREE = ['drop', 'sun', 'purse'], SKY = 2600;
export function createFlight(X, P) {
  const { G, save, dialog, hud, clock, sound, interior, prop } = X, R = P.rooms, TV = G.travel; let trip = null, stage = '', crew = [], pax = [], checked = false, h0 = 0, d0 = 0, miles = 0, dim = 1, dive = 0; const at = () => ({ x: G.me.x, z: G.me.z }), act = (label, f) => ({ what: 'act', label, f }), up = (n) => { save.mood = Math.max(0, Math.min(100, save.mood + n)); };
  const say = (who, text, picks) => dialog.show({ who, text, picks, near: at(), aside: !!G.seat }), man = ([kind, x, z, yaw = 0, top, low], o, sit) => { const k = kind === 'sit' || kind === 'phone' || kind === 'idle2' ? PAX[Math.floor(Math.abs(Math.sin(x * 7 + z * 3)) * PAX.length)] : kind; G.people.kind(k); return { kind: k, x: o[0] + x, y: UP + (sit && kind === 'sit' ? 0.02 : 0), z: o[2] + z, yaw, clip: kind === 'sit' || kind === 'phone' || kind === 'idle2' ? kind : 'idle', t: x * 1.7 + z, blend: 1, size: 1, skin: 1, top, low, hair: null }; };
  const land = () => G.land.air, eyeOf = () => { const [x, z] = land().run; if (land().stop) return { eye: [x, 9, z] }; const s = Math.sign(land().desk[1] - z); return { eye: [land().desk[0] + 34, 8, z + s * 96], face: s > 0 ? 3 : 1 }; };
  const F = {
    get on() { return !!trip; }, get stage() { return stage; }, get trip() { return trip; }, get plug() { return stage === 'fly'; },
    /** カウンター: 行き先を選ぶ */
    where() { say(land().name + ' 国際線カウンター', 'どちらへ行かれますか？', [...routesOf(G.land.id).map((o) => ({ t: o.name, note: o.hours, f: () => F.desk(o) })), { t: 'やめておく' }]); },
    /** 席を選ぶ。o = 便（routes.js） */
    desk(o = routesOf(G.land.id)[0]) {
      say(land().name + ' 国際線カウンター', `${land().stop ? `${land().stop}から電車で${land().name}へ行って、飛行機に乗ります。\n` : ''}${o.name}行き ${o.fly}、${o.hours}の空の旅です。お席は、どちらになさいますか？`, [...CLASS_IDS.map((k) => { const C = CLASSES[k]; return { t: C.name, note: P.$(C.yen), off: save.yen < C.yen, f: () => say(C.name, `${C.text}\n${C.perk}`, [{ t: 'この席にする', note: P.$(C.yen), f: () => { if (P.pay(C.yen)) { save.ticket = C.yen; F.gate(k, o); } } }, { t: 'ほかの席を見る', f: () => F.desk(o) }]) }; }), { t: 'ほかの行き先を見る', f: F.where }, { t: 'やめておく' }]);
    },
    /** 保安検査と搭乗口。ビジネスとファーストは、その後ラウンジへ行ける */
    gate(k, o = routesOf(G.land.id)[0]) { if (P.work.job) P.work.quit(); trip = createTrip(k, o.h); trip.way = o; checked = false; R.from([...land().out]); P.fade(land().ride || '出発', '保安検査へ お進みください', land().ride ? 1.8 : 1, () => hall('gate')); },
    near(m) {
      if (!trip) return null; const O = R.data.at, d = (p) => p && Math.hypot(O[0] + p[0] - m.x, O[2] + p[1] - m.z);
      if (stage === 'fly' || stage === 'cabin') { if (G.seat) return act(stage === 'fly' ? '機内のメニュー' : '出発する', stage === 'fly' ? F.menu : F.takeoff); const s = mine(); return Math.hypot(s[0] - m.x, s[1] - m.z) < 1.65 ? act(`自分の席（${trip.C.seat}）に座る`, F.sit) : null; }
      const Q = AIR[stage]; if (!Q) return null; if (d(Q.go) < 1.3) return checked ? act('飛行機に乗る', F.board) : null; if (d(Q.shop2) < 1.6) return act('免税店を見る', duty); if (d(Q.food) < 1.9) return act('料理を取る（無料）', () => { eat(save, { food: 45, mood: 8 }); G.me.play('talk', 1.5); hud.say('温かい料理と、焼きたてのパンをいただきました。', 3); }); if (d(Q.work) < 1.3) return act('机を使う', () => P.desk(false)); if (d(Q.shower) < 1.4) return act('シャワーをあびる', () => P.fade('シャワー', 'さっぱりします', 1.2, () => { up(16); clock.pass(0.4); hud.say('旅の前に、すっきりしました。', 2.5); }));
      if (stage === 'gate' && checked && trip.C.rank && d([18.8, 4.6]) < 2) return act('ラウンジに入る', () => P.fade('ラウンジ', '', 0.8, () => hall('lounge'))); if (R.atDoor(m, 1.1)) return stage === 'lounge' ? act('搭乗口にもどる', () => P.fade('', '', 0.6, () => hall('gate'))) : checked ? null : act('乗るのをやめて、外に出る', () => say('空港', '航空券のお金は、全部もどります。', [{ t: '外に出る', f: () => { save.yen += save.ticket; F.stop(); P.fade('', '', 0.5, () => R.back()); } }, { t: 'やっぱり乗る' }])); return null;
    },
    board() { P.fade('搭乗', `お席は ${trip.C.seat} です`, 1, () => { cabin(false); hud.say(`「ご搭乗ありがとうございます。お席は ${trip.C.seat}、${['後ろの、窓ぎわ', '後ろに進んで、左の窓ぎわ', '前の、左の個室'][trip.C.rank]}です。」`, 6); }); },
    sit() { const s = mine(); G.seat = { eye: 1.17 }; G.me.play('sit', 1e6); G.me.x = s[0]; G.me.z = s[1]; G.me.vx = G.me.vz = 0; G.me.speed = 0; G.cam.first = true; G.cam.yaw = 0.35; G.cam.pitch = -0.12; G.cam.snap(); hud.say(stage === 'fly' ? '席に着きました。' : 'シートベルトをしめて、出発を待ちます。窓も見られます。', 3.5); },
    takeoff() { P.fade('まもなく離陸します', 'シートベルトを お締めください', 1.2, () => { G.seat = null; R.drop(); stage = 'air'; TV.start(trip.way); }); },
    /** 空の上に着いた（外から見る離陸の後） */
    cruise() { if (!trip) return false; h0 = clock.hour; d0 = clock.day; miles = dive = 0; G.mode = 'walk'; hud.mode('walk'); cabin(true); F.sit(); X.veil.set(false); hud.say('ポーン。シートベルト着用のサインが消えました。', 4); sound.chime(); return true; },
    menu() {
      prop.hide(); const T = trip, L = T.menu, o = T.way; if (T.done) return F.descend();
      say(`${o.fly}　${o.name}行き`, `着陸まで、あと ${pad2(T.left)}です。`, [...(L ? [{ t: T.served ? '着陸前の食事をする' : '食事をする', note: '1 時間', f: () => say('お食事', T.served ? 'お目覚めですか？ 軽いお食事はいかがですか。' : '本日のメニューは、こちらです。', L.map((q, i) => ({ t: q[0], f: () => meal(q, i) }))) }] : []), { t: '映画を見る', note: '2 時間', f: () => P.fade('映画', ['砂漠を走る車の映画です', '海の上の、恋の話です', '宇宙で道に迷う話です'][Math.floor(Math.random() * 3)], 1.4, () => { T.film(); up(T.C.film); pass('いい映画でした。'); }) }, { t: T.C.rank ? 'ベッドにして眠る' : '席を少し倒して眠る', note: `${T.C.sleep} 時間`, f: () => { dim = 0; P.fade('おやすみなさい', ['ひざに毛布をかけて…', '席がたいらになって、足がのばせます', '寝まきに着がえて、ふかふかのベッドへ'][T.C.rank], 2, () => { T.sleep(); dim = 1; pass(['首が少し痛いですが、眠れました。', 'よく眠れました。', '家のベッドより、よく眠れました。'][T.C.rank]); }); } }, { t: '仕事をする', f: () => { const a = clock.hour; P.desk(false, () => { T.spend((clock.hour - a + 24) % 24); pass(''); }); } }, { t: '窓の外をながめる', note: '1 時間', f: () => { dialog.close(); T.spend(1); up(4); G.cam.yaw = 1.35; G.cam.pitch = -0.1; pass('雲の海が、どこまでも続いています。'); } }, { t: '席を立つ', f: () => { dialog.close(); stand(); } }, { t: '着陸まで休む', f: () => P.fade('', '', 1, () => { T.spend(T.left); F.descend(); }) }]);
    },
    descend() { P.fade('まもなく着陸します', 'シートベルトを お締めください', 1.4, () => { prop.hide(); G.seat = null; clock.hour = h0; R.drop(); stage = 'air'; X.veil.set(true, 'まもなく着陸します', ''); TV.cross(trip.way); }); dive = 1; },
    /** 着いた時 */
    arrive() { const T = trip, n = T.arrive(); trip = null; P.sns.event('arrive'); P.market.event('fly', 0.01); stage = ''; save.ticket = 0; up(n); save.food = Math.max(6, save.food - (T.served ? 6 : 34)); save.stats.fly = (save.stats.fly || 0) + 1; return n < -20 ? '長い時間すわっていたので、体が重いです。少し休みましょう。' : n < -4 ? '少し疲れましたが、元気に着きました。' : 'ぐっすり眠れて、すっきり着きました。'; },
    stop() { trip = null; stage = ''; save.ticket = 0; crew = []; pax = []; G.seat = null; prop.hide(); },
    people(people, D) { for (const p of crew) people.add(p, D(p), p.from); for (const p of pax) people.add(p, D(p)); },
    step(dt) {
      if (!trip || !G.room) return; for (const p of pax) p.t += dt; const m = G.me; if (stage === 'gate' && !checked && m.z < R.data.at[2] + AIR.gate.line - 0.4) { checked = true; sound.blip(1); hud.say(trip.C.rank ? '保安検査を通りました。右の壁の「ラウンジ」も使えます。' : '保安検査を通りました。奥の搭乗口へ、どうぞ。', 5); }
      for (const p of crew) { p.t += dt; if (!p.walk) continue; const d = Math.hypot(m.x - p.x, m.z - p.z) < 1.1 && !G.seat, z1 = R.data.at[2]; if (d) { p.clip = 'idle'; continue; } p.clip = 'walk'; p.yaw = p.dir > 0 ? 0 : Math.PI; p.z += p.dir * dt * 0.75; if (p.z > z1 + 28.8) p.dir = -1; if (p.z < z1 + 10.4) p.dir = 1; }
      if (stage === 'fly') { miles += dt * 60; interior.fly(miles); trip.spend(dt / 120); if (!dive && !dialog.open && !(P.hold > 0) && trip.done) F.descend(); }
    }, get lit() { return stage === 'fly' ? (clock.hour < 6 || clock.hour > 19 ? 0.55 : 0.85) * dim : 1; },
  }, PAX = ['tee', 'casual', 'jacket', 'manA', 'sporty', 'ladyB', 'elder', 'ladyA', 'suit', 'ladyC'];
  const mine = () => { const s = SEATS[trip.cls][MINE[trip.cls]], O = R.data.at; return [O[0] + s[0], O[2] + s[1]]; };
  const stand = () => { const O = R.data.at, s = SEATS[trip.cls][MINE[trip.cls]]; prop.hide(); G.seat = null; G.me.act = null; G.me.x = O[0] + 1.72; G.me.z = O[2] + s[1] + (trip.cls === 'first' ? 0.1 : 0); G.cam.snap(); };
  /** 時間がたった後: 窓の外の時刻も進める */
  const pass = (text) => { const T = trip; clock.hour = h0 + T.hours * T.k; if (clock.day !== d0) clock.addDays(d0 - clock.day); interior.again(); if (text) hud.say(`${text}　着陸まで あと ${pad2(T.left)}`, 4); };
  const meal = (q, i) => P.fade('お食事', q[0], 1.2, () => { const s = mine(), y = UP + 0.76; prop.show((K) => trayOf(K, trip.cls, i % 2), s[0], y, s[1] - 0.44); trip.eat(); eat(save, { food: q[1], mood: q[2] }); G.cam.yaw = 0; G.cam.pitch = -0.62; pass(q[3]); });
  const duty = () => say('免税店', '税金の分、街の店より 1 割安くなっています。', [...FREE.map((k) => ({ t: STOCK[k].n, note: P.$(STOCK[k].yen * 0.9), off: save.yen < STOCK[k].yen * 0.9, f: () => { if (P.pay(Math.round(STOCK[k].yen * 0.9))) { add(save, k); save.bags = [...save.bags.filter((b) => b !== 3), 3].slice(-2); hud.say(`${STOCK[k].n}を買いました。`, 3); } } })), { t: 'やめる' }]);
  /** 待つ場所の部屋を作る */
  function hall(k) { const Q = AIR[k], a = land(), o = [a.desk[0] - Q.door[0], UP, a.desk[1] - Q.door[1]], E = eyeOf(); if (G.room) R.drop(); stage = k; crew = Q.staff.map((q) => man(q, o)); pax = Q.guests.map((q) => man(q, o, 1)); R.open(buildRoom(Q, Q.tone, o, k), { x: a.desk[0], z: a.desk[1], eye: E.eye, face: E.face, lit: 1, stand: k === 'gate' ? 1.2 : 1.6, near: F.near, people: F.people, step: F.step }); }
  /** 機内。sky = 空の上 */
  function cabin(sky) {
    const a = land(), o = [a.desk[0] - 2.7, UP, a.desk[1] - 15], h = buildCabin(o, trip.cls), own = MINE[trip.cls], [rx, rz] = a.run; stage = sky ? 'fly' : 'cabin'; if (G.room) R.drop(); pax = []; const seat = (list, cls, p, y) => list.forEach(([x, z], i) => { if (cls === trip.cls && i === own) return; if (Math.abs(Math.sin(i * 12.9 + cls.length * 7)) < p && Math.abs(z - SEATS[trip.cls][own][1]) < 9) pax.push(man(['sit', x, z - 0.02 + (cls === 'first' ? 0.24 : 0), Math.PI], [o[0], o[1], o[2]], 1)); void y; }); seat(SEATS.eco, 'eco', 0.62); seat(SEATS.biz, 'biz', 0.6); seat(SEATS.first, 'first', 0.4); { const s = SEATS[trip.cls][own], d = (p) => Math.hypot(p.x - o[0] - s[0], p.z - o[2] - s[1]); pax.sort((a, b) => d(a) - d(b)).splice(X.tier.id === 'low' ? 12 : 26); }
    crew = [man(['office', 1.72, 10.2, 0, [0.03, 0.05, 0.14], [0.03, 0.05, 0.14]], o), man(['suit', 3.66, 26, 0, [0.03, 0.05, 0.14], [0.02, 0.02, 0.03]], o)]; for (const c of crew) { c.walk = sky; c.dir = 1; } if (!sky) { crew[0].x = o[0] + 2.7; crew[0].z = o[2] + 8.9; crew[0].yaw = -Math.PI / 2; }
    R.open(h, { x: rx, z: rz, eye: sky ? [rx, SKY, rz] : [rx - 120, 6, rz + Math.sign(a.desk[1] - rz) * 74], sky, get lit() { return F.lit; }, first: 1, near: F.near, people: F.people, step: F.step }); G.me.r = 0.2;
  }
  if (save.ticket) { save.yen += save.ticket; save.ticket = 0; } TV.onUp = F.cruise; TV.onLost = () => { save.yen += save.ticket; F.stop(); }; TV.onArrive = () => (trip ? F.arrive() : ''); return F;
}
