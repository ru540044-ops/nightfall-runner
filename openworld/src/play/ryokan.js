// 旅館のまとめ役: 入る・帳場・ゆかた・部屋の食事・ふとん・朝ごはん・お客さんとの話。決まりは ryokan-rules.js、間取りは world/ryokan/
import { INN_SIGN } from '../world/jp/art.js';
import { buildRoom } from '../world/home/build.js';
import { COURSES, MORNING } from '../world/shop/dishes-ryokan.js';
import { INNS, innPlan } from '../world/ryokan/plans.js';
import { tintOf } from '../people/yukata.js';
import { WOMEN, nameOf } from '../life/talk.js';
import { UP } from './room.js';
import { HINT, MATE, OKAMI, guestLine, over, priceOf, roomOf } from './ryokan-rules.js';
import { add, eat } from './wallet.js';

const INK = [0.03, 0.024, 0.022];
export function createRyokan(X, P) {
  const { G, save, hud, dialog, clock, sound, prop } = X, R = P.rooms, act = (label, f) => ({ what: 'act', label, f }), mine = () => save.inn; let inn = null, Q = null, signs = [], folk = [], seat = null, meal = null, n = 0, away = 0; const robe = { who: '', top: null, low: null, hair: null, tier: '' };
  const play = (p, clip) => { if (p.clip === clip) return; p.from = p.clip; p.fromT = p.t; p.blend = 0; p.clip = clip; p.t = 0; }, staying = () => !!inn && mine().step && mine().k === inn.k, O = () => R.data.at, show = (who, text, picks, near = null, aside = false, close = null) => dialog.show({ who, text, picks, aside, close, near: near || { x: G.me.x, z: G.me.z } }), bye = { t: 'ありがとう' }, okami = () => folk.find((p) => p.tier === 'okami');
  const put = ([x, z, yaw]) => { const m = G.me, o = O(); m.x = o[0] + x; m.y = UP + 0.02; m.z = o[2] + z; m.vx = m.vz = m.vy = 0; m.speed = 0; m.yaw = yaw; G.cam.yaw = yaw + Math.PI; G.cam.pitch = -0.05; G.cam.snap(); };
  /** 人を並べる。友だちが一緒なら、部屋にいる */
  function people() {
    const o = O(), late = clock.hour > 22 || clock.hour < 6, L = Q.folk.filter((f, i) => i < 2 || !late || i === 2); folk = L.map(([tier, kind, x, z, yaw, clip, walk]) => { G.people.kind(kind); const c = tintOf(tier); return { kind, tier, x: o[0] + x, y: UP + (clip === 'seiza' ? 0.06 : 0), z: o[2] + z, yaw, home: yaw, clip, base: clip, t: x * 1.7 + z, fromT: 0, blend: 1, from: null, size: 1, skin: 1, top: c, low: c, hair: tier === 'okami' || tier === 'staff' ? INK : null, sit: clip === 'seiza', walk: walk ? [o[0] + walk, o[0] + x] : null, n: Math.floor(x * 3) }; });
    const f = staying() && mine().pal && save.friends[mine().pal]; if (f) { const [x, z, yaw] = Q.mate, c = tintOf(WOMEN.has(f.kind) ? 'yuD' : 'yuC'), bed = mine().step === 'ate'; G.people.kind(f.kind); folk.push({ kind: f.kind, tier: WOMEN.has(f.kind) ? 'yuD' : 'yuC', x: o[0] + (bed ? Q.porch2[0] - 0.9 : x), y: UP + (bed ? 0 : 0.06), z: o[2] + (bed ? 1.1 : z), yaw: bed ? Math.PI : yaw, home: bed ? Math.PI : yaw, clip: bed ? 'idle2' : 'seiza', base: bed ? 'idle2' : 'seiza', t: 0, fromT: 0, blend: 1, from: null, size: f.size || 1, skin: f.skin || 1, top: c, low: c, hair: f.hair, sit: !bed, mate: f, n: 0 }); }
  }
  /** 中を作る。at = 立つ所（無ければ玄関） */
  function build(at = null) {
    const mode = staying() ? roomOf(mine()) : ''; Q = innPlan(inn.k, mode, !!mine().pal && staying()); const o = [inn.x - Q.door[0], UP, inn.z - Q.door[1]], opt = { x: inn.x, z: inn.z, view: Q.view, eye: [inn.view[0], 5, inn.view[1]], stand: 1, near: S.near, people: S.people, step: S.step, leave: S.leave }; seat = null; meal = null; G.seat = null; G.me.act = null; prop.hide();
    if (G.room) { R.open(buildRoom(Q, Q.tone, o, 'inn' + inn.k), opt, false); put(at || [Q.door[0], Q.door[1] - 1, Q.door[2]]); } else { R.open(buildRoom(Q, Q.tone, o, 'inn' + inn.k), opt); if (at) put(at); } people();
  }
  const sitAt = (q, eye, pitch = -0.2) => { const m = G.me, o = O(); seat = q; G.seat = { eye }; m.play(eye < 1 ? 'seiza' : 'sit', 1e6); m.x = o[0] + q[0]; m.z = o[2] + q[1]; m.vx = m.vz = 0; m.speed = 0; m.yaw = q[2]; S.was = G.cam.first; G.cam.first = true; G.cam.yaw = q[2] + Math.PI; G.cam.pitch = pitch; G.cam.snap(); };
  const S = {
    get on() { return !!inn; }, get inn() { return inn; }, get folk() { return folk; }, get plan() { return Q; }, get seat() { return seat; }, get meal() { return meal; },
    /** 看板が変わった時 */
    signs(list) { signs = list; },
    door(m) { for (const s of signs) { const c = Math.cos(s[6]), q = Math.sin(s[6]), f = (m.x - s[1]) * q + (m.z - s[3]) * c, a = Math.abs((m.x - s[1]) * c - (m.z - s[3]) * q); if (a < 2.4 && f > -3.2 && f < 1.6 && m.y < 1.5) { const k = +s[0].slice(1) - INN_SIGN; return act(`${INNS[k].name}に入る`, () => S.enter({ k, x: s[1] - q * 1.5, z: s[3] - c * 1.5, yaw: s[6] })); } } return null; },
    enter(t) {
      if (P.cops.level > 0) return hud.say('警察に追われている間は、宿に入れません。', 3); const s = Math.sin(t.yaw), c = Math.cos(t.yaw); if (over(mine(), clock.day)) S.out(false); R.from([t.x + s * 2.6, 0.2, t.z + c * 2.6, t.yaw]); sound.bell();
      P.fade(INNS[t.k].name, mine().step && mine().k === t.k ? 'おかえりなさいませ' : 'いらっしゃいませ', 0.9, () => { inn = { ...t, view: [t.x - s * 27, t.z - c * 27] }; build(); hud.say(mine().step ? (staying() ? HINT[mine().step] : `今は「${INNS[mine().k].name}」に、お泊まり中です。`) : INNS[t.k].say, 4.5); });
    },
    exit() { if (staying() && (mine().step === 'done' || mine().step === 'slept')) return show('女将', 'お帰りですか？', [{ t: 'チェックアウトする', f: () => S.leaveInn() }, { t: '散歩に行く（またもどる）', f: S.stroll }, { t: 'もう少しいる' }]); S.stroll(); },
    stroll() { P.fade('', staying() ? '行ってらっしゃいませ' : '', 0.6, () => R.back()); },
    /** 宿を引きはらう。お土産つき */
    leaveInn() { P.fade('ありがとうございました', 'またのお越しを、お待ちしております', 1.2, () => { const f = mine().pal; R.back(); S.out(true); if (f) P.pals.up(f, 22); }); },
    out(gift) { save.inn = {}; robe.tier = ''; if (gift) { add(save, 'manju'); save.mood = 100; hud.say('お土産に「温泉まんじゅう」をもらいました。', 4); X.keep(); } },
    leave() { inn = Q = seat = meal = null; folk = []; prop.hide(); },
    near(m) {
      if (!Q) return null; if (seat) return meal ? null : act('立ち上がる', S.stand); if (R.atDoor(m, 1)) return act('外に出る', S.exit); const o = O(); let b = null, d = 1.25; for (const [a, x, z, t] of Q.spots) { const v = Math.hypot(o[0] + x - m.x, o[2] + z - m.z); if (v < d) { d = v; b = act(a === 'table' ? { in: '夕食をお願いする', slept: '朝ごはんをお願いする' }[mine().step] || t : t, () => DO[a]()); } } for (const p of folk) { const v = Math.hypot(p.x - m.x, p.z - m.z) + 0.25; if (v < Math.min(d, 1.7)) { d = v; b = act('話す', () => S.talk(p)); } } return b;
    },
    talk(p) { p.met = 1; const near = { x: p.x, z: p.z }; if (p.tier === 'okami') return DO.desk(); if (p.mate) return show(p.mate.name, MATE[p.n++ % MATE.length], [bye], near); if (p.tier === 'staff') return show('仲居さん', staying() ? HINT[mine().step] : 'いらっしゃいませ。帳場は、右の奥でございます。', [bye], near); show(nameOf({ kind: p.kind, seed: (p.n % 10) / 10 }, 'jp'), guestLine(clock.hour, p.n++), [bye], near); },
    stand() { if (!seat) return; const o = O(), m = G.me, [x, z] = seat; seat = null; meal = null; G.seat = null; m.act = null; prop.hide(); for (const [a, b] of [[0.2, 0.7], [0.9, 0.5], [-0.9, 0.5], [0, 1.1], [0.8, -0.3], [-0.8, -0.3]]) { const q = { x: o[0] + x + a, z: o[2] + z + b }; if (!G.solids.push(q, 0.28, UP + 0.45, UP + 1.6)) { m.x = q.x; m.z = q.z; break; } } G.cam.first = S.was; G.cam.snap(); },
    /** 部屋の食事。list = [名前, 説明, 形]… */
    dine(list, done) {
      sitAt(Q.seat, 0.86, -0.55); const o = O(), h = Q.host, k = okami(); if (k) Object.assign(k, { x: o[0] + h[0], z: o[2] + h[1], yaw: h[2], home: h[2], clip: 'seizaBow', base: 'seiza', sit: true, y: UP + 0.02, t: 0, hold: 2.6 }); meal = { list, i: 0, done }; S.course();
    },
    course() {
      const { list, i, done } = meal, c = list[i]; if (!c) { const f = done; S.stand(); return f(); } const o = O(), s = Q.seat, who = folk.find((p) => p.mate); prop.show(c[2], o[0] + s[3], UP + s[5], o[2] + s[4], 0); G.cam.yaw = s[2] + Math.PI; G.cam.pitch = -0.62; sound.blip(1);
      const next = () => { eat(save, { food: 30 * INNS[inn.k].good, mood: 10 * INNS[inn.k].good }); P.sns.event('eat', { f: '会席料理' }); if (who) P.pals.up(mine().pal, 5); meal.i++; meal.shot = 0; S.course(); }, open = () => show('女将', `${c[0]}でございます。\n${c[1]}`, [{ t: 'いただきます', f: next }, { t: '写真をとって、SNS にのせる', off: !!meal.shot || save.dev.batt <= 0, note: meal.shot ? 'のせました' : '', f: async () => { const M = meal; M.shot = 1; hud.say('写真をとっています…', 2); const url = await X.studio.ask({ k: 'food', dish: list.length > 1 ? ['sashimi', 'tempura', 'nabe'][M.i] : 'breakfast', seed: 0.4 }, true); if (url) P.sns.post({ small: url, place: INNS[mine().k ?? 0].name, kind: 'food', score: 72 }, `${c[0]}！ 旅館のごはん、最高です。 #温泉旅行`); if (meal === M) open(); } }], null, true, () => { if (meal && !dialog.open) P.after2(0.05, () => { if (meal && !dialog.open) open(); }); }); open();
    },
    step(dt) {
      const m = G.me; if (seat && !meal && !dialog.open && (X.I.jump || Math.hypot(X.I.x, X.I.y) > 0.75)) S.stand();
      for (const p of folk) { p.t += dt; if (p.blend < 1) p.blend = Math.min(1, p.blend + dt * 4); const d = Math.hypot(m.x - p.x, m.z - p.z), turn = (a, k = 4) => { let q = a - p.yaw; q -= Math.round(q / 6.28319) * 6.28319; p.yaw += q * Math.min(1, dt * k); }; if (p.hold > 0 && (p.hold -= dt) <= 0) play(p, p.base); if (p.walk) { if (d < 1.5) { play(p, 'idle2'); turn(Math.atan2(m.x - p.x, m.z - p.z)); continue; } const g = p.walk[0], s = Math.sign(g - p.x); if (Math.abs(g - p.x) < 0.2) p.walk.reverse(); play(p, 'stroll'); turn(s > 0 ? Math.PI / 2 : -Math.PI / 2, 6); p.x += s * 0.95 * dt; continue; } if (p.sit) continue; turn(d < 4 ? Math.atan2(m.x - p.x, m.z - p.z) : p.home); if (d < 3.4 && !p.met && (p.tier === 'okami' || p.tier === 'staff')) { p.met = 1; play(p, 'bow'); p.hold = 2; } }
    },
    people(people, D) { for (const p of folk) people.add(p, D(p), p.from); },
    /** 今着ているゆかた（階級の服・試着・覆面のない時） */
    robe() { if (!save.robe || !mine().step || G.trying || P.heist.mask) return null; const w = WOMEN.has(save.who); robe.tier = w ? 'yuB' : 'yuA'; robe.who = save.who; robe.top = robe.low = tintOf(robe.tier); robe.hair = save.wear.hair || null; return robe; },
    /** 毎こま: 期限が切れた宿を片づける */
    tidy(dt) { if ((away -= dt) > 0) return; away = 5; if (!inn && over(mine(), clock.day)) S.out(false); },
  };
  const checkIn = (two) => { const I = INNS[inn.k], yen = priceOf(I, two); if (!P.pay(yen)) return hud.say('お金が足りません。', 2.5); const pal = P.pals.pal?.pal || ''; save.inn = { k: inn.k, step: 'in', day: clock.day, pal: two ? pal : '' }; save.robe = 1; X.keep(); P.fade('お部屋へどうぞ', 'ゆかたに着替えました', 1.4, () => { build(Q.inRoom); hud.say(HINT.in, 6); }); };
  const DO = {
    desk() {
      const I = INNS[inn.k], k = okami(), near = k && { x: k.x, z: k.z }, gift = { t: 'みやげ物を見る', f: () => DO.gift() }; if (staying()) return show('女将', HINT[mine().step], [...(mine().step === 'slept' || mine().step === 'done' ? [{ t: 'チェックアウトする', f: S.leaveInn }] : []), gift, bye], near); const pal = P.pals.pal && save.friends[P.pals.pal.pal], busy = !!mine().step;
      show('女将', OKAMI[n++ % OKAMI.length], [{ t: '1 泊 2 食つき', note: P.$(I.stay), off: busy || !P.can(I.stay), f: () => checkIn(false) }, ...(pal ? [{ t: `${pal.name}と 2 人で泊まる`, note: P.$(I.stay * 2), off: busy || !P.can(I.stay * 2), f: () => checkIn(true) }] : []), { t: '日帰り入浴', note: P.$(I.day), off: !P.can(I.day), f: () => { if (P.bathing.shut()) return hud.say(P.bathing.shut(), 3.5); if (P.pay(I.day)) DO.bath(true); } }, gift, { t: 'やめておく' }], near);
    },
    gift: () => show('みやげ物', '温泉まんじゅうは、出来たてです。友だちへの贈り物にもどうぞ。', [['温泉まんじゅう', 900, 'manju'], ['こけし', 2800, 'kokeshi'], ['湯の花（入浴剤）', 1200, 'yunohana']].map(([t, yen, id]) => ({ t, note: P.$(yen), off: !P.can(yen), f: () => { if (P.pay(yen)) { add(save, id); hud.say(`${t}を買いました。`, 2.5); } } })).concat([{ t: 'やめる' }])),
    milk() { if (!P.pay(150)) return hud.say('お金が足りません。', 2.5); eat(save, { food: 8, mood: 12 }); G.me.play('talk', 1.4); hud.say('腰に手を当てて、ぐいっと一気に飲みました。うまい！', 3.5); }, rest() { save.mood = Math.min(100, save.mood + 6); hud.say('せんぷうきの風が、気持ちいいです。', 3); },
    bath(paid) { if (!paid && !staying()) return show('お風呂', '日帰り入浴は、帳場でお受けしています。', [{ t: `日帰り入浴（${P.$(INNS[inn.k].day)}）`, off: !P.can(INNS[inn.k].day), f: () => { if (P.bathing.shut()) return hud.say(P.bathing.shut(), 3.5); if (P.pay(INNS[inn.k].day)) DO.bath(true); } }, { t: 'やめる' }]); const t = { ...inn }, out = R.out; P.bathing.open('uchi', { x: t.x, z: t.z, view: t.view, k: t.k, begin() { inn = null; folk = []; prop.hide(); }, back() { inn = t; R.from(out); build(Q0(t.k).fromBath); } }); },
    veranda() { const f = folk.find((p) => p.mate); sitAt(Q.porch, 1.14, -0.02); save.mood = Math.min(100, save.mood + 8); hud.say(f ? `${f.mate.name}「${MATE[f.n++ % MATE.length]}」` : '庭をながめて、ぼんやりします。', 3.5); },
    table() { const st = mine().step; if (st === 'in') { const late = clock.hour > 16.9 || clock.hour < 3, go = () => S.dine(COURSES, () => { mine().step = 'ate'; X.keep(); P.fade('ごちそうさまでした', 'おふとんを敷いています', 1.4, () => { build(Q.inRoom); hud.say('お部屋に、おふとんを敷きました。', 4); }); }); if (late) return go(); return P.fade('夕方まで、のんびりしました', '', 1.4, () => { if (!clock.real) clock.hour = 18; go(); }); } if (st === 'slept') return S.dine([['朝ごはん', '焼き魚・玉子焼き・のり・ごはん・みそ汁です。', MORNING]], () => { mine().step = 'done'; X.keep(); hud.say(HINT.done, 4); }); sitAt(Q.seat, 0.86, -0.12); hud.say('お茶と、おまんじゅうで一服。', 3); eat(save, { food: 3, mood: 4 }); },
    futon: () => show('ふとん', 'ふかふかの、おふとんです。', [{ t: '朝まで寝る', f: () => { dialog.close(); mine().step = 'slept'; P.sleep(7, '朝になりました。よく眠れました'); P.after2(1.4, () => { if (inn) build(Q.inRoom); }); } }, { t: 'まだ起きている' }]),
    wear() { save.robe = save.robe ? 0 : 1; G.me.play('talk', 1); hud.say(save.robe ? 'ゆかたに着替えました。' : '自分の服に着替えました。', 2.5); },
  }, Q0 = (k) => innPlan(k, 'day'); return S;
}
