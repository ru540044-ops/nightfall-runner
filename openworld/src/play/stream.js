// 生配信のまとめ役: 題を選んで始める → 見ている人とやり取り・ネタ・街で事件 → 人と投げ銭が増える → 炎上・配信停止 → 結果と切り抜き
import { createStreamUi } from '../ui/stream.js';
import { createLivePanel } from '../ui/live-panel.js';
import { createLiveResult } from '../ui/live-result.js';
import { ACTS, banDay, canLive, cool, freshRun, moodOf, perform, pretend, rankOf, stageOf, tick } from './stream-rules.js';
import { TITLES, answer, askFor, askOf, dearGain, doneAsk, giftOf, lateAsk, metAsk, nameOf, stepAsk, stepTroll, talkFor, thank, tierOf, tipBy, topOf, trollLine } from './live-asks.js';
import { RIVALS, boost, closeWeek, collabFor, memberPay, placeOf, raidFor, score } from './live-grow.js';
import { isKid } from './fight-rules.js';
import { SCOLD, createActs } from './live-acts.js';
import { livePages } from './live-pages.js';
import { chatOf, coolScenes, recall } from './live-chat.js';
import { createSense } from './live-sense.js';
import { spotAt } from './spots.js';
import { walkHeight } from '../world/lands.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)], KNOWN = ['あ、あの配信者だ…', '撮らないでもらえます？', 'また来たよ、この人。', 'うわ、本物だ。'], num = (v) => Math.round(v).toLocaleString('ja-JP');
const CUT = { money: 'お金をばらまいた', moneyBig: '札束の雨', dance: 'おどった', sing: '大声で歌った', race: 'レース', drift: 'ドリフト', win: 'けんかに勝った', chase: 'パトカーから逃げた', road: '車道にすわった', shop: '店で大さわぎ', tease: '突撃', raid: '人がどっと来た', collab: 'コラボ', done: 'リクエストに成功', gift: '大きな贈り物', jump: 'ジャンプ' };
export function createStream(X, P) {
  const { G, save, hud, dialog, sound, clock } = X, L = save.live, F = P.fight, ui = createStreamUi(hud.root), result = createLiveResult(hud.root); let R = null, chat = 0, burst = [], known = 6, was = 0, askIn = 0, talkIn = 0, sample = 0, air = true, jumps = 0, cutAt = 0;
  const line = (k) => { const q = chatOf(R, k, sense.look(R)); R.last = q.text; return q; }, say = (k, more = null) => ui.say({ ...line(k), ...more }), panel = createLivePanel(hud.root, { act: () => R?.ask?.act && doAct(R.ask.act), no: () => { if (!R?.ask) return; lateAsk(R, true); endAsk('late'); }, talk: () => S.reply(), quick: () => R?.talk && reply(0) });
  const near = (r, f = () => true) => { const m = G.me; let b = null, d = r; for (const p of G.crowd.list) { if (isKid(p) || p.tough || p.follow || p.down > 0 || p.fear > 0 || p.up > 0 || !f(p)) continue; const q = Math.hypot(p.x - m.x, p.z - m.z); if (q < d) { d = q; b = p; } } return b; };
  /** 今のようす。full = リクエストを考える時だけ使う、少し重い物も調べる */
  function now(full = false) {
    const m = G.me, r = G.ride, c = { mode: G.mode, seat: !!G.seat, room: !!G.room, self: !!R?.self, speed: m.speed || 0, kmh: r ? Math.hypot(r.vx, r.vz) * 3.6 : 0, bike: !!r?.model.bike, jumps, busy: acts.on, x: m.x, z: m.z, night: clock.hour < 5.6 || clock.hour > 18.6, col: !!P.fans.mate }; if (!full) return c;
    c.people = G.crowd.list.filter((p) => !isKid(p) && !p.tough && !p.follow && !(p.down > 0) && Math.hypot(p.x - m.x, p.z - m.z) < 26).length; c.day = clock.hour > 8 && clock.hour < 22;
    const near = G.land.areas.filter((a) => a.name && !/洋|川/.test(a.name)).map((a) => ({ a, x: (a.x0 + a.x1) / 2, z: (a.z0 + a.z1) / 2 })).map((q) => ({ ...q, d: Math.hypot(q.x - m.x, q.z - m.z) })).filter((q) => q.d > 160 && q.d < 900), q = pick(near.length ? near : [null]); if (q) { const s = spotAt(G.land, q.x, q.z), d = Math.hypot(s.x - m.x, s.z - m.z); if (d > 120 && d < 1000) c.spot = { x: s.x, z: s.z, name: q.a.name }; } return c;
  }
  /** 投げ銭が届いた */
  function tipped(who, yen, k = 'tip') { const g = giftOf(yen); tipBy(R, who, yen); ui.say({ who, text: g ? `${g[2]}を贈りました！` : line(k).text, yen: P.$(yen), tier: tierOf(yen) }); sound.blip(1); if (g) { panel.gift(g[1], who, g[2], P.$(yen)); if (yen >= 3000) { burst.push('gift', 'gift'); clip('gift', 0.3); } } if (yen >= 1000 && !R.talk) R.talk = { kind: 'thank', who, text: `${P.$(yen)} を送ってくれました`, picks: ['お礼を言う'], left: 14, sec: 14 }; }
  function endAsk(how) { const q = R.ask; if (!q) return; R.ask = null; panel.ask(null); askIn = 14 + Math.random() * 18; if (q.k === 'go' && P.marked?.ask) P.unmark(); burst.push(how, how); if (how === 'done') { const y = doneAsk(L, R, q); sound.cash(); ui.say({ who: q.who, text: 'ありがとう！！', yen: y ? P.$(y) : '', tier: tierOf(y) }); const g = giftOf(y); if (g) panel.gift(g[1], q.who, g[2], P.$(y)); clip('done', 0.24); } }
  function reply(i) {
    const t = R?.talk; if (!t) return; R.talk = null; panel.talk(null); talkIn = 11 + Math.random() * 13; if (t.kind === 'thank') { thank(R, t.who); G.me.act || G.me.play('wave', 1.4); F.bub.say(G.me, `${t.who} さん、ありがとう！`, 2.4); burst.push('nice', 'tip'); return; }
    const a = answer(L, R, t, i); if (a.say) F.bub.say(G.me, a.say, 3); if (a.mood) burst.push(a.mood, a.mood); if (t.kind === 'q' && !G.me.act && G.mode === 'walk' && !G.seat) G.me.play('talk', 1.8); if (t.kind === 'troll' && i === 0) ui.mute(t.who); S.check('reply');
  }
  /** 盛り上がった所を、少し後まで録って残す（多くて 3 本）。人が死んだ所は残さない */
  function clip(k, up) { const run = R, t = performance.now(); if (!run || run.kills || t - cutAt < 12_000 || !CUT[k]) return; if (run.clips.length >= 3 && Math.min(...run.clips.map((c) => c.up)) >= up) return; cutAt = t; P.clips.cut(1).then((frames) => { if (!frames || run.kills) return; run.clips.push({ label: CUT[k], up, k, frames }); run.clips.sort((a, b) => b.up - a.up); run.clips.length = Math.min(3, run.clips.length); run.view?.draw(); }); }
  /** コメントだけのネタ（人や炎上は動かない）: 雨が降りだした・着いた・ぶつけた など */
  function note(k) { if (!R || !k || R.rush > 0.2) return; recall(R, k); burst.push(k, k, ...(R.v > 60 ? [k] : [])); chat = Math.min(chat, 0.5); }
  const raided = (q) => { R.v += q.n; hud.say(`${q.name}の配信から、${num(q.n)} 人が来ました！`, 4); S.event('raid'); burst.push('raid', 'raid', 'raid'); };
  const sense = createSense(X, P, note);
  function doAct(k) { if (!R) return; const walk = G.mode === 'walk' && !G.seat; if (k === 'self') return S.flip(true); if (!walk || P.hold > 0 || F.out) return; if (R.self) S.flip(false); acts[k]?.(); }
  const S = {
    near, get on() { return !!R; }, get run() { return R; }, get result() { return result; }, /** スマホを前にかかげているか */ get film() { return !!R && !P.arms.id && !P.cash.on && !acts.on; },
    /** 車道の上にいるか */ get onRoad() { return G.me.y < 0.1 && walkHeight(G.land)(G.me.x, G.me.z) === 0; },
    /** 街で起きた事（SNS と同じ合図）が、そのまま配信のネタになる */
    event(k, d = null) { if (!R || !ACTS[k]) return; if (d) for (const q in d) (R.info ||= {})[q] = String(d[q]).replace(/[（(　].*$/, '').slice(0, 14); recall(R, k); const up = perform(L, R, k); if (k === 'kill') { burst = Array(6).fill('kill'); chat = 0.3; R.clips.length = 0; } else if (R.rush > 0.2) burst.push('kill', 'kill'); else if (up > 0.04) burst.push(k, k, 'up'); if (up >= 0.16) clip(k, up); if (metAsk(R.ask, k)) endAsk('done'); S.check(k); },
    start(title = L.title || 'talk') {
      if (R) return; if (P.bathing.on) return hud.say('お風呂では、配信できません。', 3); if (!canLive(L, clock.day)) return hud.say('配信停止中です。あさってから、また始められます。', 3.5); if (save.dev.batt < 3) return hud.say('電話の電池が足りません。', 3); result.close(); L.title = title; R = freshRun(L, title, L.buzz || 0); R.clips = []; R.log = []; L.buzz = 0; L.runs++; chat = 0; burst = ['start']; sense.reset(); askIn = 13; talkIn = 7; sample = 0; ui.on(true, TITLES[title]?.n); was = stageOf(L.heat); P.clips.roll(true);
      hud.say(X.I.touch ? '生配信スタート！ 札を押すと返事ができます。「ネタ」のボタンもあります。' : '生配信スタート！ G キーで返事、B キーで「ネタ」。', 4.5); sound.blip(1); if (L.col?.ok && P.fans.join(L.col.i)) { R.col = L.col.i; S.event('collab'); }
    },
    stop(why = '') {
      if (!R) return; const r = R; S.flip(false); R = null; acts.clear(); panel.clear(); P.clips.roll(false); if (P.marked?.ask) P.unmark(); if (r.kills) { L.ban = Math.max(L.ban, banDay(clock.day)); why = (why ? why + '\n' : '') + '配信の後、「重大な違反」でアカウントが止められました。あさってまで、配信できません。'; } ui.on(false); if (G.me.act) G.me.act = null; L.best = Math.max(L.best, Math.round(r.top)); L.total += r.tips; if (r.tips) { save.yen += r.tips; sound.cash(); }
      if (r.col !== undefined) { P.fans.bye(!F.out); if (r.t > 60) { const n = 20 + Math.sqrt(RIVALS[r.col][2]) * 2; L.subs += n; r.got += n; } L.col = null; } const pt = score(L, r, clock.day), place = placeOf(L, clock.day + clock.hour / 24);
      const rows = [['いちばん多い時', num(r.top) + ' 人'], ['投げ銭', P.$(r.tips)], ['登録者', `+${num(r.got)}（合計 ${num(L.subs)} 人）`], ['リクエスト', `${r.asks || 0} 回 成功`], ['今週の順位', `${place} 位（+${num(pt)} 点）`], ['よび名', rankOf(L.subs)]];
      if (F.out || P.hold > 0 || dialog.open || X.phone.open) return hud.say(`${why ? why.replaceAll('\n', '　') + '　' : ''}配信おつかれさま！　${rows.slice(0, 3).map((q) => q.join(' ')).join('　')}`, 6);
      r.view = result.show({ why, log: r.log, rows, top: topOf(r).map(([n, y]) => [n, P.$(y)]), clips: r.clips, onPost: (c) => P.sns.clip(c.frames, `配信の切り抜き「${c.label}」`, { up: c.up }) });
    },
    note, sense,
    /** 管理者のコマンド（admin/act-sns.js）だけが使う */
    desk: {
      chat(k) { burst = Array(9).fill(k); chat = 0.2; }, hold(n) { R.hold = { n, left: 180 }; }, gift(yen) { R.tips += yen; tipped(nameOf(R), yen); }, raid() { const n = Math.round(80 + R.v * 1.2 + Math.random() * 60); raided({ name: pick(RIVALS)[0], n }); return n; },
      ask(k) { const q = askOf(R, k, { ...now(true), day: true }); if (!q) return false; if (R.ask && R.ask.k === 'go' && P.marked?.ask) P.unmark(); R.ask = q; panel.ask(q); sound.blip(1); return true; },
    },
    /** 自分を映す・前を映す */
    flip(v = !R?.self) {
      if (!R || !!R.self === v) return; if (v && (G.mode !== 'walk' || G.seat || P.arms.id || F.out || X.finder?.open)) return hud.say('歩いている時だけ、自分を映せます。', 2.5); R.self = v; if (v) { R.first = G.cam.first; G.cam.first = false; G.lens = { zoom: 1, self: true, live: 1 }; G.cam.yaw += Math.PI; G.cam.pitch = 0; } else if (G.lens?.live) { G.lens = null; G.cam.first = R.first; G.cam.yaw += Math.PI; } G.cam.snap();
    },
    reply() { const t = R?.talk; if (!t || F.out || P.hold > 0) return; if (dialog.open) dialog.close(); dialog.show({ aside: true, who: t.who, text: t.text, near: { x: G.me.x, z: G.me.z }, picks: t.picks.map((p, i) => ({ t: p, note: t.kind === 'q' ? ['やさしく', 'ふざけて', 'きつく'][i] : '', f: () => { dialog.close(); reply(i); } })) }); },
    /** ネタの一覧 */
    menu() {
      if (!R) return; if (dialog.open) return dialog.close(); if (P.hold > 0 || F.out) return; const m = G.me, walking = G.mode === 'walk' && !G.seat, room = !!G.room, w = (k) => { const n = Math.round(R.bored[k] || 0); return n > 1 ? 'あきられ気味' : ACTS[k].heat >= 9 ? '迷惑' : TITLES[R.title]?.like.includes(k) ? '題に合う' : ''; }, o = (k, off = false) => ({ t: ACTS[k].n, note: off ? '' : w(k), off, f: () => { dialog.close(); doAct(k); } });
      dialog.show({ aside: true, who: 'ネタ', text: `炎上 ${Math.round(L.heat)} / 100${['', '（顔ばれ）', '（怒る人あり）', '（通報される）', ''][stageOf(L.heat)]}`, near: { x: m.x, z: m.z }, picks: [{ t: R.self ? '前を映す' : '自分を映す', note: 'カメラ', off: !walking || !!P.arms.prop, f: () => { dialog.close(); S.flip(); } }, o('tour', !walking), o('dance', !walking), o('sing', !walking), o('tease', !walking || room), o('money', !walking || room || P.cash.short), o('road', !walking || room), o('shop', !(P.corner.on || P.store.id) || !!P.heist.on), { t: '配信を終える', f: () => { dialog.close(); S.stop(); } }] });
    },
    day() {
      cool(L); const pay = memberPay(L, clock.day), W = closeWeek(L, clock.day), col = L.col && clock.day - L.col.day > 2 ? ((L.col = null), null) : collabFor(L, clock.day); L.buzz = Math.floor((L.buzz || 0) * 0.6); if (pay) { save.yen += pay; L.got += pay; P.after2(5, () => hud.say(`配信のメンバーから、${P.$(pay)} が入りました。`, 3.5)); }
      if (W) P.after2(9.5, () => { if (W.yen) P.earn(W.yen, `先週の配信ランキング ${W.place} 位の賞金`); else hud.say(`先週の配信ランキングは、${W.place} 位でした。`, 4); }); if (col) { L.col = col; P.after2(14, () => hud.say(`${RIVALS[col.i][0]}から、コラボのさそいが来ました。スマホの「LIVE」で返事ができます。`, 5)); }
    },
    step(dt) {
      if (X.I.take('live')) S.menu(); const quick = X.I.take('say'); P.fans.step(dt); if (!R) return; const m = G.me, c = now(), K = boost(L, c); K.dear = dearGain(R); if (!m.on && air && m.vy > 1) jumps++; air = m.on; const yen = R.hold ? pretend(L, R, dt, clock.hour) : tick(L, R, dt, clock.hour, Math.random, K); if (yen) tipped(nameOf(R), yen);
      save.dev.batt = Math.max(0, save.dev.batt - dt * 0.08 * K.batt); if (save.dev.batt <= 0) return S.stop('電話の電池が切れました。'); if (G.mode === 'fly') return S.stop('飛行機の中では、配信できません。'); if (R.self && (!G.lens?.live || G.mode !== 'walk' || G.seat || P.arms.id || F.out || acts.on)) S.flip(false);
      ui.show(R.v, P.$(R.tips), L.heat); sense.step(dt); coolScenes(R, dt); { const n = R.v >= 10_000 ? 10_000 : R.v >= 1000 ? 1000 : R.v >= 100 ? 100 : 0; if (n > (R.mile || 0)) { R.mile = n; note('mile' + n); } } if ((sample -= dt) < 0) { sample = Math.max(1, R.t / 120); R.log.push(R.v); if (R.log.length > 240) R.log = R.log.filter((_, i) => i % 2); }
      if (R.ask) { const e = stepAsk(R.ask, now(), dt); if (e === 'late') lateAsk(R, false); if (e) endAsk(e); else panel.ask(R.ask); } else if ((askIn -= dt) < 0 && !R.kills) { const q = askFor(L, R, now(true)); askIn = 9; if (q) { R.ask = q; panel.ask(q); sound.blip(1); if (q.at && !P.marked && !P.work.job) P.mark(q.at, q.at.name, 1); } }
      if (R.talk) { if ((R.talk.left -= dt) <= 0) { if (R.talk.kind === 'q') R.hype = Math.max(0.05, R.hype - 0.02); R.talk = null; panel.talk(null); talkIn = 9 + Math.random() * 12; } else panel.talk(R.talk); } else if ((talkIn -= dt) < 0 && !R.kills) { talkIn = 12; R.talk = talkFor(L, R); panel.talk(R.talk); } if (stepTroll(R, dt)) ui.say({ who: R.troll.who, text: trollLine(), bad: 1 });
      if (quick && !dialog.open) { if (R.talk?.kind === 'q') S.reply(); else panel.primary(); } const raid = raidFor(L, R, dt); if (raid) raided(raid);
      chat -= dt; if (chat < 0) { chat = R.rush > 0.35 ? 0.14 + Math.random() * 0.2 : Math.max(0.32, 2.6 / (1 + Math.log10(1 + R.v) * 1.2) * (0.6 + Math.random())); say(burst.length ? burst.shift() : moodOf(L, R)); if (burst.length > 14) burst.length = 14; }
      acts.step(dt); known -= dt; if (known < 0) { known = 5 + Math.random() * 7; const st = stageOf(L.heat), p = st > 0 && G.mode === 'walk' && !G.room ? near(6, (q) => !(q.gawk > 0) && !(q.mad > 0) && !(q.fan > 0)) : null; if (p) { if (st >= 2 && Math.random() < 0.3) { F.bub.say(p, pick(SCOLD), 2.6, 'bad'); F.react.anger(p, 12); } else { F.bub.say(p, pick(KNOWN), 2.6); F.react.gawk(p, 5, true); } } }
    },
    /** 炎上の段階が上がった時 */
    check(k) { if (!R) return; const st = stageOf(L.heat); if (st > was) { if (st < 4) hud.say(['', '少し炎上しています。顔を覚えられてきました。', '炎上しています！ 怒る人が出てきます。', '大炎上です！ 迷惑な事をすると、警察を呼ばれます。'][st], 4.5); } was = st; if (st >= 4 && !R.kills) { L.ban = banDay(clock.day); L.heat = 60; return S.stop('「きまりに違反したため、配信を停止しました」。あさってまで、配信できません。'); } if (st >= 3 && (ACTS[k]?.heat || 0) >= 4 && !['fight', 'mug', 'shoot', 'hurt', 'kill'].includes(k)) F.report(1); },
  };
  const acts = createActs(X, P, S); S.page = livePages(X, P, S); return S;
}
