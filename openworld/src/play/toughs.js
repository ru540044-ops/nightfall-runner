// 街のヤンキー・ギャング: たむろ → 寄ってくる →「金を貸せ」→ 払う・断る・逃げる・銃を見せる → けんか。crowd の人として動く
import { demandOf } from './fight-rules.js';
import { alleyAround, spotAround } from './spots.js';
import { CHANCE, MOST, SIGHT, crewOf, dropOf, groupsAt, lineFor, refuse, roughness, shotChance, showGun } from './tough-rules.js';
import { CHUNK_D, CHUNK_W } from '../world/jp/grid.js';

const HANG = { jp: ['squat', 'idle2', 'squat', 'phone'], us: ['idle2', 'talk', 'listen', 'phone'] };
export function createToughs(X, P) {
  const { G, save, hud, dialog, clock, sound } = X, F = P.fight, R = F.react; let crews = [], wait = 3, peace = -1, id = 0, eye = 0; const now = () => clock.day * 24 + clock.hour, say = (g, k, p = g.men[0], kind = 'bad') => F.bub.say(p, lineFor(G.land.base, k), 2.8, kind), alive = (g) => g.men.filter((p) => !p.beat && !(p.fear > 0));
  const T = {
    get list() { return crews; }, get count() { return crews.reduce((a, g) => a + g.men.length, 0); }, zone: (x, z) => G.land.zoneAt(x, z),
    /** この場所に、1 組おく（テストと、ふつうの出現で同じ物を使う） */
    put(at, men = crewOf(G.land.base, clock.hour)) {
      const g = { id: ++id, x: at.x, z: at.z, yaw: at.yaw || 0, mode: 'hang', rolled: false, men: [], t: 0 }; men.forEach((q, i) => {
        const a = g.yaw + (i - (men.length - 1) / 2) * 1.15, r = 1.05, x = at.x - Math.sin(g.yaw) * 0.3 + Math.sin(a) * r, z = at.z - Math.cos(g.yaw) * 0.3 + Math.cos(a) * r, n = G.land.roads.nearest(x, z), h = HANG[G.land.base], clip = q.arm ? 'idle2' : h[Math.floor(q.seed * 97 + i) % h.length];
        const p = { ...q, id: `t${g.id}-${i}`, x, z, y: 0.14, yaw: Math.atan2(at.x - x, at.z - z) + (q.seed - 0.5), j: 0, n, sx: 1, sz: 1, from: 0, tx: x, tz: z, leg: { t: 'along', d: 0, n, sx: 1, sz: 1 }, state: 'stay', still: 'idle', hold: 0, v: 0, pace: 1.3, clip, home: { x, z, clip }, t: q.seed * 4, from2: null, fromT: 0, blend: 1, phone: false, dodge: 0, fear: 0, down: 0, crossed: false, bag: -1, tough: 1, keep: 1, crew: g, hp: q.max, pow: q.boss ? 0.75 : 0.5, club: q.arm === 'bat' || q.arm === 'sword', gunner: q.arm === 'pistol', shoot: 1.2, mind };
        if (p.gunner) { p.hide = 'pistol'; p.arm = ''; } if (q.arm) G.people.arms.warm(q.arm); G.solids.push(p, 0.35, 0.6, 1.7); G.crowd.list.push(p); g.men.push(p);
      }); crews.push(g); return g;
    },
    clear() { for (const g of crews) for (const p of g.men) p.keep = 0; crews = []; wait = 3; },
    /** 話しかけた時 */ talk(p) { const g = p.crew; if (g.mode === 'hang' || g.mode === 'come') ask(g); },
    calm(h = 3) { peace = now() + h; },
    /** お金をまかれた時: 近くの組は、からむのをやめる。戻り値 = 拾いに行ける人 */
    lure(x, z, r) { const out = []; for (const g of crews) { if (g.mode === 'gone' || g.mode === 'ask' || !g.men.some((p) => Math.hypot(p.x - x, p.z - z) < r)) continue; if (g.mode !== 'hang') T.calm(0.6); leave(g); for (const p of g.men) if (!p.beat && !(p.down > 0) && !p.dead) out.push(p); } return out; },
    step(dt) {
      const m = G.me, L = G.land; for (let i = crews.length - 1; i >= 0; i--) { const g = crews[i]; const gx = g.men[0].x - m.x, gz = g.men[0].z - m.z, gd = Math.hypot(gx, gz); if (gd > 105 || (gd > 50 && g.mode === 'hang' && -Math.sin(G.cam.yaw) * gx - Math.cos(G.cam.yaw) * gz < 0) || (g.mode === 'gone' && (g.t += dt) > 12)) { for (const p of g.men) p.keep = 0; crews.splice(i, 1); continue; } run(g, dt); }
      // 話しかけられたら、相手の方へ向く
      if (eye > 0 && dialog.open && dialog.at.near?.tough) { eye -= dt; const p = dialog.at.near, f = Math.atan2(p.x - m.x, p.z - m.z), w = (a) => a - Math.round(a / 6.28319) * 6.28319, k = Math.min(1, dt * 9); m.yaw += w(f - m.yaw) * k; G.cam.yaw += w(f + Math.PI + 0.35 - G.cam.yaw) * k; G.cam.pitch += (-0.08 - G.cam.pitch) * k; }
      if ((wait -= dt) > 0 || G.mode === 'fly' || G.mode === 'train' || G.room) return; wait = 2.5; if (T.count > MOST - 4 || crews.length >= groupsAt(L.id, L.zoneAt(m.x, m.z), clock.hour)) return;
      const a = Math.random() < 0.3 ? alleyAround(L, Math.random, m.x, m.z, 38, 78) : onWay(m), d = Math.hypot(a.x - m.x, a.z - m.z), dx = a.x - m.x, dz = a.z - m.z, ahead = -Math.sin(G.cam.yaw) * dx - Math.cos(G.cam.yaw) * dz > 0; if (d < 28 || d > 95 || !roughness(L.id, L.zoneAt(a.x, a.z)) || crews.some((g) => Math.hypot(g.x - a.x, g.z - a.z) < 30) || !G.loaded.has(Math.floor(a.x / CHUNK_W) + ',' + Math.floor(a.z / CHUNK_D)) || (ahead && d < 60 && G.solids.ray(m.x, 1.6, m.z, a.x, 1.5, a.z) > 0.95)) { wait = 0.4; return; } T.put(a);
    },
  };
  /** 歩いて行く先の歩道。進む向きの線に、いちばん近い角を選ぶ */
  function onWay(m) { const v = Math.hypot(m.vx, m.vz), sx = v > 0.6 ? m.vx / v : -Math.sin(G.cam.yaw), sz = v > 0.6 ? m.vz / v : -Math.cos(G.cam.yaw); let best = null, e = 1e9; for (let i = 0; i < 10; i++) { const a = spotAround(G.land, Math.random, m.x, m.z, 34, 80), dx = a.x - m.x, dz = a.z - m.z, f = dx * sx + dz * sz, w = Math.abs(dx * sz - dz * sx) + (f < 20 ? 60 : 0); if (w < e) { e = w; best = a; } } return best; }
  const free = () => F.ready && !(P.cops.level > 0) && now() > peace;
  /** 組の気持ち */
  function run(g, dt) {
    const m = G.me, b = g.men[0], d = Math.min(...g.men.map((p) => Math.hypot(p.x - m.x, p.z - m.z))); g.t += dt;
    if (g.mode === 'hang') { if (!g.rolled && d < SIGHT && free() && G.solids.ray(b.x, 1.4, b.z, m.x, m.y + 1.3, m.z) > 0.96) { g.rolled = true; g.t = 0; if (Math.random() < CHANCE) { g.mode = 'come'; say(g, 'stop'); sound.blip(0); } else if (Math.random() < 0.6) say(g, 'look', b, ''); } else if (g.rolled && d > 40) g.rolled = false; }
    else if (g.mode === 'come') { if (!alive(g).length) return end(g); if (d > 26 || g.t > 14 || !me().ok) { say(g, 'leave'); return leave(g); } if (G.me.speed > 4 && !g.ran) { g.ran = 1; say(g, 'chase'); } if (d < 2 && F.ready) ask(g); }
    else if (g.mode === 'fight') { const L = alive(g); if (!L.length) { if (g.men.some((p) => p.beat)) { hud.say('けんかに勝ちました！', 3); P.sns.event('win'); save.stats.wins = (save.stats.wins || 0) + 1; } return end(g); } if (g.men.length > 2 && L.length === 1 && !g.scared) { g.scared = 1; if (!L[0].boss && Math.random() < 0.6) { say(g, 'run', L[0]); L[0].keep = 0; R.flee(L[0], 14); } } if (!L.some((p) => p.mad > 0)) { say(g, 'leave', L[0]); leave(g); } }
  }
  const me = () => ({ ok: G.mode === 'walk' && !G.room && !F.out && !G.hid }), end = (g) => { g.mode = 'gone'; g.t = 0; }, leave = (g) => { g.mode = 'back'; g.t = 0; g.rolled = true; for (const p of g.men) { p.mad = 0; p.blow = null; if (p.hide) p.arm = ''; } };
  const brawl = (g, k = 'fight') => { if (g.mode === 'fight') return; g.mode = 'fight'; g.t = 0; say(g, k, alive(g)[0] || g.men[0]); for (const p of g.men) if (!(p.down > 0) && !p.beat) { R.anger(p, 26); p.angry = 1; p.mind = mind; if (p.hide) { p.arm = p.hide; p.shoot = 1.1; } } };
  const flee = (g) => { say(g, 'run'); for (const p of g.men) if (!(p.down > 0)) { p.keep = 0; p.mad = 0; R.flee(p, 14); } end(g); };
  /** 「金を貸せ」 */
  function ask(g) {
    const b = g.men[0], land = G.land.base, y = demandOf(save.yen, Math.random, land === 'us' ? 750 : 500), pay = Math.min(y, save.yen); g.mode = 'ask'; g.t = 0; let done = false; const once = (f) => () => { if (done) return; done = true; dialog.close(); f(); }; if (b.hide) { b.arm = b.hide; b.point = 1; }
    const refused = () => { const r = refuse(); if (r === 'fight') brawl(g); else { say(g, 'leave'); T.calm(0.7); leave(g); } };
    eye = 0.45; dialog.show({ aside: true, who: lineFor(land, 'name'), text: lineFor(land, 'ask').replace('{y}', P.$(y)), near: b, close: () => { if (done) return; done = true; brawl(g, 'chase'); }, picks: [
      { t: pay < y ? 'あるだけ払う' : '払う', note: P.$(pay), f: once(() => { save.yen -= pay; sound.cash(); F.bub.say(b, lineFor(land, pay < y ? 'poor' : 'paid'), 3, 'bad'); T.calm(4); leave(g); P.sns.event('paid'); }) }, { t: 'ことわる', f: once(refused) }, { t: 'なぐる', f: once(() => { brawl(g); X.I.once.add('hit'); G.me.yaw = Math.atan2(b.x - G.me.x, b.z - G.me.z); }) },
      ...(P.arms.owns ? [{ t: '銃を見せる', f: once(() => { const k = save.arms.have.find((q) => q === 'pistol') || save.arms.have.find((q) => q === 'shotgun' || q === 'ak'); save.arms.now = k; G.people.arms.warm(k); sound.blows.draw(); if (showGun(!!b.hide) === 'run') flee(g); else brawl(g); }) }] : []), { t: '走って逃げる', f: once(() => brawl(g, 'chase')) }] });
  }
  /** 1 人ぶんの動き（crowd から呼ばれる） */
  function mind(p, dt, play, env) {
    const g = p.crew, m = G.me; env.mates = g.men; if (!p.keep || p.fear > 0 && g.mode !== 'fight') { p.keep = 0; return R.mind(p, dt, play, env); } if (g.mode === 'fight' && p.gunner && !(p.stun > 0) && !(p.up > 0) && !(p.duck > 0) && p.mad > 0) return shoot(p, dt, play, env); if (R.mind(p, dt, play, env)) return true;
    const i = g.men.indexOf(p); if (g.mode === 'come' || g.mode === 'ask') { const f = Math.atan2(g.men[0].x - m.x, g.men[0].z - m.z), a = i === 0 ? f : f + (i % 2 ? 1 : -1) * (0.75 + (i > 2 ? 0.5 : 0)), r = 1.35, tx = i === 0 ? m.x : m.x + Math.sin(a) * r, tz = i === 0 ? m.z : m.z + Math.cos(a) * r, d = Math.hypot(tx - p.x, tz - p.z), far = Math.hypot(m.x - p.x, m.z - p.z); if (d > (i === 0 ? 1.45 : 0.35) && far > 1.1) { R.go(p, tx, tz, far > 5 ? (g.ran ? 5.2 : 3) : 1.7, dt, env); play(p, p.v > 2.5 ? 'jog' : 'walk'); } else { p.v = 0; R.turn(p, m.x, m.z, dt); R.settle(p, dt, env); play(p, i === 0 && p.point && g.mode === 'ask' ? 'aim' : i === 0 && g.mode === 'ask' ? 'talk' : 'idle2'); } return true; }
    if (g.mode === 'back') { const d = Math.hypot(p.home.x - p.x, p.home.z - p.z); if (d > 0.5 && g.t < 25) { R.go(p, p.home.x, p.home.z, 1.3, dt, env); play(p, 'walk'); return true; } } p.v = 0; R.settle(p, dt, env); if (g.mode === 'hang' && g.rolled && Math.hypot(m.x - p.x, m.z - p.z) < 12 && p.home.clip !== 'squat') R.turn(p, m.x, m.z, dt, 3); play(p, p.home.clip); return true;
  }
  /** 銃を持った頭: 少し離れて、ときどき撃つ */
  function shoot(p, dt, play, env) {
    const m = G.me, d = Math.hypot(m.x - p.x, m.z - p.z), clear = G.solids.ray(p.x, (p.y || 0) + 1.4, p.z, m.x, m.y + 1.3, m.z) > 0.97; p.mad -= dt * (d > 30 ? 4 : 1); p.shoot -= dt; p.kick = Math.max(0, (p.kick || 0) - dt * 7); if (!me().ok) p.mad -= dt * 4; if (p.mad <= 0) return false; if (d > 9 || !clear) { R.go(p, m.x, m.z, 3.4, dt, env); play(p, p.v > 2.6 ? 'run' : 'walk'); return true; } p.v = 0; R.turn(p, m.x, m.z, dt); R.settle(p, dt, env); play(p, 'aim');
    if (p.shoot <= 0 && F.ready) { p.shoot = 1.5 + Math.random() * 1.3; p.kick = 1; F.shotAt(p, Math.random() < shotChance(d, G.me.speed || 0)); } return true;
  }
  F.onTough = (p) => { const g = p.crew; if (!g || g.mode === 'fight') return; if (g.mode === 'hang' || g.mode === 'back') F.crime(1, p); if (dialog.at?.near === g.men[0]) dialog.close(); brawl(g); };
  F.onDown = (p) => { if (!p.tough || p.beat) return; p.beat = 1; p.keep = 0; P.earn(dropOf(G.land.base, p.boss), `${lineFor(G.land.base, 'name')}が落としたお金`); };
  F.onAim = (p) => { const g = p.crew; if (!g || g.mode === 'gone') return false; if (p.gunner && g.mode !== 'fight' && Math.random() < 0.5) { brawl(g); return true; } if (g.mode === 'fight' && p.gunner) return true; if (g.mode !== 'fight') { for (const q of g.men) if (q !== p && !(q.down > 0)) { q.keep = 0; R.flee(q, 12); } end(g); } p.keep = 0; return false; };
  F.onKo = (by, lost) => { if (!by?.tough) return; T.calm(4); for (const g of crews) if (g.mode === 'fight') { if (lost) say(g, 'win', by); leave(g); } }; return T;
}
