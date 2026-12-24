// 強盗の流れ: おどす → かばんに入れる → 通報 → 逃げる。逃げ切るとお金が自分の物になり、つかまると取り上げられる
import { STOCK } from './goods.js';
import { ID_OF, share } from './raids/table.js';
import { LEVEL, BANK_DAYS, SIEGE, alarmIn, bagRoom, bankTake, goodOf, hotCount, placeKey, pocket, seize, shutFor, shutText, tillTake } from './heist-rules.js';

const pad = (v) => Math.max(0, Math.ceil(v));
export function createHeist(X, P) {
  const { G, save, hud, dialog, gauge, sound, clock } = X, H = () => save.heist, act = (label, f) => ({ what: 'act', label, f }); let on = null, left = 0, goal = '', cool = false, taken = new Set();
  const E = (k) => P.raids.edge(ID_OF[k] || k), near = () => ({ x: G.me.x, z: G.me.z }), beat = (k) => sound.blip(k ? 1 : 0), show = (t) => { if (t !== goal) { goal = t; hud.goal(t); } };
  const S = {
    /** 強盗の途中か（店の中） */
    get on() { return on; }, get inside() { return !!on && !!G.room; }, get mask() { return !!(on || H().cash) && !!H().mask && (P.cops.level > 0 || !!on); }, get loaded() { return !!(H().cash || (hotCount(H()) && P.cops.level > 0)); },
    key: (t) => placeKey(G.land.id, t.x, t.z), shut: (t) => shutText(H(), S.key(t), clock.day),
    /** kind = 'shop' | 'lux' | 'day' | 'night'、t = 店 { kind, x, z }、who = 店の人 */
    ask(kind, t, who) {
      const h = H(); if (kind === 'day' && h.bank > clock.day) return dialog.show({ who, text: '警備員が、こちらをじっと見ています。今は、やめておきましょう。', near: near(), picks: [{ t: '離れる' }] });
      const gun = P.arms.owns ? '銃があるので、おどしが通りやすいです。' : '', warn = gun + (h.mask ? '覆面をして、やります。' : '覆面がないので、顔を覚えられます。'), what = { shop: 'レジのお金をねらいます。', lux: '警報が鳴るまでに、棚の商品をかばんに入れます。', day: '窓口のお金をねらいます。警察がたくさん来ます。' }[kind];
      dialog.show({ who: '強盗', text: `${what}\n${warn} つかまると、盗んだ物は全部取り上げられます。`, near: near(), picks: [{ t: 'やる', f: () => S.start(kind, t, who) }, { t: 'やめる' }] });
    },
    start(kind, t, who = '店の人') {
      if (P.work.job) P.work.quit(); dialog.close(); P.raids.use(ID_OF[kind]); on = { kind, t, who, stage: 'threat' }; taken = new Set(); P.panic(true); G.me.play('aim', 60); hud.say(`「${kind === 'day' ? '全員、手を上げて！' : '手を上げて！'}」`, 2.5); const of = kind === 'day' ? 4 : 3;
      gauge.start({ title: kind === 'lux' ? 'おちついて、店の人を下がらせる' : 'レジを開けさせる', times: of, wide: (P.arms.owns ? 0.36 : 0.28) + E(kind).wide, speed: kind === 'day' ? 1.05 : 0.85, beat, done: (n) => { G.me.act = null; if (!on) return; const wait = alarmIn(n, of) + E(kind).late; P.cops.report(LEVEL[kind], wait); left = wait; if (kind === 'lux') { on.stage = 'grab'; hud.say(`警報まで、あと ${wait} 秒！ 商品の前で押すと、かばんに入ります。`, 4.5); } else S.cash(kind === 'day' ? bankTake(false, n) : tillTake(t.kind, n)); } });
    },
    /** お金をかばんに入れる */
    cash(v) { on.stage = 'run'; v = S.take(on.kind, v); hud.say(`${P.$(v)} をかばんに入れました。外へ出て、逃げましょう！`, 5); },
    /** 盗んだ現金を、かばんに足す（仲間の取り分を引く）。戻り値 = 自分の分 */
    take(kind, v) { const h = H(); v = share(v, E(kind).cut); h.cash += v; h.lv = Math.max(h.lv, LEVEL[kind]); if (on) S.close(); else { save.stats.crime = (save.stats.crime || 0) + 1; P.raids.done(kind); } sound.cash(); return v; },
    close() { if (on.shut) return; on.shut = 1; const h = H(); P.raids.done(ID_OF[on.kind] || on.kind); if (!on.t.shop && !ID_OF[on.kind]) { save.stats.crime = (save.stats.crime || 0) + 1; return; } shutFor(h, S.key(on.t), clock.day, !!h.mask); if (on.kind === 'day' || on.kind === 'night') h.bank = clock.day + BANK_DAYS; save.stats.crime = (save.stats.crime || 0) + 1; const k = on.kind, M = P.market; if (k === 'day' || k === 'night') M.event('bank', -0.08, '支店が強盗にあい、不安の声'); else if (k === 'lux' || k === 'sneak') M.event(on.t.kind, -0.05, '街の店が強盗にあう'); else M.event(on.t.kind === 'mart' ? 'mart' : 'shop', -0.015); },
    /** 新しい強盗（raids/）で、部屋に入った。警報が鳴るまでは、だれも来ない */
    raid(kind, t) { P.raids.use(kind); on = { kind, t, who: '', stage: 'grab', quiet: 1 }; left = 0; taken = new Set(); }, note(t) { if (on?.quiet) on.note = t; },
    /** 見つかった。sec 秒後に、警察が来る */
    alarm(sec) { if (!on?.quiet) return; on.quiet = 0; S.close(); left = sec + E(on.kind).late; P.cops.report(LEVEL[on.kind], left); sound.blip(0); },
    /** 高級店: 目の前の商品。how = 言葉（額を外す など） */
    grab(k, at, how, got) {
      const id = k + at, h = H(); if (taken.has(id)) return null; if (hotCount(h) >= bagRoom(h)) return act('かばんが、いっぱいです', () => hud.say('もう入りません。外へ逃げましょう！', 2.5));
      return act(`${goodOf(k).n}を盗む`, () => { if (gauge.open) return; G.me.play('aim', 1.2); gauge.start({ title: how || (h.bar ? 'バールで開ける' : 'ケースを開ける'), times: 1, wide: (h.bar ? 0.5 : 0.26) + E(on.kind).wide, speed: 1, rest: 0.16, beat, done: (n) => { if (!on) return; if (!n) return hud.say('開きません！', 1.2); taken.add(id); S.close(); h.hot[k] = (h.hot[k] || 0) + 1; h.lv = Math.max(h.lv, LEVEL[on.kind]); sound.cash(); got?.(); hud.say(`かばんに入れました。（${hotCount(h)} / ${bagRoom(h)}）`, 1.6); } }); });
    },
    /** 夜の銀行の裏口 */
    door(t) { const h = H(); if (t.kind !== 'bank' || (clock.hour >= 9 && clock.hour < 18) || !h.pick) return null; return act('銀行の裏口を開ける', () => { if (P.cops.level > 0) return hud.say('警察がいる間は、無理です。', 3); if (h.bank > clock.day) return hud.say(`銀行の見張りが、きびしくなっています。あと ${h.bank - clock.day} 日待ちましょう。`, 4); if (S.shut(t)) return hud.say(S.shut(t), 3); P.corner.enter(t, true); }); },
    vault(t) {
      const h = H(); if (!P.corner.night) return dialog.show({ who: '銀行員', text: 'お客様、そちらは金庫室です。中には入れません。', near: near(), picks: [{ t: '離れる' }] }); if (h.bank > clock.day) return hud.say('金庫は、もう空です。朝になる前に出ましょう。', 3);
      P.raids.use('bank'); on = { kind: 'night', t, who: '', stage: 'threat' }; G.me.play('aim', 60); gauge.start({ title: '番号を合わせる', times: 5, wide: 0.2 + E('night').wide, speed: 0.75, beat, done: (n) => { G.me.act = null; if (!on) return; const v = bankTake(true, n); if (n < 5) { left = (n < 3 ? 6 : 14) + E('night').late; P.cops.report(LEVEL.night, left); hud.say(n < 3 ? '警報が鳴りました！ 逃げましょう！' : '開きました！ でも、警報も鳴っています！', 4); } else hud.say('音もなく、開きました。だれも気づいていません。', 4); if (v) { P.corner.gold(); S.cash(v); } else { on.stage = 'run'; S.close(); } } });
    },
    /** 部屋から出た */
    /** 店で騒いだ: 次の日まで入れない */ ban(t) { if (t) H().shut[S.key(t)] = [clock.day + 1, 2]; },
    out() { if (!on) return; const quiet = P.cops.level <= 0, got = H().cash || H().lv; on = null; gauge.stop(); G.me.act = null; show(''); if (got) P.raids.ride(); else if (quiet) P.raids.undo(); if (quiet && got) S.safe(); },
    /** 逃げ切った */
    safe() { const h = H(); cool = false; P.raids.over(); show(''); const c = pocket(save); if (c) { sound.cash(); hud.say(`盗んだ ${P.$(c)} が、あなたの物になりました。`, 5); } P.fence.meet(); if (hotCount(h)) hud.say(`盗品が ${hotCount(h)} 点あります。夜、盗難商に売れます。`, 5); },
    /** つかまった */
    caught() { cool = false; P.raids.over(true); on = null; show(''); G.me.act = null; return seize(H()); },
    /** 前に遊んだ時、逃げている途中だった */
    resume() { const h = H(); if (h.cash || h.lv) { P.cops.report(Math.max(1, h.lv), 6); hud.say('まだ、警察に追われています！', 4); } },
    /** 追われている時に、見えない所で着替える */
    dress() {
      if (cool || G.room || P.cops.level < 1 || P.cops.calm < 1.6 || G.parked.some((p) => Math.hypot(p.x - G.me.x, p.z - G.me.z) < 4)) return null;
      return act('服を着替えて、まぎれる', () => { cool = true; P.fade('着替えています', '', 0.8, async () => { const other = save.closet.filter((k) => k !== save.who && !STOCK[k]); if (other.length) { const k = other[Math.floor(Math.random() * other.length)]; await G.people.kind(k); save.who = k; save.wear.top = null; } else save.wear.top = [[0.02, 0.03, 0.06], [0.3, 0.04, 0.05], [0.42, 0.4, 0.36]][Math.floor(Math.random() * 3)]; save.wear.set = ''; P.cops.fade(9); hud.say('警察が、あなたを見失いかけています。', 3); }); });
    },
    step(dt) {
      if (!on) { if (H().cash && P.cops.level >= 1) show(`逃走中　かばんの中 ${P.$(H().cash)}`); else if (goal && !P.cops.level) show(''); return; }
      if (on.stage === 'threat') return; if (P.cops.level <= 0) return void (on.quiet && show(on.note || 'しのびこみ中　気づかれていません')); left -= dt; if (left > 0) return show(`強盗　警報まで あと ${pad(left)} 秒`); const siege = SIEGE + left; if (siege <= 0) { const k0 = on.kind; on = null; gauge.stop(); return P.cops.bust(LEVEL[k0]); } show(`警察が来ます！ あと ${pad(siege)} 秒で、囲まれます`);
    },
  }; return S;
}
