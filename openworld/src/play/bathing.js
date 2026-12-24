// お風呂のまとめ役: 内湯・露天風呂・サウナ・水風呂・銭湯・足湯。お風呂は貸し切りで、自分の目の高さの景色だけ。決まりは ryokan-rules.js
import { buildRoom } from '../world/home/build.js';
import { bathPlan } from '../world/ryokan/baths.js';
import { UP } from './room.js';
import { CALM_HOURS, freshBody, meter, move, soak } from './ryokan-rules.js';

const NAME = { uchi: '大浴場', roten: '露天風呂', sento: '浴室' }, IN = { yu: 'いい湯です…。肩まで、ゆっくりつかります。', herb: '薬草のいい香りがします。', sauna: 'じわじわ、熱くなってきました。', mizu: 'つ、つめたい！', rest: '外の風が、気持ちいいです。', wash: '体を洗っています…。' }, OUT = { yu: 'お湯から上がる', herb: 'お湯から上がる', sauna: 'サウナを出る', mizu: '水風呂から出る', rest: '立ち上がる', wash: '洗い終わる' };
export function createBathing(X, P) {
  const { G, save, hud, dialog, clock, sound, steam } = X, R = P.rooms, act = (label, f) => ({ what: 'act', label, f }), now = () => clock.day * 24 + clock.hour; let on = null, seat = '', body = freshBody(), Q = null, foot = null, tick = 0, wait = 0, feet = [];
  /** 部屋を替えて、(x, z) に立たせる */
  function build(kind, spot) {
    Q = bathPlan(kind, on.k); on.kind = kind; seat = ''; G.seat = null; G.me.act = null; const d = spot || [Q.door[0], Q.door[1], Q.door[2]], o = [on.x - Q.door[0], UP, on.z - Q.door[1]], eye = kind === 'roten' ? [on.view[0], 13, on.view[1]] : [on.view[0], 5, on.view[1]];
    R.open(buildRoom(Q, Q.tone, o, kind + on.k), { x: on.x, z: on.z, view: Q.view, eye, first: 1, near: B.near, step: B.step, leave: B.leave }, false); const m = G.me; m.x = o[0] + d[0]; m.y = UP + 0.02; m.z = o[2] + d[1]; m.vx = m.vz = m.vy = 0; m.yaw = d[2]; G.cam.first = true; G.cam.yaw = d[2] + Math.PI; G.cam.pitch = -0.04; G.cam.snap(); steam?.show(Q.steam, o, kind === 'roten' ? 0.55 : 0.6);
  }
  const goto = (kind, spot) => P.fade(NAME[kind], '', 0.6, () => build(kind, spot));
  const B = {
    get on() { return !!on; }, get kind() { return on?.kind || ''; }, get seat() { return seat; }, get body() { return body; }, /** ととのって、疲れにくい間 */ get calm() { return save.calm > now(); },
    /** 入れない理由 */
    shut: () => (P.stream.on ? 'お風呂は撮影禁止です。配信を終えてから、お入りください。' : ''),
    /** o = { x, z 建物の場所, view [x, z] 景色を見る所, k 宿の番号, back 出る時 } */
    open(kind, o) { const s = B.shut(); if (s) { hud.say(s, 3.5); return false; } P.fade(NAME[kind], '貸し切り', 0.8, () => { on = { ...o, first: G.cam.first }; o.begin?.(); body = freshBody(); X.phone.toggle(false); dialog.close(); build(kind); hud.say(kind === 'sento' ? '貸し切りです。まず、体を洗いましょう。' : '貸し切りです。湯あみ着に着替えました。', 3.5); }); return true; },
    exit() { const back = on.back; P.fade('いいお湯でした', '', 0.7, () => { B.end(); back(); }); },
    /** 片づける（部屋は、次の人が作り直す） */
    end() { if (on) G.cam.first = on.first; on = null; seat = ''; Q = null; G.seat = null; G.me.act = null; steam?.hide(); hud.goal(''); }, leave() { if (on) B.end(); },
    near(m) {
      if (!on) return null; if (seat) return act(OUT[seat], B.stand); const O = R.data.at, inside = on.kind === 'roten'; if (R.atDoor(m, 1)) return inside ? act('中のお風呂へもどる', () => goto('uchi', [1, 6.3, Math.PI / 2])) : act(on.kind === 'sento' ? '番台へもどる' : 'お風呂を出る', B.exit); let b = null, d = 1.2; for (const [a, x, z, t] of Q.spots) { const v = Math.hypot(O[0] + x - m.x, O[2] + z - m.z); if (v < d) { d = v; b = act(t, a === 'roten' ? () => goto('roten') : a === 'uchi' ? () => goto('uchi', [1, 6.3, Math.PI / 2]) : () => B.sit(a)); } } return b;
    },
    sit(a) { const s = Q.sit[a], O = R.data.at, m = G.me; seat = a; move(body); m.x = O[0] + s[0]; m.z = O[2] + s[1]; m.vx = m.vz = 0; m.speed = 0; m.yaw = s[2]; G.seat = { eye: s[3] }; G.cam.first = true; G.cam.yaw = s[2] + Math.PI; G.cam.pitch = a === 'rest' ? 0.16 : -0.06; G.cam.snap(); if (a !== 'sauna' && a !== 'rest') sound.splash?.(); hud.say(IN[a], 3); wait = a === 'wash' ? 4 : 0; },
    stand() { if (!seat) return; const s = Q.spots.filter((q) => q[0] === seat).sort((a, b) => Math.hypot(a[1] - Q.sit[seat][0], a[2] - Q.sit[seat][1]) - Math.hypot(b[1] - Q.sit[seat][0], b[2] - Q.sit[seat][1]))[0], O = R.data.at, m = G.me; seat = ''; move(body); G.seat = null; m.x = O[0] + s[1]; m.z = O[2] + s[2]; G.cam.pitch = -0.04; G.cam.snap(); },
    step(dt) {
      if (!on) return; const lit = R.lamp; steam?.step(dt, on.kind === 'roten' ? lit * 0.3 : lit); G.cam.first = true; const e = soak(body, seat, dt); save.mood = Math.max(0, Math.min(100, save.mood + body.mood)); if ((tick -= dt) < 0) { tick = 0.4; hud.goal(`体の温かさ ${meter(body)}`); }
      if (e === 'hot') hud.say('顔が熱くなってきました。そろそろ、上がりましょう。', 3); else if (e === 'dizzy') { hud.say('のぼせてしまいました…。少し休みましょう。', 4); B.stand(); } else if (e === 'warm') hud.say('しっかり温まりました！ 次は、水風呂へ。', 4); else if (e === 'cool') hud.say('体が引きしまりました。いすで、ひと休みしましょう。', 4); else if (e === 'calm') { save.calm = now() + CALM_HOURS; save.mood = 100; sound.bell(); P.sns.event('calm'); hud.say('ととのいました…！ しばらくの間、疲れにくくなります。', 5); }
      if (wait > 0 && (wait -= dt) <= 0) { if (!body.washed) { body.washed = 1; save.mood = Math.min(100, save.mood + 8); } hud.say('さっぱりしました。', 2.5); B.stand(); } if (seat && !dialog.open && (X.I.jump || Math.hypot(X.I.x, X.I.y) > 0.75) && body.t > 1) B.stand();
    },
    /** 街の足湯（看板の近く）。signs = 足湯の看板 */
    signs(list) { feet = list; },
    foot(m) { if (foot) return act('足湯から出る', B.dry); for (const s of feet) { const S = Math.sin(s[6]), C = Math.cos(s[6]), f = (m.x - s[1]) * S + (m.z - s[3]) * C, a = (m.x - s[1]) * C - (m.z - s[3]) * S; if (Math.abs(a) < 8 && f > -5.4 && f < 2.6) return act('足湯に入る', () => B.dip(s, a, f)); } return null; },
    dip(s, a, f) { const S = Math.sin(s[6]), C = Math.cos(s[6]), m = G.me, side = f > -2.5 ? 1 : -1, u = Math.max(-6.4, Math.min(6.4, Math.abs(a) < 2.4 ? (a < 0 ? -2.4 : 2.4) : a)), d = -2.5 + side * 1.08; foot = { x: m.x, y: m.y, z: m.z, t: 0, side, S, C }; m.x = s[1] + u * C + d * S; m.z = s[3] - u * S + d * C; m.y = -0.02; m.vx = m.vz = 0; m.speed = 0; m.yaw = s[6] + (side > 0 ? Math.PI : 0); G.seat = { eye: 1.24 }; m.play('sit', 1e6); G.cam.yaw = m.yaw + Math.PI + (u > 0 ? 0.6 : -0.6); G.cam.pitch = -0.16; G.cam.snap(); sound.splash?.(); hud.say('足もとから、ぽかぽかしてきます。', 3); },
    dry() { const m = G.me; Object.assign(m, { x: foot.x, y: foot.y, z: foot.z }); foot = null; G.seat = null; m.act = null; G.cam.snap(); }, get dipping() { return !!foot; },
    /** 部屋の外でも、毎こま */
    walk(dt) { if (!foot) return; if (G.room || G.mode !== 'walk') { foot = null; return; } foot.t += dt; save.mood = Math.min(100, save.mood + dt * 1.4); if (foot.t > 1 && !dialog.open && (X.I.jump || Math.hypot(X.I.x, X.I.y) > 0.75)) B.dry(); },
  }; return B;
}
