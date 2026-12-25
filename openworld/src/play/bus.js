// 路線バスに乗る: 停留所の時刻表・待つ・乗る・次で降りる・行き先まで行く・待っている人
import { createBuses } from '../life/bus.js';
import { LINES } from '../world/bus-line.js';
import { spotRnd } from '../world/civic/places.js';

const act = (label, f) => ({ what: 'act', label, f }), KINDS = ['office', 'ladyA', 'elder', 'casual', 'tee', 'ladyB', 'suit'];
export function createBusRide(X, P) {
  const { G, save, hud, dialog, clock, sound } = X; let B = null, land = '', on = null, want = null, told = null, folk = new Map(); const line = () => LINES[land], min = (sec) => Math.max(1, Math.round(sec / 60));
  const free = () => (P.cops.level > 0 ? '警察に追われている間は、乗れません。' : save.yen < line().fare ? `運賃の ${P.$(line().fare)} が足りません。` : P.work.job?.kind === 'race' ? '今は、乗れません。' : '');
  const say = (who, text, picks) => dialog.show({ who, text, picks, near: G.mode === 'walk' ? { x: G.me.x, z: G.me.z } : undefined }), dir = (b) => (b ? '左回り' : '右回り');
  const S = {
    get on() { return on; }, get B() { return B; }, get want() { return want; },
    lay() { land = G.land.id; B = LINES[land] ? createBuses(land, G.land.roads, G.traffic) : null; on = want = told = null; folk.clear(); },
    /** 地図で探せる停留所 */ get stops() { return B ? B.lines[0].stops : []; },
    pins: () => (B ? B.lines.slice(0, 1).flatMap((L) => L.stops.map((q) => ({ x: q.px, z: q.pz, mark: 'バ', color: '#9ad0ff', minor: 1 }))) : []),
    near(m) {
      if (!B || m.y > 2) return null; for (const b of B.list) if (b.at && b.car && b.wait > 0.8 && Math.hypot(b.x - m.x, b.z - m.z) < 7.2) return act(`バスに乗る　${P.$(line().fare)}`, () => S.board(b)); const n = B.near(m.x, m.z, 2.9); return n ? act('バスの時刻表を見る', () => S.table(n)) : null;
    },
    table({ q, back }) {
      const d = B.due(q, back), L = B.lines[back ? 1 : 0], i = L.stops.indexOf(q), no = free(), go = (k) => { const t = L.stops[(i + k) % L.stops.length], m = L.wrap(t.s - q.s) / 7.4 + k * 9; return { t, sec: m }; };
      say(`${line().name}　${q.name}`, `${dir(back)}　次のバスは、約 ${min(d.sec)} 分後です。運賃は、どこまで乗っても ${P.$(line().fare)} です。${no ? '\n' + no : ''}`, [{ t: 'バスが来るまで待つ', off: d.sec < 14, f: () => { dialog.close(); P.fade('バスを待っています', `${q.name}　${dir(back)}`, 1.2, () => { clock.pass(d.sec / 3600); B.skip(q, back); hud.say('バスが、来ました。', 3); }); } }, { t: '行き先を選んで乗る', off: !!no, f: () => say('どこまで行きますか？', `${P.$(line().fare)}　${dir(back)}`, [...Array.from({ length: L.stops.length - 1 }, (_, k) => go(k + 1)).map(({ t, sec }) => ({ t: t.name, note: `約 ${min(sec + d.sec)} 分`, f: () => { if (P.pay(line().fare)) S.jump(t, sec + d.sec); } })), { t: 'やめる' }]) }, { t: 'やめる' }]);
    },
    /** 途中は飛ばして、停留所 t に着く */
    jump(t, sec) { dialog.close(); P.fade(line().name, `次は、${t.name}です`, 1.6, () => { S.off(); G.place([t.px + Math.sin(t.yaw) * 0.9, 0.2, t.pz + Math.cos(t.yaw) * 0.9, t.yaw]); clock.pass(sec / 3600); hud.say(`${t.name}に着きました。`, 3); P.pins(); }); },
    board(b) { const no = free(); if (no) return hud.say(no, 3); if (!P.pay(line().fare)) return; on = b; want = null; told = null; const c = { x: b.x, z: b.z, yaw: 0, y: 0 }; G.train = { bus: 1, wait: 0, cars: [c, c, c] }; G.mode = 'train'; hud.mode('train'); G.cam.snap(); sound.door(); hud.say(`${line().name}（${dir(b.L.back)}）に乗りました。`, 3.5); b.wait = Math.min(b.wait, 3); },
    off() { if (!on) return; on = want = null; G.train = null; G.mode = 'walk'; hud.mode('walk'); hud.prompt(''); G.cam.snap(); },
    /** 停まっているバスから、歩道へ降りる */
    leave() { const b = on, q = b.at || b.L.stops[b.next], m = G.me; S.off(); m.x = q.px + Math.sin(q.yaw) * 0.85; m.z = q.pz + Math.cos(q.yaw) * 0.85; m.y = 0.2; m.vx = m.vz = 0; m.yaw = q.yaw + Math.PI; sound.door(); hud.say(`${q.name}で降りました。`, 3); },
    /** 乗っている間、毎こま呼ばれる（core/game.js の train の所） */
    ride(I) {
      const m = G.me, b = on, c = G.train.cars[0]; if (!b.car) { hud.say('バスが、ここまでになりました。', 3); return S.leave(); } c.x = m.x = b.x; c.z = m.z = b.z; c.yaw = Math.atan2(b.hx, b.hz); m.y = 0.9; const q = b.L.stops[b.next]; if (!b.at && told !== q) { told = q; hud.say(`「次は、${q.name}。${q.name}です。」`, 3.5); }
      if (b.at && (want === q || want === 'next')) return S.leave(); if (dialog.open) return hud.prompt(''); hud.prompt(b.at ? '降りる' : want ? '次で とまります' : 'ボタンを押す'); if (!I.take('use')) return; if (b.at) return S.leave(); sound.blip(1);
      const L = b.L, i = b.next; say('バス', `次は、${q.name}です。`, [{ t: '次で降りる', f: () => { want = 'next'; dialog.close(); hud.say('「ピンポン」 次、とまります。', 2.5); } }, { t: '行き先まで行く', f: () => say('どこまで行きますか？', '途中は、早送りします。', [...Array.from({ length: L.stops.length - 1 }, (_, k) => L.stops[(i + k) % L.stops.length]).map((t, k) => ({ t: t.name, note: `約 ${min(L.wrap(t.s - b.s) / 7.4 + k * 9)} 分`, f: () => S.jump(t, L.wrap(t.s - b.s) / 7.4 + k * 9) })), { t: 'やめる' }]) }, { t: 'このまま乗る' }]);
    },
    step(dt) { if (!B || G.mode === 'fly') return; const m = G.me; B.off = !G.gain.cars || !!G.shut; if (!G.still) B.step(dt, m.x, m.z); if (on && G.mode !== 'train') { on = want = null; } wait(dt, m); },
    people(people, D) { for (const L of folk.values()) for (const p of L.list) people.add(p, D(p)); },
  };
  /** 停留所で待っている人: 近くの停留所だけ。バスが来ると乗りこむ */
  function wait(dt, m) {
    for (const [k, L] of folk) if (Math.hypot(L.q.px - m.x, L.q.pz - m.z) > 95 || G.room) folk.delete(k); if (G.room) return;
    for (const L of B.lines) for (const q of L.stops) { const d = Math.hypot(q.px - m.x, q.pz - m.z), k = q.name + L.back; if (d > 80 || folk.has(k) || (d < 45 && folk.size && G.tick > 60)) continue; const h = clock.hour, n = h < 6 || h > 22.5 ? 0 : Math.floor(spotRnd(Math.round(q.px), clock.day * 24 + Math.floor(h), L.back ? 3 : 4) * 3.4); folk.set(k, { q, list: Array.from({ length: n }, (_, i) => { const u = -1.5 + i * 0.95, s = Math.sin(q.yaw), c = Math.cos(q.yaw), kind = KINDS[Math.floor(spotRnd(Math.round(q.px), Math.round(q.pz), 9 + i) * KINDS.length)]; G.people.kind(kind); return { kind, x: q.px + c * u + s * -0.25, y: 0.14, z: q.pz - s * u + c * -0.25, yaw: q.yaw + (i % 2 ? 0.4 : -0.3), clip: i % 2 ? 'phone' : 'idle2', t: i * 1.7, fromT: 0, blend: 1, size: 1, skin: 1, hair: null, seed: 0.2 + i * 0.2 }; }) }); }
    for (const L of folk.values()) { const b = B.list.find((x) => x.at === L.q && x.car && x.wait > 0 && x.wait < 7.4); for (let i = L.list.length - 1; i >= 0; i--) { const p = L.list[i]; p.t += dt; if (!b) continue; const tx = b.x + b.hx * 3.6 - Math.sin(L.q.yaw) * 1.5, tz = b.z + b.hz * 3.6 - Math.cos(L.q.yaw) * 1.5, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d < 0.5) { L.list.splice(i, 1); continue; } if (p.clip !== 'walk') { p.clip = 'walk'; p.t = 0; } p.yaw = Math.atan2(dx, dz); p.x += (dx / d) * 1.5 * dt; p.z += (dz / d) * 1.5 * dt; } }
  }
  return S;
}
