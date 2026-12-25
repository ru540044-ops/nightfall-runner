// 遊び場のまとめ役: 入る・受付・人・相手を選ぶ・終わった時のごほうび。遊びの中身は 1 つ 1 ファイル（bowling.js など）
import { buildRoom } from '../../world/home/build.js';
import { FUN, casinoOf, funDoors, funOpen } from '../../world/fun/sites.js';
import { FUNS } from '../../world/fun/plans.js';
import { TOYS } from '../../world/fun/parts.js';
import { FUNS2 } from '../../world/fun/plans2.js';
import { TOYS2 } from '../../world/fun/parts2.js';
import { TOYS3 } from '../../world/fun/parts3.js';
import { UP } from '../room.js';
import { createBowling } from './bowling.js';
import { createDarts } from './darts.js';
import { createPool } from './pool.js';
import { createBatting } from './batting.js';
import { createCinema } from './cinema.js';
import { createLive } from './livehouse.js';
import { createCasino } from './casino.js';
import { createAquarium } from './aquarium.js';
import { createPark } from './park.js';
import { createGolf } from './golf.js';
import { PK_TOYS, createPk } from './pk.js';

const GAMES = { bowl: createBowling, dart: createDarts, pool: createPool, bat: createBatting, ticket: createCinema, stage: createLive, sea: createAquarium, park: createPark, golf: createGolf, pk: createPk, ...Object.fromEntries(['slot', 'bj', 'roul'].map((k) => [k, (F) => createCasino(F, k)])) }, PLANS = { ...FUNS, ...FUNS2 };
const RIVAL = [['ゲンさん', 'manA'], ['アヤ', 'ladyC'], ['タクヤ', 'tee'], ['ミホ', 'sporty']];
export function createFun(X, P) {
  const { G, save, hud, dialog, clock, sound, toys, fun: ui, studio } = X, R = P.rooms, act = (label, f) => ({ what: 'act', label, f }); let doors = [], halls = [], title = '', id = '', Q = null, folk = [], game = null, was = false; const games = {}; toys.use({ ...TOYS, ...TOYS2, ...TOYS3, ...PK_TOYS });
  const play = (p, clip) => { if (p.clip === clip) return; p.from = p.clip; p.fromT = p.t; p.blend = 0; p.clip = clip; p.t = 0; }, clock2 = (h) => `${h > 24 ? '翌 ' + (h - 24) : h}:00`, O = () => R.data.at;
  const F = {
    X, P, ui, toys, play, UP, get on() { return !!id; }, get id() { return id; }, get title() { return title; }, get plan() { return Q; }, get game() { return game; }, get folk() { return folk; }, /** 手に持つ物（バット） */ get arm() { return game?.arm || ''; }, get doors() { return doors; }, games,
    lay() { doors = funDoors(G.land.id); halls = []; },
    /** 近くの看板から、カジノの入口を見つける */ signs(list) { halls = G.land.id === 'us' ? list.map(casinoOf).filter(Boolean) : []; }, get halls() { return halls; }, /** ゴルフの受付（地図の印） */ get tees() { return G.land?.id === 'jp' ? [F.of('golf').course()[0].tee] : []; },
    door(m) { if (G.land.real) return null; const g = F.of('park').near(m) || F.of('golf').door(m) || F.of('pk').door(m); if (g) return g; if (m.y > 3) return null; for (const h of halls) if (Math.hypot(h.x - m.x, h.z - m.z) < 3.4) return act(`${h.name}に入る`, () => F.enter(h)); const d = doors.find((q) => Math.hypot(q.x - m.x, q.z - m.z) < 2.3); return d ? act(`${d.name || FUN[d.id].name}に入る`, () => F.enter(d)) : null; },
    enter(d) {
      const V = FUN[d.id], [a, b] = V.hours; title = d.name || V.name; if (P.cops.level > 0) return hud.say('警察に追われている間は、入れません。', 3); if (!funOpen(d.id, clock.hour)) return hud.say(`${V.name}は閉まっています。（${clock2(a)}〜${clock2(b)}）`, 4);
      R.from([d.x, 0.2, d.z, d.yaw]); sound.bell(); P.fade(title, d.en || V.en, 0.9, () => {
        id = d.id; Q = PLANS[id]; const o = [d.x - Q.door[0], UP, d.z - Q.door[1]]; folk = [...Q.staff.map((q) => [q, 0]), ...Q.guests.map((q) => [q, 1]), ...(Q.band || []).map((q) => [q, 2])].map(([[k0, x, z, yaw = 0, c, l], g]) => { const sit = k0 === 'sit', kind = sit || g === 2 && k0 === 'sit' ? c : k0; G.people.kind(kind); const clip = sit ? 'sit' : g === 2 ? c : g ? 'idle2' : 'idle'; return { kind, x: o[0] + x, y: UP + (sit ? 0.02 : 0) + (g === 2 ? Q.rise || 0 : 0), z: o[2] + z, yaw, home: yaw, clip, base: clip, t: x * 1.7 + z, fromT: 0, blend: 1, from: null, size: 1, skin: 1, top: g ? undefined : c, low: g ? undefined : l, hair: null, sit, role: g }; });
        R.open(buildRoom(Q, Q.tone, o, 'fun' + id), { x: d.x, z: d.z, view: Q.view, lit: 1, stand: 1.4, near: F.near, people: F.people, step: F.step, leave: F.leave }); hud.say(`「${V.hi}」`, 4); if (id === 'aqua') F.of('sea').enter();
      });
    },
    leave() { F.stop(); id = ''; Q = null; folk = []; toys.clear(); }, exit() { P.fade('', '', 0.5, () => R.back()); },
    /** 部屋の中の座標 → 世界 */
    at: (x, y, z) => { const o = O(); return [o[0] + x, UP + y, o[2] + z]; },
    /** 遊びのカメラ。部屋の中の座標で、(x, y, z) から (tx, ty, tz) を見る。fov = 縦の角度、または [縦, 横に必ず入れる角度] */
    cam(x, y, z, tx, ty, tz, fov = 55) { const o = O(), c = (G.cam.fix ||= {}); c.x = o[0] + x; c.y = UP + y; c.z = o[2] + z; c.tx = o[0] + tx; c.ty = UP + ty; c.tz = o[2] + tz; c.fov = fov.length ? Math.min(84, Math.max(fov[0], (Math.atan(Math.tan((fov[1] * Math.PI) / 360) / (innerWidth / innerHeight)) * 360) / Math.PI)) : fov * (innerHeight > innerWidth ? 1.28 : 1); },
    put(x, z, yaw, y = 0) { const m = G.me, o = O(); m.y = UP + y; m.x = o[0] + x; m.z = o[2] + z; m.vx = m.vz = 0; m.speed = 0; m.yaw = yaw; },
    near(m) {
      if (game) return game.near?.(m) || null; if (R.atDoor(m, 1)) return act('外に出る', F.exit); const o = O(), r = id === 'casino' && P.raids.night.casino(m, o); if (r) return r; let b = null, d = 1.5; for (const [k, x, z, t] of Q.spots) { const v = Math.hypot(o[0] + x - m.x, o[2] + z - m.z); if (v < d) { d = v; b = act(t, () => F.open(k)); } } return b;
    },
    of: (k) => (games[k] ||= GAMES[k]?.(F)),
    open(k) { if (SPOT[k]) return SPOT[k](); const g = F.of(k); if (!g) return hud.say('ただいま、準備中です。', 2.5); g.ask(); },
    /** 窓を出す */
    talk(who, text, picks) { dialog.show({ who, text, picks, near: { x: G.me.x, z: G.me.z } }); },
    /** 相手: 友だちがいれば友だち。いなければ店の常連 */
    rival() { const p = P.pals.pal, f = p && save.friends[p.pal]; if (f) return { name: f.name, id: p.pal, kind: f.kind, skill: 0.45 + Math.random() * 0.25 }; const [name, kind] = RIVAL[Math.floor(Math.random() * RIVAL.length)]; return { name, kind, skill: 0.4 + Math.random() * 0.35 }; },
    /** 払って始める */
    pay(yen, f) { if (P.pay(yen)) { dialog.close(); f(); } else F.talk('受付', 'お金が足りません。仕事をして、かせぎましょう。', [{ t: 'わかった' }]); },
    begin(g, title, quit, wide = false) { game = g; was = G.cam.first; G.me.act = null; ui.show(title, quit, wide); },
    stop() { if (!game) return; const g = game; game = null; g.stop?.(); ui.hide(); G.cam.fix = null; G.cam.first = was; G.cam.snap(); G.me.act = null; toys.begin(); toys.end(); },
    /** 終わり。r = { key 記録の名前, score, text, mood, win, unit } */
    async end(r) {
      const pic = r.post && save.dev.batt > 0 ? await Promise.race([studio.now(540, 675, 0).then((s) => s.small, () => null), new Promise((ok) => setTimeout(ok, 1500, null))]) : null; if (!game) return;
      const best = (save.best ||= {}), top = r.key && r.score > (best[r.key] || 0); if (top) best[r.key] = r.score; save.mood = Math.min(100, save.mood + (r.mood ?? 10)); save.food = Math.max(0, save.food - (r.hungry ?? 4)); clock.pass(r.hours ?? 0.4); P.treat({ mood: r.mood ?? 10 }); P.sns.event('fun', { g: (id && title) || r.place || '' }); F.stop(); X.keep();
      F.talk(r.who || (id && title) || '', r.text + (top ? '\n自分の最高記録です！' : r.key ? `\n最高記録は ${best[r.key] || 0}${r.unit || ' 点'}です。` : ''), [...(r.again ? [{ t: 'もう一度', f: r.again }] : []), ...(pic ? [{ t: '写真と結果を、SNS にのせる', f: () => { P.sns.post({ small: pic, place: (id && title) || r.place || '', kind: 'fun', score: Math.min(96, 50 + (r.shine || 0) * 45) }, r.post); } }] : []), { t: 'おわり' }]);
    },
    step(dt) {
      const m = G.me; ui.step(dt); toys.begin(); if (id === 'aqua') F.of('sea').always(dt); game?.step?.(dt); toys.end();
      for (const p of folk) { p.t += dt; if (p.blend < 1) p.blend = Math.min(1, p.blend + dt * 4); if (p.sit || p.role === 2) continue; if (p.hold > 0 && (p.hold -= dt) <= 0) play(p, p.base); const d = Math.hypot(m.x - p.x, m.z - p.z), a = !p.role && d < 4 ? Math.atan2(m.x - p.x, m.z - p.z) : p.home; let q = a - p.yaw; q -= Math.round(q / 6.28319) * 6.28319; p.yaw += q * Math.min(1, dt * 4); if (!p.role && d < 3 && !p.met) { p.met = 1; play(p, 'bow'); p.hold = 1.8; } }
    },
    /** 外の遊び（遊園地・ゴルフ） */ outside(dt) { if (id) return; if (game) { ui.step(dt); game.step(dt); } else if (G.mode === 'walk' || G.mode === 'car') F.of('park').idle(dt); },
    people(people, D) { for (const p of folk) people.add(p, D(p), p.from); game?.people?.(people, D); },
  };
  const SPOT = {
    info: () => id === 'aqua' ? F.of('sea').look('tank') : F.talk(title, `${FUN[id].hi}\n${{ bowl: 'ボウリングは、足もとの矢印が揺れるのを見て、投げる時を決めます。スティックで立つ所を変えられます。', bat: '球がベースの上に来た時に、押してください。早いと左、おそいと右に飛びます。', casino: '1 日に負けられる額には、上限があります。使うのは、ゲームの中のお金だけです。', live: '夜の 6 時から、バンドの演奏があります。歌いたい人は、ステージへどうぞ。' }[id] || ''}`, [{ t: 'ありがとう' }]),
    seat: () => F.open('ticket'), ...Object.fromEntries(['tank', 'reef', 'jelly', 'ice'].map((k) => [k, () => F.of('sea').look(k)])), watch: () => F.of('stage').watch(), sing: () => F.of('stage').sing(),
    drink: () => F.talk('バー', 'のどが、かわいたでしょう。', [{ t: 'オレンジジュース', note: P.$(400), f: () => F.pay(400, () => { save.mood = Math.min(100, save.mood + 6); save.food = Math.min(100, save.food + 4); hud.say('冷たくて、おいしい！', 2.5); }) }, { t: 'クリームソーダ', note: P.$(600), f: () => F.pay(600, () => { save.mood = Math.min(100, save.mood + 9); save.food = Math.min(100, save.food + 6); hud.say('緑のソーダに、アイスが浮かんでいます。', 2.5); }) }, { t: 'やめる' }]),
  };
  return F;
}
