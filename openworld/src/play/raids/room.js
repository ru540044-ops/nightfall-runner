// 忍びこむ部屋の共通のしくみ: 赤い光の線・見回りの警備員・警報・出口。美術館・高級店の夜・カジノの裏・留守の家で使う
import { buildRoom } from '../../world/home/build.js';
import { UP } from '../room.js';
import { createGuard, createLasers } from './laser.js';

const NAVY = [0.02, 0.04, 0.1], TALL = [0.35, 0.95, 1.55], act = (label, f) => ({ what: 'act', label, f });
export function createSneak(X, P) {
  const { G, hud, sound, gear, scenery } = X, R = P.rooms; let o = null, O = [0, 0, 0], las = null, men = [], loud = false, blink = 0, gone = new Set();
  const play = (p, c) => { if (p.clip !== c) { p.from = p.clip; p.fromT = p.t; p.blend = 0; p.clip = c; p.t = 0; } }, clear = (ax, az, bx, bz) => G.solids.ray(ax, UP + 1.5, az, bx, UP + 1.5, bz) >= 1;
  const S = {
    get on() { return !!o; }, get id() { return o?.kind || ''; }, get loud() { return loud; }, get at() { return O; }, get men() { return men; }, get lasers() { return las?.list || []; },
    /** q = { kind, plan, name, at: { x, z }, yaw, lit, lasers, guards, toys, near(m, O), step(dt, O), people(people, D), calm 昼の見学, stay もう外の場所を覚えている } */
    open(q) {
      if (!q.stay) R.from([q.at.x, 0.2, q.at.z, q.yaw || 0]); P.fade(q.name, q.sub || '', 0.8, () => {
        if (q.stay) R.drop(); const Q = q.plan, e = P.raids.edge(q.kind); O = [q.at.x - Q.door[0], UP, q.at.z - Q.door[1]]; loud = false; gone = new Set(); las = q.calm ? null : createLasers((q.lasers || []).map(([a, b, c, d, ...r]) => [a + O[0], b + O[2], c + O[0], d + O[2], ...r]), e.dark);
        G.people.kind('suit'); men = q.calm ? [] : (q.guards || []).map((path) => ({ g: createGuard(path.map(([x, z]) => [x + O[0], z + O[2]])), kind: 'suit', x: 0, y: UP, z: 0, yaw: 0, clip: 'idle', from: null, t: 0, fromT: 0, blend: 1, size: 1, skin: 1, top: NAVY, low: NAVY, hair: null, cap: 1 })); o = q; if (!q.calm) P.heist.raid(q.kind, { x: q.at.x, z: q.at.z, ...q.t });
        R.open(buildRoom(Q, q.tone || Q.tone, O, 'raid' + q.kind), { x: q.at.x, z: q.at.z, view: Q.view, lit: q.lit ?? 0.3, stand: Math.abs(Math.cos(Q.door[2])) > 0.5 ? 1.2 : 0, near: S.near, people: S.people, step: S.step, leave: S.leave }); if (q.hi) hud.say(q.hi, 6);
      });
    },
    leave() { const q = o; o = null; las = null; men = []; gear.begin(); gear.end(); if (!q?.calm) P.heist.out(); q?.left?.(); },
    exit() { P.fade('', '', 0.35, () => R.back()); },
    /** 見つかった */
    trip(text, sec = 9) { if (loud || !o || o.calm) return; loud = true; P.heist.alarm(sec); hud.say(text, 4.5); for (const m of men) play(m, 'phone'); },
    /** 盗んだ物を、部屋から消す（絵は額だけになる） */
    hide(k) { gone.add(k); if (R.data) scenery.room(R.data.arts.filter((a) => !gone.has(a[0]))); }, gone: (k) => gone.has(k),
    near(m) { if (R.atDoor(m, 1.05)) return act(o.calm ? '外に出る' : P.cops.level > 0 ? '外へ逃げる' : '外へ出る', S.exit); return o.near?.(m, O) || null; },
    /** 部屋の中の座標で、いちばん近い所。L = [[何, x, z]…] */
    pick(m, L, r = 1.25) { let b = null, d = r; for (const q of L) { const v = Math.hypot(O[0] + q[1] - m.x, O[2] + q[2] - m.z); if (v < d) { d = v; b = q; } } return b; },
    step(dt) {
      if (!o) return; const m = G.me, run = (m.speed || 0) > 3; gear.begin(); o.step?.(dt, O); let see = 0;
      if (las) { if (las.step(dt, m.x, m.z) && !loud) S.trip('ピーッ！ 赤い光にふれました。警報が鳴っています！'); las.list.forEach((q, i) => { const w = q.on ? 1 : q.warn * 0.4; if (w < 0.03) return; const a = Math.atan2(q.x1 - q.x0, q.z1 - q.z0), l = Math.hypot(q.x1 - q.x0, q.z1 - q.z0), k = 0.016 * w; for (const y of TALL) gear.put(`l${i}${y}`, 'laser', q.x0, UP + y, q.z0, 0, a, 0, [k, k, l]); }); }
      men.forEach((p, i) => { const g = p.g; p.t += dt; if (p.blend < 1) p.blend = Math.min(1, p.blend + dt * 4); if (loud) { const a = Math.atan2(m.x - p.x, m.z - p.z) - p.yaw; p.yaw += (a - Math.round(a / 6.28319) * 6.28319) * Math.min(1, dt * 4); } else { const v = g.step(dt, { x: m.x, z: m.z, run }, clear); if (v > see) see = v; p.x = g.x; p.z = g.z; p.yaw = g.yaw; play(p, g.v > 0.2 ? 'walk' : 'idle'); if (v >= 1) S.trip('「そこにいるのは、だれだ！」 警備員に見つかりました！', 7); } if (!loud || i === 0) gear.put('t' + i, 'torch', p.x + Math.sin(p.yaw) * 0.4, UP + 1.2, p.z + Math.cos(p.yaw) * 0.4, 0.11, p.yaw, 0, [5.4, 3.2, 7]); });
      gear.end(); if (loud) { blink += dt; if (o.lit !== undefined || !o.calm) R.opt.lit = 0.35 + 0.35 * Math.abs(Math.sin(blink * 5)); } else if (!o.calm && !o.note) P.heist.note(see > 0.12 ? `気配 ${'▮'.repeat(Math.ceil(see * 5))}${'▯'.repeat(5 - Math.ceil(see * 5))}　灯りからかくれて！` : men.length ? 'しのびこみ中　走ると、足音で気づかれます' : 'しのびこみ中　赤い光が消えた時に、通りぬけよう'); void sound;
    },
    people(people, D) { for (const p of men) people.add(p, D(p), p.from); o?.people?.(people, D); },
  }; return S;
}
