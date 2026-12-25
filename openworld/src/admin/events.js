// 管理者が街で起こす事: 花火・紙吹雪・お札の雨・お祭り・パレード・UFO・人を集める・みんなで踊る。置き方は event-rules.js、形は shapes.js
import { ROBES, tintOf } from '../people/yukata.js';
import { COLORS, KINDS } from '../render/shower.js';
import { LONG, PACE, TRAIN, festivalPlan, paradePath, streetNear } from './event-rules.js';
import { SHOW, rope } from './shapes.js';

const FOLK = ['ladyA', 'manA', 'ladyB', 'tee', 'casual', 'jacket', 'sporty', 'ladyC', 'office', 'elder'], HAPPI = [[0.45, 0.03, 0.03], [0.02, 0.06, 0.28], [0.6, 0.32, 0.02], [0.02, 0.22, 0.1]], DARK = [0.02, 0.022, 0.03], YU = Object.keys(ROBES).filter((k) => k.startsWith('yu')), pick = (a) => a[Math.floor(Math.random() * a.length)], wrap = (a) => a - Math.round(a / 6.28319) * 6.28319;
export function createEvents(X, P) {
  const { G, clock, sound, show, shower, still } = X, small = X.tier.id === 'low', stop = (t) => { throw new Error(t); }, R = () => P.fight.react, queue = []; let F = null, A = null, U = null, dancing = false, sweep = 0, beat = 0, wind = 0, lamps = new Float32Array(0), boomT = 0; show.use(SHOW); const shown = [];
  shower.onBang = (x, y, z) => sound.show.boom(Math.hypot(x - G.me.x, y - G.me.y, z - G.me.z), Math.random() < 0.3);
  const out = () => { if (G.room || G.mode === 'fly') stop('外に出て使ってください'); }, far = (x, z) => Math.hypot(x - G.me.x, z - G.me.z);
  /** 空いている街の人だけを使う（子ども・友だち・ヤンキー・けんか中の人は使わない） */
  const upset = (p) => p.mad > 0 || p.up > 0 || p.duck > 0 || p.stun > 0 || p.fear > 0 || p.down > 0 || p.talking;
  const idle = (p) => (!p.mind || p.mind === R().mind) && !p.show && !p.follow && !p.keep && !p.tough && !p.dead && !upset(p) && !p.kind.startsWith('kid');
  /** 街の人 1 人の、見せ物の間の動き */
  function mind(p, dt, play, env) {
    const s = p.show, r = R(); if (!s || upset(p) || (s.t -= dt) < 0 || (s.on && !s.on())) { p.show = null; p.mind = r.mind; return p.fear > 0 || !upset(p) ? false : r.mind(p, dt, play, env); }
    if (s.x !== undefined && Math.hypot(s.x - p.x, s.z - p.z) > 0.7 && (s.go = (s.go || 0) + dt) < 16) { r.go(p, s.x, s.z, 3.9, dt, env); play(p, p.v > 2.6 ? 'run' : 'walk'); return true; } p.v = 0; const L = s.look?.(); if (L) p.yaw += wrap(Math.atan2(L.x - p.x, L.z - p.z) - p.yaw) * Math.min(1, dt * 6); play(p, s.clip); return true;
  }
  const lead = (p, s) => { p.show = s; p.mind = mind; p.state = p.state === 'stay' ? 'walk' : p.state; p.hold = 0; };
  /** 近くの人を、(x, z) のまわりに輪で集める */
  function crowdTo(at, sec, clips, n = 16, r0 = 3.2) { G.crowd.fill(G.me.x, G.me.z, true, Math.min(small ? 18 : 34, G.crowd.list.length + 8)); const L = G.crowd.list.filter((p) => idle(p) && far(p.x, p.z) < 75).sort((a, b) => far(a.x, a.z) - far(b.x, b.z)).slice(0, n); L.forEach((p, i) => { const a = (i / Math.max(1, L.length)) * 6.283 + Math.random() * 0.2, r = r0 + (i % 3) * 1.1; lead(p, { t: sec, x: at.x + Math.sin(a) * r, z: at.z + Math.cos(a) * r, clip: clips[i % clips.length], look: () => at }); }); return L.length; }
  /** カメラを空へ向ける */
  const up = (a) => { if (G.mode === 'walk' && !G.lens) G.cam.pitch = Math.max(G.cam.pitch, a); };
  const near = (r = 90) => { for (const c of [...G.traffic.cars]) if (far(c.x, c.z) < r) G.traffic.remove(c); }, street = () => { out(); const s = streetNear(G.land.roads, G.me.x, G.me.z); if (!s) stop('近くに、広い道がありません。街の中で使ってください'); return s; };
  const clearCars = (S, u0, u1) => { G.parked = G.parked.filter((p) => { const [u, v] = S.of(p.x, p.z); if (u < u0 || u > u1 || Math.abs(v) > S.half + 0.6) return true; G.solids.drop(p.x, p.z); (G.taken ||= new Set()).add(p.x + ',' + p.z); return false; }); };
  const person = (o) => ({ y: 0.02, fromT: 0, blend: 1, seed: Math.random(), hair: null, t: Math.random() * 6, top: null, low: null, ...o });
  /** 踊る人: 日本はゆかた、アメリカはふつうの服 */
  const dancer = (i) => { const kind = FOLK[i % FOLK.length], q = person({ kind, clip: 'dance' }); if (G.land.base === 'jp' && i < (small ? 3 : 7)) { q.tier = YU[i % YU.length]; q.top = q.low = tintOf(q.tier); } else q.top = HAPPI[i % 4]; return q; };
  function festival(on) {
    if (!on) { if (!F) return; G.solids.remove('festival'); still.hide(); F = null; lamps = new Float32Array(0); X.relamp(); return; }
    const S = street(), Q = festivalPlan(S); if (F) festival(false); P.fade('お祭りの準備をしています', '', 1.1, () => { near(130); clearCars(S, Q.u0 - 2, Q.u1 + 2); G.solids.add('festival', Q.solids); const [cx, cz] = S.at(Q.mid, 0), jp = G.land.base === 'jp'; still.show([...Q.stalls.map((s) => [SHOW['stall' + s.k], s.x, 0.02, s.z, s.yaw]), ...Q.ropes.map(([x, z]) => [rope(S.half, jp), x, 0.02, z, S.yaw]), ...(Q.tower ? [[SHOW.yagura, cx, 0.02, cz, S.yaw]] : [])], cx, cz); lamps = new Float32Array(Q.lamps); F = { S, Q, land: G.land, t: 0, folk: Q.folk.map((q) => person({ kind: q.role === 'keeper' ? ['worker', 'elder', 'ladyC', 'tee'][q.i % 4] : FOLK[(q.i * 3) % FOLK.length], x: q.x, z: q.z, yaw: q.yaw, clip: q.clip, y: 0.02, top: q.role === 'keeper' ? HAPPI[q.i % 4] : null })), ring: Array.from({ length: Q.ring ? (small ? 8 : 13) : 0 }, (_, i) => dancer(i)) }; X.relamp(); if (Math.hypot(G.me.x - S.at(Q.mid, 0)[0], G.me.z - S.at(Q.mid, 0)[1]) > 60 || !Q.ring) { const p = S.at(Q.u0 + 3, 0); if (G.mode === 'walk') G.place([p[0], 0.1, p[1], S.yaw]); } else if (G.mode === 'walk') { const p = S.at(Q.mid - 9, 0); G.place([p[0], 0.1, p[1], S.yaw]); } sound.show.cheer(0.16); });
  }
  function parade() { const S = street(), [u0, u1] = paradePath(G.land.roads, S); P.fade('パレードが来ます', '', 1.0, () => { near(170); clearCars(S, u0 - 6, u1 + 6); A = { S, u: u0, end: u1 + LONG, land: G.land, t: 0, men: TRAIN.map(([s, v, role], i) => ({ s, v, role, p: role.startsWith('float') || role === 'banner' ? null : role === 'spin' ? dancer(i) : person({ kind: FOLK[(i * 3) % FOLK.length], clip: role === 'wave' ? 'walk' : 'walk', top: HAPPI[i % 4], low: DARK, t: (i % 2) * 0.5 }) })), riders: [0, 1, 2].flatMap((k) => [-1, 1].map((q) => person({ k, q, kind: FOLK[(k * 4 + q + 1) % FOLK.length], clip: 'wave', top: HAPPI[(k + 2) % 4] }))) }; if (G.mode === 'walk') { const v = S.of(G.me.x, G.me.z)[1], q = Math.sign(v || 1), p = Math.abs(v) < S.half ? S.at(S.u, q * (S.half + 1.3)) : [G.me.x, G.me.z], t = S.at(S.u - 9, 0); G.place([p[0], G.me.y + 0.1, p[1], Math.atan2(t[0] - p[0], t[1] - p[1])]); } sound.show.cheer(0.22); }); }
  const live = (Q) => Q && Q.land === G.land && !G.room, at = (S, u, v, o) => { const [x, z] = S.at(u, v); o.x = x; o.z = z; return o; };
  const E = {
    get lamps() { return live(F) ? lamps : NONE; }, get festival() { return F; }, get parade() { return A; }, get ufo() { return U; }, get dancing() { return dancing; }, street,
    firework(kind = 'mix', n = 14, first = 0.1) { out(); const yaw = G.cam.yaw, f = [-Math.sin(yaw), -Math.cos(yaw)], big = innerHeight > innerWidth ? 0.55 : 1; for (let i = 0; i < n; i++) { const d = 115 + Math.random() * 45, s = (Math.random() - 0.5) * 76 * big, k = kind === 'mix' ? pick(KINDS) : kind, last = i > n - 5; shower.launch(G.me.x + f[0] * d - f[1] * s, G.me.z + f[1] * d + f[0] * s, G.me.y + (k === 'willow' ? 108 : 88) + Math.random() * 30, { kind: k, color: pick(COLORS), color2: pick(COLORS), r: k === 'heart' ? 24 : 26 + Math.random() * 14, wait: first + (last ? n * 0.75 + (i - n + 5) * 0.18 : i * 0.8) }); } up(0.42); },
    paper(bill) { out(); for (let i = 0; i < 6; i++) queue.push({ t: i * 0.9, f: () => shower.paper(G.me.x, G.me.y + 6.5, G.me.z, 10, small ? 60 : 130, bill ? 0x8fb08a : 0) }); if (bill) { crowdTo(G.me, 22, ['wave', 'jump', 'dance'], 14, 4); sound.show.cheer(0.14); } sound.show.pop(); },
    openFestival: festival, startParade: parade,
    callUfo() { out(); if (U) stop('UFO は、もう来ています'); const y = G.cam.yaw, m = G.me, S = streetNear(G.land.roads, m.x, m.z, 60); let x = m.x - Math.sin(y) * 34, z = m.z - Math.cos(y) * 34; if (S) [x, z] = S.at(S.of(x, z)[0], 0); U = { x, z, y: 150, t: 0, land: G.land, cow: 0 }; crowdTo(U, 26, ['film', 'phone', 'film'], 12, 9); up(0.2); },
    gather() { out(); const n = crowdTo({ x: G.me.x, z: G.me.z }, 45, ['wave', 'film', 'talk', 'wave', 'idle2']); if (!n) stop('近くに人がいません'); return n; },
    dance(on) { if (on) out(); dancing = on; sweep = 0; if (on) { for (const p of G.crowd.list) if (p.show) p.show.t = 0; G.crowd.fill(G.me.x, G.me.z, true, Math.min(small ? 18 : 34, G.crowd.list.length + 8)); } }, clear() { festival(false); A = null; dancing = false; queue.length = 0; shower.clear(); if (U) { U = null; sound.show.hum(0); } for (const p of G.crowd.list) if (p.show) p.show.t = 0; },
    /** 車をよせつけない */ get shut() { return (live(F) && far(...F.S.at(F.Q.mid, 0)) < 240) || live(A); },
    blocks(things) { if (live(F)) for (const u of [F.Q.u0 - 2, F.Q.u1 + 2]) for (const v of [-F.S.half * 0.5, F.S.half * 0.5]) { const [x, z] = F.S.at(u, v); things.push({ x, z, r: 1.6, vx: 0, vz: 0 }); } },
    step(dt) {
      for (let i = queue.length - 1; i >= 0; i--) if ((queue[i].t -= dt) <= 0) queue.splice(i, 1)[0].f(); if (F && F.land !== G.land) festival(false); if (A && A.land !== G.land) A = null; G.shut = E.shut; const night = clock.hour > 18.4 || clock.hour < 5;
      if (dancing && (sweep -= dt) < 0) { sweep = 0.8; for (const p of G.crowd.list) if (idle(p) && far(p.x, p.z) < 70) lead(p, { t: 1e9, clip: 'dance', on: () => dancing }); }
      if (F) { F.t += dt; for (const p of F.folk) p.t += dt; const n = F.ring.length; for (let i = 0; i < n; i++) { const p = F.ring[i], a = (i / n) * 6.283 + F.t * 0.09; at(F.S, F.Q.mid + Math.sin(a) * F.Q.ring, Math.cos(a) * F.Q.ring, p); const [x, z] = F.S.at(F.Q.mid + Math.sin(a + 0.3) * F.Q.ring, Math.cos(a + 0.3) * F.Q.ring); p.yaw = Math.atan2(x - p.x, z - p.z); p.t += dt; } if (night && live(F) && F.t > 3 && (boomT -= dt) < 0) { boomT = 4 + Math.random() * 5; const [x, z] = F.S.at(F.Q.mid + (Math.random() - 0.5) * 60, (Math.random() < 0.5 ? -1 : 1) * 150); shower.launch(x, z, 85 + Math.random() * 25, { kind: pick(KINDS), color: pick(COLORS), color2: pick(COLORS), r: 30 }); } }
      if (A) { A.t += dt; A.u += PACE * dt; if (A.u > A.end) { A = null; P.pins(); } else { const S = A.S; for (const q of A.men) if (q.p) { at(S, A.u - q.s, q.v, q.p); q.p.yaw = S.yaw + (q.role === 'spin' ? Math.sin(A.t * 0.9 + q.s) * 0.9 : 0); q.p.t += dt * (q.p.clip === 'walk' ? PACE / 1.11 : 1); q.p.y = 0.02; } for (const q of A.riders) { at(S, A.u - [10, 23, 36][q.k] + q.q * 2.1, q.q * 0.95, q); q.y = 1.2; q.yaw = S.yaw + q.q * 1.2; q.t += dt; } if ((wind -= dt) < 0) { wind = 1.1; const k = pick([10, 23, 36]), [x, z] = S.at(A.u - k, 0); if (far(x, z) < 90) shower.paper(x, 4, z, 5, small ? 12 : 26, 0, 6); } if (G.mode === 'walk' && !G.me.sky) for (const s of [10, 23, 36]) { const [u, v] = S.of(G.me.x, G.me.z), a = u - (A.u - s); if (Math.abs(a) < 3 && Math.abs(v) < 1.75 && G.me.y < 1) { const [x, z] = S.at(u, Math.sign(v || 1) * 1.75); G.me.x = x; G.me.z = z; } } } }
      if ((live(F) && far(...F.S.at(F.Q.mid, 0)) < 70) || (live(A) && far(...A.S.at(A.u - 3, 0)) < 60)) { const b = Math.floor((beat += dt) / 0.27); if (b !== E.b) { E.b = b; const k = [1, 0, 1, 1, 0, 2, 1, 2][b % 8]; if (k) sound.drum(k - 1); } }
      if (U) { const u = U, k = (a, b) => { const t = Math.max(0, Math.min(1, (u.t - a) / (b - a))); return t * t * (3 - 2 * t); }; u.t += dt; u.y = 150 - 129 * k(0, 5) + 190 * k(19, 23); u.beam = k(5.5, 7) * (1 - k(17, 18)); u.cow = k(8, 16); sound.show.hum(u.t < 21 ? k(1, 5) : 0); if (u.t > 23.5 || u.land !== G.land) { U = null; sound.show.hum(0); } }
      shower.step(dt, G.dayK ?? 1); E.toys();
    },
    toys() {
      still.visible = live(F); show.begin(); if (!G.room) {
        if (live(A)) { const S = A.S; for (const [i, q] of A.men.entries()) { const [x, z] = S.at(A.u - q.s, q.v); if (q.role.startsWith('float') || q.role === 'banner') show.put('a' + i, q.role, x, q.role === 'banner' ? 0.1 : 0.02 + Math.sin(A.t * 3 + i) * 0.012, z, 0, S.yaw, Math.sin(A.t * 1.7 + i) * 0.006); else if (q.role === 'drum') { const [dx, dz] = S.at(A.u - q.s + 0.36, q.v); show.put('d' + i, 'drum', dx, 1.02, dz, 0, S.yaw + 1.57); } } }
        if (live(U)) { const u = U; show.put('ufo', 'ufo', u.x, u.y, u.z, Math.sin(u.t * 1.3) * 0.05, u.t * 1.1, Math.cos(u.t * 1.1) * 0.05); if (u.beam > 0.02) show.put('beam', 'beam1', u.x, 0.05, u.z, 0, 0, 0, [3.1 * u.beam, u.y, 3.1 * u.beam]); if (u.beam > 0.02 && u.cow < 0.995) show.put('cow', 'cow', u.x, 0.02 + u.cow * (u.y - 1.6), u.z, u.cow * 0.7, u.t * (0.2 + u.cow), u.cow * 0.5); }
      } show.end();
    },
    people(people, D) { shown.length = 0; if (live(F)) shown.push(...F.folk, ...F.ring); if (live(A)) { for (const q of A.men) if (q.p) shown.push(q.p); shown.push(...A.riders); } for (const p of shown) { const d = D(p); if (d < 95) people.add(p, d); } },
  };
  return E;
}
const NONE = new Float32Array(0);
