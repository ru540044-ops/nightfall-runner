// ほかの配信者の配信を見る: 近くの歩道に、本当にその人を立たせて（歩かせて）、カメラを移す。見ている間、自分はその場で待つ
import { placeOf } from '../core/place.js';
import { PLACE, PROPS } from '../world/stage-props.js';
import { createWatchUi } from '../ui/watch.js';
import { RIVALS } from './live-grow.js';
import { giftOf } from './live-asks.js';
import { chatOf, coolScenes } from './live-chat.js';
import { CAST } from './watch-cast.js';
import { watchSpot } from './watch-spot.js';
import { airing, bondOf, createShow, heartOf, nextIn, startedNow, titleOf, viewersOf } from './watch-rules.js';

const FAR = 62, NONE = new Float32Array(0), hex = (c) => [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => v ** 2.2), wrap = (a) => a - Math.round(a / 6.28319) * 6.28319, pick = (a) => a[Math.floor(Math.random() * a.length)];
const MAP = { still: 'idle', aimless: 'gaze' };
export function createWatch(X, P) {
  const { G, save, hud, clock, sound, interior } = X, L = save.live, still = X.stage, lamp = new Float32Array([0, 0, 1, 0.94, 0.86, 6]); let on = null, next = 3, eye = null, wait = null; const me = () => save.sns.name || 'あなた', list = () => airing(clock.day, clock.hour);
  const ui = createWatchUi(hud.root, { close: () => W.close(), next: () => W.open(nextIn(list(), on.i)), follow: () => { const b = bondOf(L, on.i); b.on = b.on ? 0 : 1; b.told = clock.day; head(); sound.blip(1); }, send: (t) => say(t), tip: (y) => tip(y), $: (y) => P.$(y) });
  const head = () => { const b = bondOf(L, on.i); ui.head({ name: RIVALS[on.i][0], title: titleOf(on.i), on: !!b.on, heart: heartOf(b), yen: P.$(save.yen), us: G.land.base === 'us' }); };
  /** 自分がいる所（部屋の中なら、その建物の前） */ const here = () => (G.room ? { x: G.room.out[0], z: G.room.out[2] } : G.me);
  /** 見られない時の理由 */
  function no() { return P.stream.on ? '自分が配信している間は、見られません。' : P.cops.level > 0 ? '警察に追われている間は、見られません。' : G.mode !== 'walk' ? '乗り物からおりて、落ち着いた所で見ましょう。' : P.flight.on ? '飛行機と空港では、見られません。' : P.bathing.on ? 'お風呂では、見られません。' : P.fight.out || P.hold > 0 || P.busy || G.cam.fix || P.heist.on || P.fish.on || (G.me.sky && G.me.y > 3) ? '今は、見られません。' : save.dev.batt < 3 ? '電話の電池が足りません。' : ''; }
  /** 街の人を 1 人ふやして、その人になってもらう */
  function body(i, at = null) {
    const C = CAST[i], m = here(), F = G.crowd.list; G.crowd.fill(at ? at.x : m.x, at ? at.z : m.z, true, F.length + 1); const p = F[F.length - 1]; if (!p || p.keep || p.tough) return null; const r = RIVALS[i];
    Object.assign(p, { kind: r[1], pal: 'live:' + i, keep: 1, air: 1, phone: false, bag: -1, purse: '', state: 'walk', on: 0, fear: 0, size: 1, skin: 1, hair: null, top: C.top === null ? null : hex(C.top), mask: 0, low: r[1] === 'suit' || r[1] === 'worker' ? null : hex(0x23272e), clip: 'idle', from2: null, blend: 1, pace: 1.12 }); G.people.kind(p.kind);
    p.mind = (q, dt, play) => { if (!on || q.down > 0) return false; if (!on.walk || on.act > 0) { play(q, on.clip); q.v = 0; if (!on.walk) q.yaw += wrap(on.face - q.yaw) * Math.min(1, dt * 5); return true; } return false; }; return p;
  }
  /** 場所を決める。すわって話す人は見通しのよい歩道、歩く人は歩いている所から */
  function stage() {
    const C = CAST[on.i], o = on; clean(); if (C.how === 'walk') { o.p = body(o.i); o.walk = true; if (!o.p) return false; } else {
      const Q = PLACE[C.prop || 'none'], c = here(), s = watchSpot({ land: G.land, solids: G.solids, loaded: (k) => G.loaded.has(k), x: c.x, z: c.z, d: Q.cam[1] + 0.2, w: Q.w || 0.8 }); if (!s) return false; const { x, z, y } = s; o.walk = false; o.face = s.yaw; o.p = body(o.i, { x, z }); if (!o.p) return false; Object.assign(o.p, { x, z, y: y + (Q.y || 0), yaw: s.yaw });
      const sn = Math.sin(s.yaw), cs = Math.cos(s.yaw), at = (a, b) => [x + cs * a + sn * b, z - sn * a + cs * b]; if (C.prop) { const [px, pz] = at(Q.x || 0, Q.z || 0); still.show([[PROPS[C.prop], px, y, pz, s.yaw + (Q.yaw || 0)]], px, pz); }
      if (C.twin) { const q = body(o.i, { x, z }); if (q) { const [ax, az] = at(0.52, 0.04); Object.assign(q, { x: ax, z: az, y, yaw: s.yaw, t: 1.3 }); o.twin = q; } Object.assign(o.p, { x: at(-0.24, 0)[0], z: at(-0.24, 0)[1] }); }
    } o.t = 0; o.lit = 0; lamp[0] = 1e6; eye = null; look(1); return true;
  }
  function clean() { still.hide(); for (const q of [on?.p, on?.twin]) if (q) { const i = G.crowd.list.indexOf(q); if (i >= 0) G.crowd.list.splice(i, 1); } if (on) on.p = on.twin = null; }
  /** カメラ: 歩く人は少し前から（KAGE は後ろから）、すわる人は正面の少し横から。手に持ったゆれ */
  function look(dt) {
    const o = on, p = o.p, C = CAST[o.i], tall = innerHeight > innerWidth, H = (p.size || 1) * (G.people.info?.kinds[p.kind]?.h || 1.7), w = Math.sin(o.t * 1.7) * 0.012 + Math.sin(o.t * 3.1) * 0.006; let x, y, z, ty, fov;
    if (o.walk) { const b = C.back ? Math.PI : 0, a = p.yaw + b + 0.2, d = C.back ? 2.3 : tall ? 1.8 : 1.6; x = p.x + Math.sin(a) * d; z = p.z + Math.cos(a) * d; y = p.y + H * (C.back ? 0.98 : 0.93) + w * 2; ty = p.y + H * (tall ? 0.8 : 0.84); fov = tall ? 60 : 50; }
    else { const [a0, d0, h, th] = PLACE[C.prop || 'none'].cam, a = o.face + a0 + Math.sin(o.t * 0.13) * 0.05, d = d0 * (tall ? (C.twin ? 1.5 : 1.12) : 1); x = p.x + Math.sin(a) * d; z = p.z + Math.cos(a) * d; y = p.y + h + w; ty = p.y + th; fov = tall ? 56 : 46; if (C.twin) { x += Math.cos(o.face) * 0.38; z -= Math.sin(o.face) * 0.38; } }
    const tx = p.x + (C.twin ? Math.cos(o.face) * 0.38 : 0), tz = p.z - (C.twin ? Math.sin(o.face) * 0.38 : 0), q = G.solids.ray(tx, ty, tz, x, y, z, 0.12); x = tx + (x - tx) * q; y = ty + (y - ty) * q; z = tz + (z - tz) * q; eye ||= { x, y, z, tx, ty, tz }; const k = 1 - Math.exp(-dt * (o.walk ? 5 : 9)), k2 = 1 - Math.exp(-dt * 8); eye.x += (x - eye.x) * k; eye.y += (y - eye.y) * k; eye.z += (z - eye.z) * k; eye.tx += (tx - eye.tx) * k2; eye.ty += (ty - eye.ty) * k2; eye.tz += (tz - eye.tz) * k2;
    G.cam.fix = { ...eye, fov }; G.tv = { x: p.x, z: p.z }; const D = Math.hypot(x - p.x, z - p.z) || 1, near = Math.min(1, D * 0.5) / D, lx = p.x + (x - p.x) * near, lz = p.z + (z - p.z) * near; if (!o.walk) aside(p, x, z, D, dt); if (G.lamps > 0.05 && Math.hypot(lx - lamp[0], lz - lamp[1]) > 1.2 && (o.lit -= dt) < 0) { o.lit = 0.5; lamp[0] = lx; lamp[1] = lz; X.relamp(); }
  }
  const now = () => { const p = on.p, name = placeOf(G.land, p); return { us: G.land.base === 'us', hour: clock.hour, sky: P.stream.sense.sky(), place: name, room: '', mode: on.walk ? 'walk' : 'show', crowd: 5, batt: 80, food: 80, mood: 80, lv: 0, arm: '', chic: 0, size: 1, yen: 30000, still: 0, run: 0, hops: 0, v: on.v, t: on.R.t, d: { p: name.split('・').pop(), h: Math.floor(clock.hour) % 12 || 12, v: Math.round(on.v).toLocaleString('ja-JP'), k: 0, c: '', n: '', m: '', f: CAST[on.i].food || '' } }; };
  /** 前を横切る人は、少しよけてもらう */
  function aside(p, x, z, D, dt) { const ux = (x - p.x) / D, uz = (z - p.z) / D; for (const q of G.crowd.list) { if (q.pal === p.pal || q.down > 0) continue; const a = q.x - p.x, b = q.z - p.z, t = a * ux + b * uz, s = a * uz - b * ux; if (t < -0.3 || t > D + 0.7 || Math.abs(s) > 1.1) continue; const k = (s < 0 ? -1 : 1) * Math.min(1.1 - Math.abs(s), dt * 3.2); q.x += uz * k; q.z -= ux * k; } }
  const WALKS = /歩|どこまで|足元|走|そっち行/; function line() { for (let k = 0; ; k++) { const c = line1(); if (on.walk || k > 5 || !WALKS.test(c.text)) return c; } }
  function line1() { const o = on; if (o.burst.length) { const k = o.burst.shift(); if (k !== 'fan') return chatOf(o.R, k, now()); } if (Math.random() < 0.42) { const L0 = CAST[o.i].fan.filter((t) => !(o.R.said || []).includes(t)); if (L0.length) { const t = pick(L0); (o.R.said ||= []).push(t); return { who: chatOf({ ...o.R, said: [], used: {}, who: '' }, 'calm', now()).who, text: t }; } } return chatOf(o.R, Math.random() < o.show.hype * 0.7 ? 'up' : 'calm', now()); }
  function say(t) { t = String(t).trim().slice(0, 40); if (!t || !on) return; ui.chat({ who: me(), text: t, me: 1 }); on.show.hear(t); }
  function tip(y) { if (!on) return; if (!P.pay(y)) return hud.say('お金が足りません。', 2.5); on.show.tip(y); const g = giftOf(y); ui.chat({ who: me(), text: g ? `${g[2]}を贈りました！` : 'ナイス！', yen: P.$(y), me: 1 }); if (g) ui.gift(g[1], me(), g[2], P.$(y)); on.burst.push('gift', 'gift'); head(); X.keep(); }
  /** 配信者が、何かを言う・する */
  function act(e) { const o = on; o.clip = MAP[e.clip] || e.clip; if (e.clip === 'run' || e.clip === 'jog') { o.act = 0; o.p.pace = e.clip === 'run' ? 2.9 : 2.3; o.fast = e.sec; } else o.act = o.walk && e.clip === 'talk' ? 0 : e.sec; if (o.act > 0) o.p.t = 0; if (o.twin) { o.twin.t = 0; } ui.say(e.say); o.hush = Math.max(2.4, e.sec + 0.6); for (const k of e.chat || []) o.burst.push(k); if (e.fan) o.burst.push('fan'); if (o.burst.length > 9) o.burst.length = 9; o.chat = Math.min(o.chat, 0.6); o.song = e.clip === 'play' || e.clip === 'sing' ? { f: e.clip === 'play' ? 'piano' : 'hum', left: e.sec, n: 0, t: 0 } : null; }
  const W = {
    get on() { return !!on; }, get who() { return on?.p || null; }, get i() { return on ? on.i : -1; }, /** 配信の人を照らす灯り（灯りの地図に重ねる） */ get lamp() { return on && G.lamps > 0.05 ? lamp : NONE; }, no, list,
    /** 見ている人の数 */ seen: (i) => viewersOf(i, clock.day, clock.hour),
    open(i, again = 0) {
      wait = null; const t = no0(); if (t) return hud.say(t, 3); if (i === undefined || i < 0) return; if (!on) { G.me.vx = G.me.vz = 0; interior.pause(true); } else { clean(); } const b = bondOf(L, i); if (!again) b.n++; X.phone.toggle(false); on = { i, seat: b.n % 3, show: createShow(i, me(), b), R: { t: 60, v: 0 }, v: W.seen(i), burst: [], chat: 0.4, clip: 'idle', act: 0, t: 0, hush: 0, twin: null, p: null, song: null, hp: P.fight.hp, pay: 6 + Math.random() * 9 };
      if (!stage()) { W.close(again > 9 ? '電波が悪くて、つながりませんでした。' : ''); if (again < 10) { wait = { i, n: again + 1, t: 0.4 }; if (!again) hud.say('つないでいます…', 2); } return; } ui.show(true); head(); for (let k = 0; k < 4; k++) ui.chat(line());
    },
    /** 閉じた理由 */ why: '', close(why = '') { if (!on) return; W.why = why; clean(); on = null; G.tv = null; X.relamp(); G.cam.fix = null; G.cam.snap(); interior.pause(false); ui.show(false); if (why) hud.say(why, 3.5); X.keep(); },
    /** 国が変わった時 */ lost() { wait = null; if (on) W.close(); still.hide(); },
    step(dt) {
      if (!on) { if (wait && (wait.t -= dt) < 0) W.open(wait.i, wait.n); if ((next -= dt) < 0) { next = 3; const i = startedNow(L, clock.day, clock.hour); if (i >= 0) hud.say(`${RIVALS[i][0]}さんが、配信を始めました。スマホの「LIVE」で見られます。`, 4.5); } return; }
      const o = on, p = o.p; if (P.cops.level > 0) return W.close('警察が来たので、配信を閉じました。'); if (P.fight.hp < o.hp - 0.5) return W.close('なぐられました！ 配信を閉じました。'); o.hp = P.fight.hp; if (P.fight.out || G.mode !== 'walk' || G.dialog.open) return W.close(G.dialog.open ? '話しかけられたので、配信を閉じました。' : '配信を閉じました。'); if (X.phone.open) return W.close(); save.dev.batt = Math.max(0, save.dev.batt - dt * 0.04); if (save.dev.batt <= 0) return W.close('電話の電池が切れました。'); if (!G.crowd.list.includes(p) || p.down > 0 || p.dead) return W.close('配信が、とつぜん切れました。');
      if (o.song && (o.song.t -= dt) <= 0) { o.song.t += sound.blows[o.song.f](o.song.n++); if ((o.song.left -= 1.7) <= 0) o.song = null; }
      o.t += dt; o.R.t += dt; coolScenes(o.R, dt); if (o.act > 0) o.act -= dt; if (o.fast > 0 && (o.fast -= dt) <= 0) p.pace = 1.12; if (o.twin) { const q = o.twin; q.v = 0; if (q.clip !== p.clip) q.clip = p.clip; } if (!o.walk && o.act <= 0) o.clip = 'idle'; const e = o.show.step(dt); if (e) { act(e); if (e.up) for (let k = 0; k < 2; k++) o.burst.push('up'); }
      if ((o.hush -= dt) <= 0) ui.say(''); const base = W.seen(o.i); o.v += (base * (0.8 + o.show.hype * 0.7) - o.v) * Math.min(1, dt * 0.15); o.R.v = o.v; ui.seen(o.v); if ((o.chat -= dt) < 0) { o.chat = Math.max(0.34, (2.6 / (1 + Math.log10(1 + o.v) * 1.1)) * (0.6 + Math.random())); ui.chat(line()); }
      if ((o.pay -= dt) < 0) { o.pay = 7 + Math.random() * 60 / (1 + Math.log10(1 + o.v)); const y = pick(G.land.base === 'us' ? [150, 300, 450, 750, 1500, 1500, 3000, 7500, 15_000] : [100, 200, 300, 500, 1000, 1000, 3000, 5000, 10_000]), q = line(), g = giftOf(y); ui.chat({ who: q.who, text: g ? `${g[2]}を贈りました！` : q.text, yen: P.$(y) }); if (g && y >= 1000) ui.gift(g[1], q.who, g[2], P.$(y)); }
      const c = here(); if (o.walk && Math.hypot(p.x - c.x, p.z - c.z) > FAR) { ui.cut(); if (!stage()) return W.close('電波が悪くて、切れました。'); ui.say('…よし、場所を変えました！'); o.hush = 3; } look(dt);
    },
  }; const no0 = () => (on ? '' : no()); return W;
}
