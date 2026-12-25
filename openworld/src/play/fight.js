// けんかのまとめ役: 殴る・蹴る・振る・撃つ・向ける・痛い・倒れる・手配。血と死ぬ事は death.js。子どもには、何も当たらない
import { Vector3 } from 'three';
import { createReact } from '../life/react.js';
import { BEND } from '../world/bend.js';
import { createSparks } from '../render/sparks.js';
import { createBubbles } from '../ui/bubbles.js';
import { createFightUi } from '../ui/fight.js';
import { ARMS, HEAT, HP, MOVES, inFront, isKid, lineHit, lossOf, nextMove, reactOf } from './fight-rules.js';
import { AUTO } from './cash-rules.js';
import { createDeath } from './death.js';
import { bloodOf, edgeOf } from './death-rules.js';
import { spotAround } from './spots.js';

const OUCH = ['痛っ！', 'なにするんだ！', 'やめてください！', 'うわっ！', '警察呼ぶぞ！'], ANGRY = ['やったな！', '上等だ、来い！', 'ふざけんな！'], BEG = ['か、金出すから許して！', '撃たないで！ お金なら出します！', 'わ、わかった！ 全部あげるから！', 'ひいっ！ 財布はここです！', 'お願い、許してください！'], pick = (a) => a[Math.floor(Math.random() * a.length)];
export function createFight(X, P) {
  const { G, save, hud, sound, scene, camera, I, dialog } = X, B = sound.blows, sparks = createSparks(scene, camera), bub = createBubbles(hud.root, camera), ui = createFightUi(hud.root, X.touch.btns);
  let hp = HP.me, rest = 0, move = null, combo = 0, comboT = 0, queued = '', cool = 0, kick = 0, heat = 0, extra = 0, look = 0, aimed = 0, out = 0, calls = []; const pushed = new Set(), show = { on: false, gun: false, name: '', ammo: '', hp: 100, aim: 0 };
  const me = { x: 0, y: 0, z: 0, ok: false }, react = createReact({ hit: (d, p, V) => S.hurt(d, p, V), foe: () => me });
  const S = {
    react, bub, sparks, get hp() { return hp; }, heal() { hp = HP.me; }, get death() { return death; }, get blood() { return blood; }, /** 自分の服のしみ */ get wound() { return death.on ? Math.max(0, 1 - hp / 100) * 0.95 : 0; }, get kick() { return kick; }, get out() { return out > 0; }, /** 自分の目で見ている時に、手元を描くか */ get hands() { return !!move || !!(P.arms.id && G.me.aim) || ((P.arms.club || P.cash.on) && out <= 0) || G.me.act === 'flinch'; }, /** 銃を前に向けているか */ get aiming() { return !!G.me.aim && P.arms.gun; }, mz: new Vector3(),
    /** 主人公が、今けんかできるか */
    get ready() { return G.mode === 'walk' && !G.room && !G.seat && !(P.hold > 0) && !P.busy && !G.lens && !dialog.open && !X.phone.open && !X.map.open && out <= 0; },
    /** 見ていた人がいるか。who = やられた本人は、数えない */
    seen(who) { const m = G.me; return !G.hid && (G.crowd.list.some((p) => p !== who && !p.follow && !p.keep && !(p.down > 0) && Math.hypot(p.x - m.x, p.z - m.z) < 24 && G.solids.ray(p.x, 1.5, p.z, m.x, m.y + 1.4, m.z) > 0.97) || G.traffic.cars.some((c) => Math.hypot(c.x - m.x, c.z - m.z) < 14)); },
    /** 手配。n = 重さ。同じ事を続けると、少しずつ重くなる */
    crime(n, who = null, loud = false) { const m = G.me; save.stats.crime = (save.stats.crime || 0) + 1; if (S.seen(who) || (loud && (G.crowd.list.some((p) => p !== who && !(p.down > 0) && !p.follow) || G.traffic.cars.some((c) => Math.hypot(c.x - m.x, c.z - m.z) < 70)))) S.report(n); else if (who && !isKid(who) && Math.random() < 0.35) calls.push({ t: 7 + Math.random() * 5, n, p: who }); },
    report(n) { if (P.cops.level <= 0) heat = extra = 0; if (n > heat) { P.cops.report(n - heat, 5); heat = n; extra = 0; } else if (++extra >= 5 && heat < 4) { extra = 0; heat++; P.cops.report(1, 1); } else P.cops.report(0, 5); },
    /** 人に当たった。(dx, dz) = 飛ぶ向き */
    strike(p, dmg, dx, dz, push, floor = false, by = 'fist') {
      p.max ||= HP.man; p.hp = (p.hp ?? p.max) - dmg; const l = Math.hypot(dx, dz) || 1; p.kx = (dx / l) * push; p.kz = (dz / l) * push; pushed.add(p); p.yaw = Math.atan2(-dx, -dz); p.talking = false; if (dialog.at?.near === p) dialog.close(); if (p.pal) P.pals.hurt(p); p.fx = G.me.x; p.fz = G.me.z;
      death.wound(p, by, dmg, dx, dz); if (p.hp <= 0 && death.kill(p, by, dx, dz)) return true;
      if (p.hp <= 0 || floor) { p.hp = p.max; p.up = p.duck = p.mad = p.stun = p.gawk = 0; p.blow = null; p.down = 5 + Math.random() * 3; p.t = 0; p.v = 0; B.fall(); S.onDown?.(p); return true; }
      react.stun(p, 0.5); const armed = !!P.arms.id, r = p.tough ? 'fight' : p.mad > 0 ? 'fight' : reactOf(p, armed); if (r === 'fight') { if (!(p.mad > 0)) bub.say(p, pick(ANGRY), 2, 'bad'); react.anger(p); p.stun = 0.5; } else { if (Math.random() < 0.8) bub.say(p, pick(OUCH), 2); if (r === 'cower') react.duck(p, 4 + Math.random() * 3); else p.fear = 9; p.stun = 0.5; } return false;
    },
    /** まわりの人: 近い人は逃げて、少し離れた人は見たり、スマホで撮ったりする */
    stir(x, z, r = 5, gun = false) { G.crowd.scare(x, z, r, gun ? 11 : 6); if (gun) return; for (const p of G.crowd.list) { const d = Math.hypot(p.x - x, p.z - z); if (d >= r && d < 15 && p.seed > 0.45 && !p.tough && !isKid(p)) react.gawk(p, 5 + p.seed * 5, p.seed > 0.68); } },
    /** 主人公がなぐられた */
    hurt(dmg, by = null, V = null) { if (out > 0 || G.mode !== 'walk' || P.admin?.power.god) return; hp -= dmg; rest = 0; ui.flash(); B.ouch(); if (by) blood.burst(G.me.x, G.me.y + 1.35, G.me.z, G.me.x - by.x, G.me.z - by.z, Math.min(0.5, dmg / 40)); G.cam.shake = Math.min(1.2, 0.3 + dmg * 0.03); const m = G.me; if (by) { const dx = m.x - by.x, dz = m.z - by.z, l = Math.hypot(dx, dz) || 1, k = V === MOVES.kick ? 4 : 1.6; m.vx += (dx / l) * k; m.vz += (dz / l) * k; } sparks.star(m.x, m.y + 1.4, m.z, 0.8); if (!move && Math.random() < 0.4) m.play('flinch', 0.4); if (hp <= 0) S.ko(by); },
    /** 相手が撃った。hit = 当たった */
    shotAt(p, hit) { const m = G.me, s = Math.sin(p.yaw), c = Math.cos(p.yaw), a = { x: p.x + s * 0.8, y: (p.y || 0) + 1.42, z: p.z + c * 0.8 }, r = hit ? 0.1 : 0.9, b = { x: m.x + (Math.random() - 0.5) * r + (hit ? 0 : s * 5), y: m.y + 1.2 + (Math.random() - 0.3) * r, z: m.z + (Math.random() - 0.5) * r + (hit ? 0 : c * 5) }; B.shot('pistol', Math.min(0.8, Math.hypot(m.x - p.x, m.z - p.z) / 60)); sparks.muzzle(a, s, 0, c); sparks.line(a, b); G.crowd.scare(p.x, p.z, 30, 9); if (hit) S.hurt(17, p); else B.spark(); },
    ko(by) {
      P.sns.event('ko'); hp = 0; out = 9; move = null; G.me.aim = ''; G.me.play('down', 9); B.fall(); if (death.on) { blood.pool(G.me.x - Math.sin(G.me.yaw) * 0.7, G.me.y, G.me.z - Math.cos(G.me.yaw) * 0.7); ui.dead(true); } const lost = by?.tough ? lossOf(save.yen) : 0, lv = P.cops.level; for (const p of G.crowd.list) { p.mad = 0; p.blow = null; } S.onKo?.(by, lost); P.work.job && P.work.quit();
      P.after2(death.on ? 2.8 : 1.7, () => { ui.dead(false); if (lv >= 1) { out = 0; hp = HP.me; G.me.act = null; return P.cops.bust(Math.ceil(lv)); } P.fade('病院', lost ? `気を失っている間に、${P.$(lost)} を取られました。` : '目が覚めると、病院でした。', 3.2, () => { save.yen -= lost; hp = HP.me; out = 0; G.me.act = null; G.crowd.list.length = 0; X.clock.pass(2); P.wait = 1; if (P.civic.wake()) return hud.say('気がつくと、病院のベッドのそばでした。手当てをしてもらいました。', 5); const s = spotAround(G.land, Math.random, G.me.x, G.me.z, 130, 280); G.place([s.x, 0.2, s.z, 0]); P.wait = 1; hud.say('手当てをしてもらいました。', 3); }); });
    },
    reset() { hp = HP.me; out = 0; move = null; calls = []; heat = extra = 0; bub.clear(); pushed.clear(); ui.dead(false); P.arms?.away(); if (G.me) { G.me.aim = ''; G.me.act = null; } },
    step(dt) {
      const m = G.me; me.x = m.x; me.y = m.y; me.z = m.z; me.ok = out <= 0 && G.mode === 'walk' && !G.room && !(P.hold > 0); react.count(G.crowd.list); const ready = S.ready, W = P.arms.spec; cool -= dt; comboT -= dt; kick = Math.max(0, kick - dt * 7); rest += dt; if (rest > 6 && out <= 0) hp = Math.min(HP.me, hp + dt * 14); P.arms.step(dt); if (P.cops.level <= 0 && !calls.length) heat = 0;
      for (const p of pushed) { const q = Math.exp(-dt * 6); p.x += p.kx * dt; p.z += p.kz * dt; p.kx *= q; p.kz *= q; G.solids.push(p, 0.3, (p.y || 0) + 0.4, (p.y || 0) + 1.5); if (Math.hypot(p.kx, p.kz) < 0.2) pushed.delete(p); }
      for (let i = calls.length - 1; i >= 0; i--) { const c = calls[i]; c.t -= dt; if (c.p.dead) { calls.splice(i, 1); continue; } if (c.p.down > 0) c.t = Math.max(c.t, 2); if (c.t > 0) continue; calls.splice(i, 1); if (G.crowd.list.includes(c.p)) { bub.say(c.p, 'もしもし、警察ですか！？', 3); S.report(c.n); } }
      if (ready) { if (I.take('arm')) P.arms.next(); if (I.take('reset')) P.arms.load(); }
      if (move) swing(dt); m.aim = move ? '' : W?.gun ? (ready ? W.hold : '') : P.stream.film ? 'film' : ''; m.face = W?.gun ? G.cam.yaw + Math.PI : null; const aim = !!W?.gun && !!m.aim && !(m.clip === 'run' || m.clip === 'jog');
      if (ready && P.cash.on) { if (I.take('hit') || (save.cash <= AUTO && I.hold.has('hit'))) P.cash.toss(); if (I.take('kick')) P.cash.more(); }
      if (ready && I.take('kick')) begin('kick'); if (ready && W?.gun) { if ((I.take('hit') || (W.auto && I.hold.has('hit'))) && cool <= 0 && aim) fire(W); } else if (ready && I.take('hit')) begin('hit');
      look -= dt; if (look < 0) { look = 0.12; aimed = aim ? (point(W) ? 2 : 1) : 0; } show.on = G.mode === 'walk' && !G.room; show.gun = !!W?.gun; show.cash = P.cash.on; show.name = show.cash ? '札束' : W?.n || ''; show.ammo = show.cash ? `1 回 ${P.cash.name}` : P.arms.text; show.short = show.cash && P.cash.short; show.talk = dialog.open; show.hp = Math.max(0, hp); show.aim = aim ? aimed : 0; show.blood = edgeOf(hp, death.on); death.step(dt); ui.show(show); if (out > 0) out -= dt;
    },
    late(dt) { sparks.update(dt); blood.update(dt); bub.update(dt); },
  };
  const death = createDeath(X, P, S), blood = death.blood;
  /** 技を出す。出している間に押すと、次につながる */
  function begin(k) {
    if (move) { if (move.t > move.V.sec * 0.35) queued = k; return; } const m = G.me; if (!m.on) return; const club = P.arms.club, name = k === 'kick' ? 'kick' : nextMove(comboT > 0 ? combo : 0, club), V = MOVES[name], q = club && name === 'swing' ? ARMS[P.arms.id].quick || 1 : 1; combo = k === 'kick' ? 0 : ((comboT > 0 ? combo : 0) + 1) % 3; comboT = V.sec + 0.5;
    const t = foeNear(m, 3); if (t) { m.yaw = Math.atan2(t.x - m.x, t.z - m.z); const d = Math.hypot(t.x - m.x, t.z - m.z); if (d > 1.2) { const v = Math.min(5, (d - 1) * 3.4); m.vx += Math.sin(m.yaw) * v; m.vz += Math.cos(m.yaw) * v; } } else if (Math.hypot(I.x, I.y) < 0.2) m.yaw = G.cam.yaw + Math.PI; move = { V, t: 0, done: false, q, name }; m.act = null; m.clip = 'guard'; m.play(V.clip, V.sec * q); B.miss(name === 'swing' ? 1.4 : 1);
  }
  const solid = (p) => !(p.down > 0) && !p.hidden && !isKid(p);
  function foeNear(m, r) { const f = G.cam.yaw + Math.PI, a = Math.hypot(I.x, I.y) > 0.2 ? f - Math.atan2(I.x, I.y) : f; let b = null, s = 1e9; for (const p of G.crowd.list) { if (!solid(p) || p.follow) continue; const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz); if (d > r || Math.abs((p.y || 0) - m.y) > 1.2) continue; let w = Math.atan2(dx, dz) - a; w = Math.abs(w - Math.round(w / 6.28319) * 6.28319); if (w > 1.5) continue; const v = d + w * 0.8 - (p.mad > 0 ? 1 : 0); if (v < s) { s = v; b = p; } } return b; }
  function swing(dt) {
    const m = G.me; move.t += dt / move.q; const V = move.V; if (!move.done && move.t >= V.at) {
      move.done = true; const W = P.arms.club ? P.arms.spec : null, fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), many = move.name === 'swing' ? 3 : 1; let n = 0; const near = G.crowd.list.filter((p) => solid(p) && Math.abs((p.y || 0) - m.y) < 1.2 && inFront(m, m.yaw, p.x, p.z, V.reach, move.name === 'swing' ? 1.2 : 0.8)).sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z));
      for (const p of near) { if (n++ >= many) break; const kid = S.strike(p, W && move.name === 'swing' ? W.dmg : V.dmg, p.x - m.x + fx * 0.6, p.z - m.z + fz * 0.6, V.push, move.name === 'punch3' && p.hp < 14, move.name === 'swing' ? 'club' : 'fist'); void kid; sparks.star(m.x + (p.x - m.x) * 0.75, m.y + (move.name === 'kick' ? 1.05 : 1.45), m.z + (p.z - m.z) * 0.75, move.name === 'punch' || move.name === 'punch2' ? 0.85 : 1.25); if (move.name !== 'swing') B.hit(move.name === 'kick' || move.name === 'punch3' ? 1.2 : 0.9); else if (P.arms.id === 'bat') B.club(); else B.wood(); if (p.tough) { if (!p.angry) S.onTough?.(p); } else { S.crime(HEAT.hit, p); P.sns.event('fight'); } G.cam.shake = Math.max(G.cam.shake, 0.22); }
      if (n) S.stir(m.x, m.z); const u = P.cops.units.find((q) => q.man && !q.man.dead && inFront(m, m.yaw, q.man.x, q.man.z, V.reach, 0.8)); if (u && !n) { B.hit(1); sparks.star(u.man.x, m.y + 1.4, u.man.z); u.man.stun = 2.2; if (move.name === 'swing') death.cop(u, W.dmg, u.man.x - m.x, u.man.z - m.z, 'club'); S.report(Math.min(5, heat + 1)); }
    } if (move.t >= V.sec) { move = null; const q = queued; queued = ''; if (q && S.ready) begin(q); }
  }
  /** いま、ねらいの先にいる人。銃を向けられた人は、手を上げる */
  const N = {}, D = { x: 0, y: 0, z: 0 }, aimDir = () => { const c = Math.cos(G.cam.pitch); D.x = -Math.sin(G.cam.yaw) * c; D.y = Math.sin(G.cam.pitch); D.z = -Math.cos(G.cam.yaw) * c; return D; };
  function point(W) {
    const m = G.me, d = aimDir(), f = Math.atan2(d.x, d.z); let hit = null, best = 0.09; for (const p of G.crowd.list) {
      if (p.down > 0 || p.follow || p.hidden) continue; const dx = p.x - m.x, dz = p.z - m.z, q = Math.hypot(dx, dz); if (q > W.range * 0.8) continue; BEND.near(camera.at, p, N); let a = Math.atan2(N.x - camera.at.x, N.z - camera.at.z) - f; a = Math.abs(a - Math.round(a / 6.28319) * 6.28319); if (a > 0.32) continue; if (G.solids.ray(m.x, m.y + 1.4, m.z, p.x, (p.y || 0) + 1.3, p.z) < 0.97) continue; if (isKid(p)) { if (q < 13) { p.fear = Math.max(p.fear, 5); p.fx = m.x; p.fz = m.z; if (p.state === 'stay') p.state = 'walk'; } continue; } if (a < best) { best = a; hit = p; } if (q < 13 && !(p.fear > 0 && q > 6)) threat(p);
    } for (const u of P.cops.units) if (u.man && !u.man.dead) { const dx = u.man.x - m.x, dz = u.man.z - m.z; if (Math.hypot(dx, dz) < 20) S.report(3); } return hit;
  }
  function threat(p) { if (p.tough && S.onAim?.(p)) return; if (react.raise(p, 1.6)) { if (!p.begged) { p.begged = 1; bub.say(p, pick(BEG), 3.4); B.ouch && sound.blip(0); S.crime(HEAT.mug, p); P.sns.event('mug'); } } }
  function fire(W) {
    cool = W.gap; if (!P.arms.use()) return; const m = G.me, d = aimDir(), o = camera.at, near = (p) => BEND.near(o, p, {}), skip = Math.hypot(o.x - m.x, o.z - m.z) + 0.3; kick = 1; G.cam.shake = Math.max(G.cam.shake, W.kick * 0.5); G.cam.pitch = Math.min(1.1, G.cam.pitch + W.kick * 0.012); B.shot(P.arms.id); const v = BEND.un(S.mz, {}), from = { x: v.x, y: v.y, z: v.z }; if (Math.hypot(v.x - m.x, v.z - m.z) > 2) { from.x = m.x + Math.sin(m.yaw) * 0.8; from.y = m.y + 1.4; from.z = m.z + Math.cos(m.yaw) * 0.8; } sparks.muzzle(from, Math.sin(m.yaw), 0, Math.cos(m.yaw), W.kick > 0.8 ? 1.5 : 1); const hits = new Map();
    // 画面のまん中から少しずれていても、近い人に吸いつく（指での操作のため）
    let ax = d.x, ay = d.y, az = d.z, best = 0.1; for (const p of G.crowd.list) { if (!solid(p) || p.follow) continue; const e = near(p), px = e.x - o.x, py = e.y + 1.2 - o.y, pz = e.z - o.z, l = Math.hypot(px, py, pz); if (l < skip || l > W.range) continue; const c = Math.acos(Math.min(1, (px * d.x + py * d.y + pz * d.z) / l)); if (c < best && G.solids.ray(m.x, m.y + 1.4, m.z, p.x, (p.y || 0) + 1.2, p.z) > 0.97) { best = c; ax = px / l; ay = py / l; az = pz / l; } }
    for (let i = 0; i < W.rays; i++) {
      const r = () => (Math.random() + Math.random() - 1) * W.spread, x = ax + r(), y = ay + r(), z = az + r(), l = Math.hypot(x, y, z), dx = x / l, dy = y / l, dz = z / l, sx = o.x + dx * skip, sy = o.y + dy * skip, sz = o.z + dz * skip; const last = BEND.far(o, { x: sx + dx * W.range, y: sy + dy * W.range, z: sz + dz * W.range }, {}); let t = W.range * G.solids.ray(sx, sy, sz, last.x, last.y, last.z), who = null, car = null; const wall = t < W.range - 0.1; if (dy < -0.001) t = Math.min(t, (sy - (m.y > 3 ? m.y : 0.05)) / -dy);
      for (const p of G.crowd.list) { if (!solid(p) || p.follow) continue; const q = lineHit(sx, sy, sz, dx, dy, dz, near(p)); if (q >= 0 && q < t) { t = q; who = p; } } for (const u of P.cops.units) if (u.man && !u.man.dead) { const q = lineHit(sx, sy, sz, dx, dy, dz, near(u.man)); if (q >= 0 && q < t) { t = q; who = u; } } for (const c of G.traffic.cars) { const q = lineHit(sx, sy, sz, dx, dy, dz, near(c), 1.1, 1.5); if (q >= 0 && q < t) { t = q; who = null; car = c; } }
      const end = BEND.far(o, { x: sx + dx * t, y: sy + dy * t, z: sz + dz * t }, {}); if (W.rays === 1 || i % 2 === 0) sparks.line(from, end); if (who) hits.set(who, (hits.get(who) || 0) + 1); else if (car) { sparks.hit(end.x, end.y, end.z); B.spark(); G.traffic.bump(car, dx * 3, dz * 3); } else if (wall || dy < 0) sparks.hit(end.x, end.y, end.z, 4);
    }
    for (const [p, n] of hits) { if (p.man) { p.man.stun = 4; death.cop(p, W.dmg * n, p.man.x - m.x, p.man.z - m.z, 'gun'); S.report(Math.min(5, Math.max(heat + 1, 4))); continue; } sparks.star(p.x, (p.y || 0) + 1.3, p.z, 1); S.strike(p, W.dmg * n, p.x - m.x, p.z - m.z, 2 + W.kick * 5, false, 'gun'); blood.wall(p.x, (p.y || 0) + 1.25, p.z, d.x, d.y, d.z); if (p.tough) S.onTough?.(p); } G.crowd.scare(m.x, m.z, 42, 11); for (const p of G.crowd.list) if (p.up > 0 && !hits.has(p)) p.up = Math.max(p.up, 0.2); S.crime(HEAT.shoot, null, true); P.sns.event('shoot');
  }
  return S;
}
