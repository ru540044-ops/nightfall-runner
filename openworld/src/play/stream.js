// 迷惑配信者: スマホで生配信を始める → ネタをやる・街で事件を起こす → 人と投げ銭が増える → 炎上 → 警察・配信停止 → あやまる
import { createStreamUi } from '../ui/stream.js';
import { ACTS, banDay, canLive, commentOf, cool, freshRun, moodOf, perform, rankOf, sorry, stageOf, tick } from './stream-rules.js';
import { isKid, reactOf } from './fight-rules.js';
import { walkHeight } from '../world/lands.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)], KNOWN = ['あ、あの配信者だ…', '撮らないでもらえます？', 'また来たよ、この人。', 'うわ、本物だ。'], SCOLD = ['いいかげんにしろ！', '迷惑なんだよ！', 'みんな困ってるぞ！'], TEASED = ['なんですか、急に！', 'やめてください、撮らないで！', 'えっ、ちょっと…！'], DRIVER = ['どけーー！', '危ないだろ！', '何やってんだ！'];
export function createStream(X, P) {
  const { G, save, hud, dialog, sound, clock, gauge } = X, L = save.live, F = P.fight, ui = createStreamUi(hud.root); let R = null, act = null, chat = 0, burst = [], known = 6, was = 0;
  const say = (k, yen = 0) => { const c = commentOf(k); ui.say(yen ? { ...c, text: commentOf('tip').text, yen: P.$(yen) } : c); }, near = (r, f = () => true) => { const m = G.me; let b = null, d = r; for (const p of G.crowd.list) { if (isKid(p) || p.tough || p.follow || p.down > 0 || p.fear > 0 || p.up > 0 || !f(p)) continue; const q = Math.hypot(p.x - m.x, p.z - m.z); if (q < d) { d = q; b = p; } } return b; };
  const S = {
    get on() { return !!R; }, get run() { return R; }, /** スマホを前にかかげているか */ get film() { return !!R && !P.arms.id && !act; },
    /** 車道の上にいるか */ get onRoad() { return G.me.y < 0.1 && walkHeight(G.land)(G.me.x, G.me.z) === 0; },
    /** 街で起きた事（SNS と同じ合図）が、そのまま配信のネタになる */
    event(k) { if (!R || !ACTS[k]) return; const up = perform(L, R, k); if (k === 'kill') { burst = ['kill', 'kill', 'kill', 'kill', 'kill', 'kill']; chat = 0.3; } else if (R.rush > 0.2) burst.push('kill', 'kill'); else if (up > 0.04) burst.push(k, k, 'up'); check(k); },
    start() { if (R) return; if (!canLive(L, clock.day)) return hud.say('配信停止中です。あさってから、また始められます。', 3.5); if (save.dev.batt < 3) return hud.say('電話の電池が足りません。', 3); R = freshRun(L); L.runs++; chat = 0; burst = ['start']; ui.on(true); was = stageOf(L.heat); hud.say(X.I.touch ? '生配信スタート！「ネタ」のボタンで、いろいろできます。' : '生配信スタート！ B キーで、いろいろできます。', 4.5); sound.blip(1); },
    stop(why = '') {
      if (!R) return; const r = R; R = null; act = null; if (r.kills) { L.ban = Math.max(L.ban, banDay(clock.day)); why = (why ? why + '\n' : '') + '配信の後、「重大な違反」でアカウントが止められました。あさってまで、配信できません。'; } ui.on(false); if (G.me.act) G.me.act = null; L.best = Math.max(L.best, Math.round(r.top)); L.total += r.tips; if (r.tips) { save.yen += r.tips; sound.cash(); }
      const text = `${why ? why + '\n' : ''}いちばん多い時 ${Math.round(r.top).toLocaleString('ja-JP')} 人・投げ銭 ${P.$(r.tips)}\n登録者 +${Math.round(r.got).toLocaleString('ja-JP')}（合計 ${Math.round(L.subs).toLocaleString('ja-JP')} 人・${rankOf(L.subs)}）`; if (F.out || P.hold > 0 || dialog.open) hud.say(text.replaceAll('\n', '　'), 6); else dialog.show({ who: '配信おつかれさま！', text, picks: [{ t: '閉じる' }], near: { x: G.me.x, z: G.me.z } });
    },
    /** ネタの一覧 */
    menu() {
      if (!R) return; if (dialog.open) return dialog.close(); if (P.hold > 0 || F.out) return; const m = G.me, walk = G.mode === 'walk' && !G.seat, room = !!G.room, w = (k) => { const n = Math.round(R.bored[k] || 0); return n > 1 ? 'あきられ気味' : ACTS[k].heat >= 9 ? '迷惑' : ''; }, o = (k, f, off = false) => ({ t: ACTS[k].n, note: off ? '' : w(k), off, f: () => { dialog.close(); f(); } });
      dialog.show({ aside: true, who: 'ネタ', text: `炎上 ${Math.round(L.heat)} / 100${['', '（顔ばれ）', '（怒る人あり）', '（通報される）', ''][stageOf(L.heat)]}`, near: { x: m.x, z: m.z }, picks: [o('tour', () => doIt('tour', 'talk', 4), !walk), o('dance', () => doIt('dance', 'dance', 7), !walk), o('sing', () => doIt('sing', 'sing', 6), !walk), o('tease', tease, !walk || room), o('road', road, !walk || room), o('shop', shop, !(P.corner.on || P.store.id) || !!P.heist.on), { t: '配信を終える', f: () => { dialog.close(); S.stop(); } }] });
    },
    day() { cool(L); },
    step(dt) {
      if (X.I.take('live')) S.menu(); if (!R) return; const yen = tick(L, R, dt, clock.hour); if (yen) { say('tip', yen); sound.blip(1); } save.dev.batt = Math.max(0, save.dev.batt - dt * 0.08); if (save.dev.batt <= 0) return S.stop('電話の電池が切れました。'); if (G.mode === 'fly') return S.stop('飛行機の中では、配信できません。'); ui.show(R.v, P.$(R.tips), L.heat);
      chat -= dt; if (chat < 0) { chat = R.rush > 0.35 ? 0.14 + Math.random() * 0.2 : Math.max(0.32, 2.6 / (1 + Math.log10(1 + R.v) * 1.2) * (0.6 + Math.random())); say(burst.length ? burst.shift() : moodOf(L, R)); }
      if (act) { act.t -= dt; act.step?.(dt); if (act.t <= 0 || !G.me.act) act = null; } known -= dt; if (known < 0) { known = 5 + Math.random() * 7; const st = stageOf(L.heat), p = st > 0 && G.mode === 'walk' && !G.room ? near(6, (q) => !(q.gawk > 0) && !(q.mad > 0)) : null; if (p) { if (st >= 2 && Math.random() < 0.3) { F.bub.say(p, pick(SCOLD), 2.6, 'bad'); F.react.anger(p, 12); } else { F.bub.say(p, pick(KNOWN), 2.6); F.react.gawk(p, 5, true); } } }
    },
    /** スマホの「LIVE」 */
    page() {
      const ban = !canLive(L, clock.day), n = (v) => Math.round(v).toLocaleString('ja-JP'); return { title: 'nagare LIVE', text: `${rankOf(L.subs)}\n登録者 ${n(L.subs)} 人・最高 ${n(L.best)} 人が同時に見た\n投げ銭の合計 ${P.$(L.total)}\n炎上 ${n(L.heat)} / 100${ban ? '\n配信停止中（きまりをやぶったため）' : ''}`, rows: [
        R ? { t: '配信を終える', f: () => { X.phone.toggle(false); S.stop(); } } : { t: '生配信を始める', sub: '目立つ事をするほど、人と投げ銭が増えます。やりすぎると炎上します', off: ban || G.mode === 'fly', f: () => { X.phone.toggle(false); S.start(); } },
        { t: 'あやまる動画を出す', sub: L.sorry === clock.day ? '今日は、もう出しました' : '炎上が下がります。登録者も少し減ります', off: L.heat < 5 || L.sorry === clock.day || !!R || G.mode !== 'walk', f: () => { X.phone.toggle(false); G.me.play('bow', 30); gauge.start({ title: '心をこめて、頭を下げる', times: 3, wide: 0.24, speed: 0.9, beat: (k) => sound.blip(k ? 1 : 0), done: (h) => { G.me.act = null; sorry(L, h, clock.day); hud.say(['「言い訳ばかり」と言われました…。少しだけ下がりました。', '「まあ、反省はしているかも」', '「次から気をつけて」と許してもらえました。', '「いい謝罪だった」と、評判です。'][h], 4); } }); } }] };
    },
  };
  /** 炎上の段階が上がった時 */
  function check(k) { const st = stageOf(L.heat); if (st > was) { if (st < 4) hud.say(['', '少し炎上しています。顔を覚えられてきました。', '炎上しています！ 怒る人が出てきます。', '大炎上です！ 迷惑な事をすると、警察を呼ばれます。'][st], 4.5); } was = st; if (st >= 4 && !R.kills) { L.ban = banDay(clock.day); L.heat = 60; return S.stop('「きまりに違反したため、配信を停止しました」。あさってまで、配信できません。'); } if (st >= 3 && ACTS[k].heat >= 4 && !['fight', 'mug', 'shoot', 'hurt', 'kill'].includes(k)) F.report(1); }
  /** 体を動かすネタ */
  function doIt(k, clip, sec, step = null) { const m = G.me; if (P.arms.id) P.arms.away(); m.play(clip, sec); act = { k, t: sec, step }; if (k === 'sing') sound.blows.sing(sec); S.event(k); if (k !== 'tour') for (const p of G.crowd.list) { const d = Math.hypot(p.x - m.x, p.z - m.z); if (d < 9 && d > 1.4 && p.seed > 0.35 && !p.tough) F.react.gawk(p, sec * (0.6 + p.seed * 0.5), p.seed > 0.6); } }
  function tease() { const p = near(5); if (!p) return hud.say('近くに、からむ相手がいません。', 2.5); const m = G.me; m.yaw = Math.atan2(p.x - m.x, p.z - m.z); F.react.gawk(p, 3, false); p.gawk = 2.4; doIt('tease', 'tease', 2.6); F.bub.say(p, pick(TEASED), 2.6); P.after2(2.2, () => { if (p.down > 0 || p.up > 0) return; if (reactOf(p) === 'fight' || (stageOf(L.heat) >= 2 && Math.random() < 0.4)) { F.bub.say(p, pick(SCOLD), 2.4, 'bad'); F.react.anger(p, 14); } else F.react.flee(p, 5); }); }
  function road() { const m = G.me; if (!S.onRoad) return hud.say('車道に出てから、選んでください。', 2.8); let honk = 1.2, more = 5; doIt('road', 'floor', 1e6, (dt) => { if ((honk -= dt) < 0) { honk = 1.6 + Math.random() * 2; const c = G.traffic.cars.find((q) => q.v < 3 && Math.hypot(q.x - m.x, q.z - m.z) < 16); if (c) { sound.horn(); F.bub.say({ x: c.x, y: 0.4, z: c.z, size: 1 }, pick(DRIVER), 2, 'bad'); R.hype = Math.min(1.5, R.hype + 0.07); } } if ((more -= dt) < 0) { more = 5; L.heat = Math.min(100, L.heat + 2.5); check('road'); } }); act && (act.t = 1e6); hud.say('歩くと、立ち上がります。', 2.5); }
  function shop() { const c = P.corner.on ? P.corner : P.store; doIt('shop', 'dance', 5); c.panic(); sound.blows.sing(4); P.after2(3.6, () => { if (!R || !G.room) return; hud.say('店員「お客様、お帰りください！ もう来ないで！」', 4); P.store.empty(); P.heist.ban(P.rooms.opt); (P.corner.on ? P.corner : P.store).exit(); }); }
  return S;
}
