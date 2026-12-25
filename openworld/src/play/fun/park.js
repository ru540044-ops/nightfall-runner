// 遊園地の乗り物: ジェットコースター（日本・アメリカ）と観覧車。街を走る車両もここで動かす
import { ALWAYS } from '../../world/always.js';
import { COASTERS, WHEELS, trackOf } from '../../world/fun/coaster.js';
import { boardAt } from '../../world/fun/outside.js';
import { WHEEL } from '../../world/us/marks.js';

const S = Math.sin, C = Math.cos, TAU = 6.28319, R = 19, SPIN = 0.075, US_WHEEL = { ...WHEEL, name: '海の観覧車', price: 1200 };
export function createPark(F) {
  const { X, P, ui, toys } = F, { G, save, sound, hud } = X, q = {}, act = (label, f) => ({ what: 'act', label, f }); let ride = '', s = 0, v = 0, wait = 6, yaw = 0, pitch = 0, k0 = 0, a0 = 0, wind = 0, shout = 0, up = false, over = false;
  const land = () => G.land.id, wheel = () => (land() === 'us' ? US_WHEEL : WHEELS.jp), now = () => X.scenery.t || 0, open = () => ALWAYS.on || (X.clock.hour >= 9 && X.clock.hour < 23), dist = (a, b) => Math.hypot(G.me.x - a, G.me.z - b);
  function train(cut = 0) { const T = trackOf(land()); for (let i = cut; i < 4; i++) { T.pose(s - i * 3.3, q); toys.put('w' + i, 'wagon', q.x, q.y, q.z, -q.pitch, q.yaw + Math.PI, -q.roll); } }
  const look = (dt) => { yaw = Math.max(-2.4, Math.min(2.4, yaw + X.I.lookX * -0.9)); pitch = Math.max(-0.9, Math.min(0.7, pitch - X.I.lookY * 0.7)); if (ride === 'coaster') { yaw *= 1 - Math.min(1, dt * 0.8); pitch *= 1 - Math.min(1, dt * 0.8); } }, eye = (x, y, z, p, w, r, fov) => { const c = (G.cam.fix ||= {}); c.x = x; c.y = y; c.z = z; c.pitch = p; c.yaw = w; c.roll = r; c.tx = undefined; c.fov = fov * (innerHeight > innerWidth ? 1.2 : 1); };
  const A = {
    get ride() { return ride; }, get s() { return s; }, get v() { return v; },
    near(m) {
      if (ride) return null; const [x, y, z] = boardAt(land()), c = COASTERS[land()], w = wheel(); if (Math.hypot(m.x - x, m.z - z) < 9 && Math.abs(m.y - y) < 1.4) return act(open() ? `${c.name}に乗る（${P.$(c.price)}）` : 'コースターは 9 時から', () => (open() ? go('coaster', c) : 0)); if (Math.hypot(m.x - x - 13, m.z - z) < 7) return act(`${c.name}（階段を上がる）`, () => G.place([x + 6, y + 0.1, z, 0]));
      if (Math.hypot(m.x - w.x, m.z - w.z) < 14 && m.y < 3) return act(open() ? `${w.name}に乗る（${P.$(w.price)}）` : '観覧車は 9 時から', () => (open() ? go('wheel', w) : 0)); return null;
    },
    /** 遊んでいない時も、近くにいれば車両を走らせる */
    idle(dt) { if (ride || G.land.real) return; const c = COASTERS[land()]; if (G.mode === 'fly' || G.mode === 'train' || dist(c.cx, c.cz) > 330) return; const T = trackOf(land()); toys.begin(); if (wait > 0) { wait -= dt; s = 6; } else { const V = T.pose(s, q).v; s += V * dt; if (s > T.L + 6) { s = 6; wait = 14; } } train(); toys.end(); },
    step(dt) {
      if (over) return; look(dt); if (ride === 'coaster') { const T = trackOf(land()); T.pose(s, q); v = q.v; if (wait > 0) { wait -= dt; s = 6; ui.info(`${Math.ceil(wait)}`); if (wait <= 0) { sound.fun.bell(); ui.info('手を上げて！'); } } else s += v * dt; toys.begin(); train(); toys.end(); T.pose(s + 0.5, q); const u = 1.22, b = -q.roll, rx = C(q.yaw), rz = -S(q.yaw); const up2 = S(q.pitch) * C(b) * u; eye(q.x + rx * S(b) * u + S(q.yaw) * up2, q.y + C(b) * u * C(q.pitch), q.z + rz * S(b) * u + C(q.yaw) * up2, q.pitch + pitch, q.yaw + yaw, q.roll * 0.85, 66 + Math.min(14, v * 0.55));
        if ((wind -= dt) < 0 && wait <= 0) { wind = 0.22; sound.fun.ride(Math.min(1, v / 24), s < T.top ? 1 : 0); } if (s > T.top && !up) { up = true; ui.pop('わああああ！！', 1.6); sound.fun.scream(); } if ((shout -= dt) < 0 && s > T.top && v > 17) { shout = 4 + Math.random() * 3; sound.fun.scream(); } if (s >= T.L + 5) return done(); }
      if (ride === 'wheel') { const w = wheel(), a = now() * SPIN + (k0 / 12) * TAU, g = a - a0; const x = w.x + C(a) * R, y = w.y + S(a) * R - 1.05; toys.begin(); toys.put('gon', 'gondola', x, y - 0.65, w.z, 0, 0, 0); toys.end(); const f = Math.max(0, Math.min(1, (g / TAU - 0.34) / 0.32)), Y = yaw - TAU / 4 - (f * f * (3 - 2 * f) * TAU) / 2; /* 上る間は東、いちばん上で南、下りる間は西 */ eye(x + S(Y) * -0.4, y + 0.1, w.z + C(Y) * -0.4, pitch - 0.1, Y, 0, 64); ui.info(`高さ ${Math.max(0, Math.round(y))} m`); if (g >= TAU) return done(); }
    },
    stop() { X.scenery.ride(-1); ride = ''; wait = 8; s = 6; up = over = false; }, get over() { return over; },
  };
  function go(kind, c) { if (P.cops.level > 0) return hud.say('警察に追われている間は、乗れません。', 3); F.pay(c.price, () => { ride = kind; if (kind === 'coaster') G.cam.fix = null; yaw = 0; pitch = 0; wind = 0; shout = 3; up = false; F.begin(A, c.name, () => { if (kind === 'coaster' && wait <= 0) return hud.say('走っている間は、降りられません！', 2); F.stop(); }); G.cam.first = true; if (kind === 'coaster') { wait = 3; s = 6; } else { const t = now() * SPIN; let b = 9; for (let k = 0; k < 12; k++) { const e = t + (k / 12) * TAU + Math.PI / 2, d = Math.abs(e - Math.round(e / TAU) * TAU); if (d < b) { b = d; k0 = k; } } a0 = t + (k0 / 12) * TAU; X.scenery.ride(k0); ui.keys([{ t: '景色の写真をとる', f: () => { P.sns.event('photo'); sound.blip(1); X.studio.now(540, 675, 0).then((o) => { if (ride) P.sns.post({ small: o.small, place: c.name, kind: 'fun', score: 82 }, `${c.name}から見た街！ #遊園地`); }, () => {}); } }]); } }); }
  function done() { over = true; const c = ride === 'coaster' ? COASTERS[land()] : wheel(), co = ride === 'coaster', p = P.pals.pal; if (p && save.friends[p.pal]) P.pals.up(p.pal, co ? 6 : 10); F.end({ who: c.name, place: c.name, mood: co ? 24 : 20, hungry: 3, hours: 0.3, shine: 0.85, again: () => go(co ? 'coaster' : 'wheel', c), text: co ? '足が、まだふるえています。最高の気分です！' : `ゆっくり一周しました。${X.clock.hour > 17 ? '夜景が、宝石のようでした。' : '遠くの山まで見えました。'}`, post: co ? `${c.name}に乗った！！ 声がかれた🎢` : `${c.name}からの景色🎡` }); }
  return A;
}
