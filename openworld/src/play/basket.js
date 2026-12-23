// バスケ: ゴールの前で 5 本投げる。目もりを緑で止めると入る。遠いほど緑がせまい
import { RIM } from '../world/hoop.js';

const UP = 9.8;
/** 輪のまん中（世界の座標） */
export const rimOf = (h) => ({ x: h.x + Math.sin(h.yaw) * RIM.z, y: h.y + RIM.y, z: h.z + Math.cos(h.yaw) * RIM.z });
/** 緑の幅: 2 m で 0.3、9 m で 0.1 */
export const wideAt = (d) => Math.max(0.1, 0.36 - d * 0.03);
/** 点: 6.2 m より遠い所からは 3 点 */
export const pointsAt = (d) => (d > 6.2 ? 3 : 2);
/** 投げる速さ [vx, vy, vz]。T 秒後に b へ着く */
export function arc(a, b, T) { return [(b.x - a.x) / T, (b.y - a.y) / T + (UP * T) / 2, (b.z - a.z) / T]; }
/** ボール 1 個の動き。ok = 入る */
export function createShot() {
  let on = false, t = 0, T = 1, hit = false, ok = false, floor = 0; const p = { x: 0, y: 0, z: 0, spin: 0, vx: 0, vy: 0, vz: 0 }, S = {
    p, get on() { return on; }, get through() { return hit; },
    throw(a, rim, good, ground, rnd = Math.random) { const d = Math.hypot(rim.x - a.x, rim.z - a.z); ok = good; T = 0.8 + d * 0.055; const k = good ? 0 : (rnd() < 0.5 ? 1 : -1) * (RIM.r + 0.02), q = rnd() * 3.14, b = { x: rim.x + Math.cos(q) * k, y: rim.y + (good ? 0 : 0.12), z: rim.z + Math.sin(q) * k }, v = arc(a, b, T); Object.assign(p, { x: a.x, y: a.y, z: a.z, vx: v[0], vy: v[1], vz: v[2], spin: 0 }); floor = ground; t = 0; hit = false; on = true; },
    /** 起きた事: 'in' 入った・'rim' はじいた・'floor' 地面でひとはね */
    step(dt, rnd = Math.random) {
      if (!on) return ''; t += dt; let e = ''; p.vy -= UP * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.spin -= dt * 9; if (!hit && t >= T) { hit = true; e = ok ? 'in' : 'rim'; if (ok) { p.vx *= 0.06; p.vz *= 0.06; p.vy = -2.2; } else { const a = rnd() * 6.28; p.vx = p.vx * -0.25 + Math.cos(a) * 1.3; p.vz = p.vz * -0.25 + Math.sin(a) * 1.3; p.vy = 2.1; } }
      if (hit && p.y < floor + 0.12 && p.vy < 0) { p.y = floor + 0.12; if (p.vy > -1) { p.vy = 0; } else { p.vy *= -0.62; e = e || 'floor'; } p.vx *= 0.7; p.vz *= 0.7; } if (t > T + 2.4) on = false; return e;
    }, stop() { on = false; },
  }; return S;
}
export function createBasket(X, P) {
  const { G, save, hud, sound, gauge, ball } = X, shot = createShot(); let at = null, n = 0, sum = 0, hits = 0, hold = false; const REACH = 9.5;
  const B = {
    get on() { return hold; },
    near(m) { if (hold || m.y > 6) return null; for (const h of G.hoops) { const r = rimOf(h), dx = m.x - r.x, dz = m.z - r.z, d = Math.hypot(dx, dz), f = dx * Math.sin(h.yaw) + dz * Math.cos(h.yaw); if (d < REACH && f > 0.8 && Math.abs(m.y - h.y) < 1.2) return { what: 'act', label: `バスケをする（${pointsAt(d)} 点）`, f: () => B.start(h) }; } return null; },
    start(h) { const m = G.me, r = rimOf(h), d = Math.hypot(m.x - r.x, m.z - r.z); at = r; n = sum = hits = 0; hold = true; m.yaw = Math.atan2(r.x - m.x, r.z - m.z); G.cam.yaw = m.yaw + Math.PI - 0.22; G.cam.pitch = 0.1; const pt = pointsAt(d); gauge.start({ title: `バスケ　${pt} 点シュート`, times: 5, wide: wideAt(d), speed: 0.72 + d * 0.02, rest: 1.25, beat: (ok) => { n++; if (ok) { hits++; sum += pt; } m.vy = 2.9; m.on = false; m.play('jump', 0.55); shot.throw({ x: m.x + Math.sin(m.yaw) * 0.3, y: m.y + 2.15, z: m.z + Math.cos(m.yaw) * 0.3 }, at, ok, h.y); }, done: () => B.end(pt * 5) }); hud.say('5 本勝負です。緑の所で押しましょう。', 3); },
    end(full) { hold = false; save.stats.jobs += 0; const best = (save.best ||= {}), top = sum > (best.basket || 0); if (top) best.basket = sum; save.mood = Math.min(100, save.mood + 4 + hits * 2); save.food = Math.max(0, save.food - 3); P.treat({ mood: 8 }); if (sum === full) P.sns.event('race'); hud.say(sum === full ? `${sum} 点！ 全部入りました！` : `${hits} 本入って、${sum} 点。${top && sum ? '自分の最高記録です！' : `最高は ${best.basket || 0} 点です。`}`, 4); },
    stop() { hold = false; shot.stop(); gauge.stop(); },
    step(dt) { if (hold && (!gauge.open || G.mode !== 'walk')) { if (G.mode !== 'walk') B.stop(); } const e = shot.step(dt), p = shot.p; if (e === 'in') sound.swish(); else if (e) sound.bounce(e === 'rim' ? 1 : 0); if (shot.on) ball.show(p.x, p.y, p.z, p.spin); else if (hold) { const m = G.me; ball.show(m.x + Math.sin(m.yaw) * 0.34 + Math.cos(m.yaw) * 0.16, m.y + 1.08, m.z + Math.cos(m.yaw) * 0.34 - Math.sin(m.yaw) * 0.16, 0); } else ball.hide(); },
  }; return B;
}
