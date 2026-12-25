// 交番・警察署・郵便局・病院: 中に入る・道を聞く・落とし物・自首・手紙・小包の配達・診察・休む・お見舞い
import { CIVIC, civicDoors, civicOpen, nearCivic } from '../world/civic/sites.js';
import { CIVIC_ROOMS } from '../world/civic/plans.js';
import { CIVIC_TOYS } from '../world/civic/parts.js';
import { FUN } from '../world/fun/sites.js';
import { buildRoom } from '../world/home/build.js';
import { COST, LETTERS, checkup, half, mail, replies, rest, reward, walletYen } from './civic-rules.js';
import { UP } from './room.js';
import { spotAround } from './spots.js';

const nameOf = (d) => d.name || CIVIC[d.id].name, act = (label, f) => ({ what: 'act', label, f }), KOBAN = ['koban', 'police'], POST = ['post', 'uspost'], HOSP = ['hosp', 'ushosp'];
export function createCivic(X, P) {
  const { G, save, hud, dialog, clock, sound, gear } = X, R = P.rooms, D = () => save.civic; let doors = [], id = '', here = '', Q = null, at = null, folk = [], drop = null, held = 0, wait = 70; gear.use(CIVIC_TOYS);
  const talk = (text, picks, who = here || CIVIC[id]?.name || '') => dialog.show({ who, text, picks, near: { x: G.me.x, z: G.me.z } }), up = (n) => { save.mood = Math.min(100, save.mood + n); }, far = (d) => { const m = R.out || [G.me.x, 0, G.me.z], v = Math.hypot(d.x - m[0], d.z - m[2]); return v > 995 ? (v / 1000).toFixed(1) + ' km' : Math.round(v / 10) * 10 + ' m'; };
  const pay = (y, f) => (P.pay(y) ? (dialog.close(), f()) : talk('お金が足りないようです。', [{ t: 'わかった' }]));
  const S = {
    get doors() { return doors; }, get id() { return id; }, get plan() { return Q; }, get drop() { return drop; }, get held() { return held; },
    lay() { doors = civicDoors(G.land.id); drop = null; wait = 60; },
    pins: () => doors.filter((d) => CIVIC[d.id].n !== undefined).map((d) => ({ x: d.x, z: d.z, mark: KOBAN.includes(d.id) ? '交' : POST.includes(d.id) ? '郵' : HOSP.includes(d.id) ? '病' : '公', color: HOSP.includes(d.id) ? '#8ae0c8' : '#c9d6e8' })),
    /** いちばん近い建物の入口（r m より遠ければ null）。k = 'koban' | 'hosp' */ near1(k, x, z, r = G.land.real ? 2600 : 900) { const d = nearCivic(G.land.id, k === 'hosp' ? HOSP : KOBAN, x, z); return d && Math.hypot(d.x - x, d.z - z) < r ? d : null; },
    door(m) {
      if (m.y > 3) return null; if (drop && Math.hypot(drop.x - m.x, drop.z - m.z) < 1.7) return act('財布を拾う', S.pick); const d = doors.find((q) => CIVIC[q.id].room && Math.hypot(q.x - m.x, q.z - m.z) < 2.3); if (!d) return null; if (P.cops.level > 0) return KOBAN.includes(d.id) ? act('自首する', () => S.turnIn(d)) : null; return act(`${nameOf(d)}に入る`, () => S.enter(d));
    },
    enter(d) {
      const V = CIVIC[d.id], [a, b] = V.hours; if (P.cops.level > 0) return hud.say('警察に追われている間は、入れません。', 3); if (!civicOpen(d.id, clock.hour)) return hud.say(`${nameOf(d)}は閉まっています。（${a}:00〜${b}:00）`, 4); R.from([d.x, 0.2, d.z, d.yaw]); sound.bell(); P.fade(nameOf(d), V.en, 0.9, () => { S.open(d); hud.say(`「${V.hi}」`, 4); });
    },
    open(d, spot = null) {
      id = d.id; here = d.name || ''; Q = CIVIC_ROOMS[CIVIC[id].room]; const o = (at = [d.x - Q.door[0], UP, d.z - Q.door[1]]), cop = KOBAN.includes(id); folk = [...Q.staff.map((q) => [q, 0]), ...Q.guests.map((q) => [q, 1])].map(([[kind, x, z, yaw, top, low], g]) => { G.people.kind(kind); const clip = g ? 'idle2' : 'idle'; return { kind, x: o[0] + x, y: UP, z: o[2] + z, yaw, home: yaw, clip, t: x * 1.7 + z, fromT: 0, blend: 1, from: null, size: 1, skin: 1, top: g ? undefined : top, low: g ? undefined : low, hair: null, cap: !g && cop ? 1 : 0, role: g }; });
      R.open(buildRoom(Q, Q.tone, o, 'civ' + id), { x: d.x, z: d.z, view: Q.view, lit: 1, stand: 1.2, near: S.near, people: (people, D2) => { for (const p of folk) people.add(p, D2(p), p.from); }, step: S.step, leave: () => { id = here = ''; Q = at = null; folk = []; } }); if (spot) { const m = G.me; m.x = o[0] + spot[0]; m.y = UP; m.z = o[2] + spot[1]; m.vx = m.vz = m.speed = 0; m.yaw = spot[2]; G.cam.snap(); }
    },
    /** 気を失って運ばれた時: 病院のベッドのそばで目がさめる。近くに病院が無ければ false */
    wake() { const d = S.near1('hosp', G.me.x, G.me.z); if (!d) return false; R.from([d.x, 0.2, d.z, d.yaw]); S.open(d, [12, 2.6, 0]); return true; },
    near(m) { if (R.atDoor(m, 1)) return act('外に出る', () => P.fade('', '', 0.5, () => R.back())); let b = null, v = 1.5; for (const [k, x, z, t] of Q.spots) { const q = Math.hypot(at[0] + x - m.x, at[2] + z - m.z); if (q < v) { v = q; b = act(t, () => DO[k]()); } } return b; },
    step(dt) { const m = G.me; for (const p of folk) { p.t += dt; const a = !p.role && Math.hypot(m.x - p.x, m.z - p.z) < 3.4 ? Math.atan2(m.x - p.x, m.z - p.z) : p.home; let q = a - p.yaw; q -= Math.round(q / 6.28319) * 6.28319; p.yaw += q * Math.min(1, dt * 4); } },
    /** 街を歩いていると、たまに財布が落ちている */
    walk(dt) {
      if (G.room || G.mode !== 'walk') return; const m = G.me; if (drop) { if (Math.hypot(drop.x - m.x, drop.z - m.z) > 90) drop = null; return; } if (held || P.cops.level > 0 || (m.speed || 0) < 0.5 || (wait -= dt) > 0) return; wait = 260 + Math.random() * 200; const s = spotAround(G.land, Math.random, m.x, m.z, 16, 48), v = Math.hypot(s.x - m.x, s.z - m.z); if (v > 9 && v < 70) drop = { x: s.x, z: s.z, yen: walletYen(), yaw: Math.random() * 6 };
    },
    toys() { if (drop) gear.put('purse', 'purse', drop.x, 0.15, drop.z, 0, drop.yaw); }, draw(beacon) { if (drop && !G.room) beacon.add(drop.x, 0.1, drop.z, 0.35, 1.5, 0xe8c070); },
    pick() { const q = drop; talk(`だれかの財布が落ちています。中には、${P.$(q.yen)} 入っています。`, [{ t: '交番に届ける', f: () => { drop = null; held = q.yen; D().found++; const d = nearCivic(G.land.id, KOBAN, G.me.x, G.me.z); if (d) P.mark(d, nameOf(d)); } }, { t: 'お金をもらう', note: '＋' + P.$(q.yen), f: () => { drop = null; D().kept++; P.earn(q.yen, 'ひろったお金'); up(-14); save.stats.crime = (save.stats.crime || 0) + 1; if (P.cops.seen(G.me.x, G.me.z, 12) && Math.random() < 0.5) { hud.say('「それ、ほかの人の財布ですよね！？」 見られていました。', 4); P.cops.report(1, 6); } else hud.say('…心が、少し重くなりました。', 3.5); } }, { t: 'そのままにする', f: () => { drop = null; } }], '落とし物'); },
    turnIn(d) { dialog.show({ who: nameOf(d), text: '自首すると、罰金が半分になります。盗んだ物とお金は、返します。', near: { x: G.me.x, z: G.me.z }, picks: [{ t: '自首する', f: () => { dialog.close(); P.cops.turnIn(d); } }, { t: 'やめる' }] }); },
    /** 朝: 手紙の返事が届く */
    day() { for (const [f, t] of replies(save, clock.day)) { P.pals.up(f, 3); up(5); P.after2(5, () => hud.say(`${save.friends[f]?.name}から、返事が届きました。「${t}」`, 6)); } },
  };
  const way = () => { const me = R.out || [G.me.x, 0, G.me.z], a = G.land.air?.out, near = (l) => l.sort((p, q) => Math.hypot(p.x - me[0], p.z - me[2]) - Math.hypot(q.x - me[0], q.z - me[2]))[0], L = [...['hosp', 'post', 'hall', 'lib'].map((k) => near(doors.filter((d) => (d.id === k || d.id === 'us' + k) && d.id !== id))).filter(Boolean).map((d) => [nameOf(d), d]), ...[near(P.transit.stops().map((s) => ({ ...s })))].filter(Boolean).map((s) => [`${s.name}駅`.replace(/駅駅$/, '駅'), s]), ...P.fun.doors.map((d) => [d.name || FUN[d.id].name, d]), ...(a ? [[G.land.air.stop ? `空港行きの電車（${G.land.air.stop}）` : '空港', { x: a[0], z: a[2] }]] : [])]; talk('どちらまで行かれますか？ 地図に、印をつけますよ。', [...L.map(([n, d]) => ({ t: n, note: far(d), f: () => { dialog.close(); P.mark(d, n); } })), { t: 'やめる' }]); };
  const letter = (f) => talk(`${save.friends[f].name}に、手紙を書きます。`, [...LETTERS.map(([t, n, c]) => ({ t, note: P.$(COST[c]), f: () => pay(COST[c], () => { mail(save, f, clock.day); P.pals.up(f, n); up(4); G.me.play('bow', 1.2); hud.say('手紙を出しました。あした、返事が届くかもしれません。', 4); }) })), { t: 'やめる' }]);
  const write = () => { const L = Object.entries(save.friends).filter(([, f]) => f.name); if (!L.length) return talk('手紙を出せる友だちが、まだいません。街の人と話して、連絡先を交換しましょう。', [{ t: 'わかった' }]); talk('だれに書きますか？ 1 人に、1 日 1 通です。', [...L.slice(0, 12).map(([k, f]) => ({ t: f.name, note: D().mail[k] === clock.day ? 'きょうは出した' : P.pals.bond(f.v), off: D().mail[k] === clock.day, f: () => letter(k) })), { t: 'やめる' }]); };
  const see = () => talk('どうされましたか？', [{ t: '診察と手当て', note: P.$(COST.see), f: () => pay(COST.see, () => P.fade('診察中', 'しばらくお待ちください', 1.5, () => { P.fight.heal(); up(8); clock.pass(0.5); hud.say('手当てをしてもらいました。体が軽くなりました。', 4); })) }, { t: '健康診断', note: D().check === clock.day ? 'きょうは受けた' : P.$(COST.check), off: D().check === clock.day, f: () => pay(COST.check, () => P.fade('健康診断', '身長・体重・血圧・レントゲン…', 1.8, () => { D().check = clock.day; clock.pass(1); const c = checkup(save, P.fight.hp / 100); talk(`総合 ${c.grade}\n${c.lines.map(([a, b]) => `${a}：${b}`).join('\n')}`, [{ t: 'ありがとうございました' }], '健康診断の結果'); })) }, { t: 'やめる' }]);
  const DO = {
    map: way, write, exam: see,
    ask() {
      if (KOBAN.includes(id)) return talk(held ? '落とし物ですか。ありがとうございます！' : 'どうしましたか？', [...(held ? [{ t: '財布を届ける', f: () => { const y = reward(held); held = 0; dialog.close(); G.me.play('bow', 1.4); up(12); save.stats.kind = (save.stats.kind || 0) + 1; P.earn(y, '持ち主からのお礼'); talk('持ち主の方が、とても喜んでいました。お礼をあずかっています。いい事をしましたね。', [{ t: 'どういたしまして' }]); } }] : []), { t: '道を聞く', f: way }, { t: '街の様子を聞く', f: () => talk(tip(), [{ t: '気をつけます' }]) }, { t: 'やめる' }]);
      if (POST.includes(id)) return talk('ご用件を、どうぞ。', [{ t: '手紙を出す', f: write }, { t: '小包の配達を手伝う', note: '仕事', off: !!P.work.job, f: () => { const o = R.out; dialog.close(); P.fade('', '', 0.5, () => { R.back(); P.work.start('deliver', { x: o[0], z: o[2] }); }); } }, { t: 'やめる' }]); see();
    },
    rest: () => talk('空いているベッドで、2 時間ほど休めます。', [{ t: '休む', note: P.$(COST.bed), f: () => pay(COST.bed, () => P.fade('おやすみなさい', '', 1.8, () => { clock.pass(rest(save)); P.fight.heal(); hud.say('よく休みました。元気がもどりました。', 4); })) }, { t: 'やめる' }]),
    visit() { if (D().visit === clock.day) return talk('「また来てくれたの？ ありがとうね。」', [{ t: 'お大事に' }], '入院している人'); D().visit = clock.day; up(7); G.me.play('bow', 1.2); talk('「お見舞いに来てくれたの？ 話し相手がほしかったのよ。もうすぐ退院できるの。」', [{ t: 'お大事に' }], '入院している人'); },
  };
  const tip = () => { const h = clock.hour, us = G.land.base === 'us', L = [us ? '裏通りのギャングには、近づかない方がいいですよ。' : '夜の繁華街では、不良グループに気をつけてください。', '横断歩道では、車が止まってくれるのを待ちましょう。', '最近、ATM をねらった事件が増えています。', '落とし物を見つけたら、ここに持ってきてください。']; return h >= 19 || h < 5 ? L[0] : L[1 + ((clock.day + Math.floor(h)) % 3)]; };
  return S;
}
