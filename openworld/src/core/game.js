// ゲームの進み方: 街の動き（車・人・電車・信号）と主人公をまとめて、1 こまずつ進める
import { FIXED as OWN, MODELS, PAINTS } from '../cars/models.js';
import { createCrowd } from '../life/crowd.js';
import { createFlow } from '../life/freeway.js';
import { createRail } from '../life/rail.js';
import { createTraffic } from '../life/traffic.js';
import { createCamera } from '../player/camera.js';
import { createDrive } from '../player/drive.js';
import { createWalker } from '../player/walker.js';
import { createRiders } from '../life/riders.js';
import { createBeams } from '../render/beams.js';
import { createCarView } from '../render/cars.js';
import { createCockpit } from '../render/cockpit.js';
import { createSignalLights } from '../render/lights.js';
import { createBags } from '../render/bags.js';
import { createPeople } from '../render/people.js';
import { STOCK } from '../play/goods.js';
import { brandDoors } from '../world/shop/brands.js';
import { CHUNK_D, CHUNK_W } from '../world/jp/grid.js';
import { LANDS, walkHeight } from '../world/lands.js';
import { createSolids } from '../world/solids.js';
import { bustle } from './clock.js';

const REACH = { cars: 210, people: 78 };
export function createGame({ view, surface, clock, tier, base, save, input: I, hud, sound }) {
  const { scene, camera } = view, G = { mode: 'walk', land: null, ride: null, rides: [], parked: [], time: 0, busy: null, near: null, extra: [], lens: null, gain: { run: 1, hop: 1, crowd: 1, cars: 1 } };
  const beams = createBeams(scene), cockpit = createCockpit(scene, surface); let solids = null, walkY = null, drive = null, FIXED = {}; const cars = createCarView(scene, { cap: 90, clear: tier.id === 'high' || tier.id === 'ultra', near: tier.carNear }), people = createPeople(scene, { base, cap: 72, near: tier.faceNear, mid: tier.faceNear * 3.5 }), bags = createBags(scene, surface); people.carry = (c, r, l, yaw, sr, sl) => { if (c.bag >= 0) bags.add(r, yaw, c.bag, sr); if (c.bag2 >= 0) bags.add(l, yaw, c.bag2, sl); else if (c.purse) bags.purse(c.purse, STOCK[c.purse].bag, l, yaw, sl); };
  const riders = createRiders(people), say = (t, s) => hud.say(t, s), Wt = { kind: 'walk' };
  G.go = (id, at = null) => {
    const L = (G.land = LANDS[id]()); solids = G.solids = createSolids(L.floor); walkY = walkHeight(L); drive = G.drive = createDrive(solids); G.traffic = createTraffic(L.roads, { cap: tier.cars, reach: REACH.cars, paints: PAINTS.length, ...(L.kinds ? { kinds: L.kinds } : {}) }); G.flow = L.flow ? createFlow(L.flow, { cap: Math.round(tier.cars * 0.7), paints: PAINTS.length }) : null; FIXED = { ...OWN, ...L.paint }; G.crowd = createCrowd(L.roads, { cap: tier.crowd, reach: REACH.people, land: id, shops: brandDoors(id) }); G.rail = L.ring ? createRail(L.ring, L.stations, { y: L.railY }) : null; G.lights?.mesh.removeFromParent(); G.lights = createSignalLights(scene, L.roads); G.parked = []; G.rides = []; G.ride = null; G.mode = 'walk'; G.loaded?.clear();
    const p = at || L.start; G.me = createWalker(solids, p); G.me.boost = G.gain.run; G.me.hop = G.gain.hop; G.cam = createCamera(camera, solids); G.cam.first = save.set.first; G.cam.yaw = (p[3] || 0) + Math.PI; const first = clock.hour * 180; G.traffic.time = first; G.crowd.time = first; G.traffic.fill(p[0], p[2], true, cap(tier.cars * G.gain.cars)); G.crowd.fill(p[0], p[2], true, cap(tier.crowd * G.gain.crowd)); G.flow?.fill(p[0], p[2], true); for (const k of new Set([...G.traffic.kinds, ...L.park])) cars.warm(k);
  };
  /** 主人公を、決まった所へ立たせる */
  G.place = (p) => { const m = G.me; if (G.room) G.room.drop(); if (G.ride) { G.ride.vx = G.ride.vz = 0; G.ride = null; } m.x = p[0]; m.y = p[1]; m.z = p[2]; m.vx = m.vz = m.vy = 0; if (p[3] !== undefined) { m.yaw = p[3]; G.cam.yaw = p[3] + Math.PI; } G.mode = 'walk'; hud.mode('walk'); G.cam.snap(); };
  /** 街の外へは出られない */
  const fence = (o) => { const b = G.land.bounds, x = Math.max(b.x0 + 30, Math.min(b.x1 - 30, o.x)), z = Math.max(b.z0 + 30, Math.min(b.z1 - 30, o.z)); if (x !== o.x || z !== o.z) { o.x = x; o.z = z; } };
  /** 落ちたり、おぼれたりした時に、もどす */
  const rescue = (m) => { const R = G.land.rescue; say(R ? '海に入りすぎました。浜へもどります。' : '川に落ちました。岸へもどります。', 4); if (R) { const p = R(m.x, m.z); m.x = p[0]; m.y = p[1]; m.z = p[2]; } else { const n = G.land.roads.nearest(m.x, m.z - 60); m.x = n.x; m.z = n.z; m.y = 0.2; } G.cam.snap(); };
  const cap = (n) => Math.round(n * bustle(clock.hour, clock.w.rain) * (G.land.busy ? G.land.busy(G.me ? G.me.x : 0, G.me ? G.me.z : 0) : 1));
  /** 区画ができた時・消えた時 */
  G.loaded = new Set(); G.hoops = []; G.addChunk = (c) => { G.loaded.add(c.key); solids.add(c.key, c.solids); for (const m of c.marks) if (m.kind === 'hoop') G.hoops.push({ x: m.x, y: m.y, z: m.z, yaw: m.yaw, chunk: c.key }); for (const m of c.marks) if (m.kind === 'car') { if (G.rides.some((r) => Math.hypot(r.x - m.x, r.z - m.z) < 1.5) || G.taken?.has(m.x + ',' + m.z)) { solids.drop(m.x, m.z); continue; } const k = m.o.kind || 'sedan', s = Math.abs(Math.round(m.x * 7 + m.z * 13)); G.parked.push({ kind: m.o.kind ? k : G.land.park[s % G.land.park.length], x: m.x, y: m.y, z: m.z, yaw: m.yaw, color: FIXED[G.land.park[s % G.land.park.length]] ?? PAINTS[s % PAINTS.length], chunk: c.key }); } };
  G.room = null; G.dropChunk = (c) => { G.loaded.delete(c.key); solids.remove(c.key); G.parked = G.parked.filter((p) => p.chunk !== c.key); G.hoops = G.hoops.filter((p) => p.chunk !== c.key); };

  const newRide = (o) => ({ kind: o.kind, model: MODELS[o.kind], x: o.x, y: o.y || 0, z: o.z, yaw: o.yaw, color: o.color ?? OWN[o.kind] ?? PAINTS[0], vx: 0, vz: 0, v: 0, steer: 0, roll: 0, pitch: 0, lean: 0, brake: 0, turn: 0, lights: 0, hp: 100, owned: !!o.owned, own: null, hot: false }), wide = (r) => r.model.W * 2;
  /** いま近くにある、乗れる物・話せる人 */
  function look() {
    if (G.room) return G.room.near(G.me);
    const m = G.me; let b = null, d = 3; const see = (o, what, r, x = o.x, z = o.z) => { const q = Math.hypot(x - m.x, z - m.z) - r; if (q < d) { d = q; b = { what, o }; } };
    for (const r of G.rides) see(r, 'ride', r.model.L * 0.35); for (const p of G.parked) see(p, 'parked', 1.4); if (m.y < 3) for (const c of G.traffic.cars) if (c.v < 6 && c.len < 8) see(c, 'traffic', c.len * 0.35); if (b && d > 1.5) b = null;
    const q = G.crowd.nearest(m.x, m.z, 1.9); if (q && (!b || Math.hypot(q.x - m.x, q.z - m.z) < 1.2)) b = { what: 'talk', o: q }; const t = G.rail && m.y > 5 && G.rail.atStop(m.x, m.z, 13); if (t) b = { what: 'train', o: t }; if (!b && G.travel?.near(m)) b = { what: 'air' }; if (!b || b.what === 'parked') b = G.play?.near(m) || b; return b;
  }
  const LABEL = { ride: '乗る', parked: 'この車を盗む', traffic: 'この車をうばう', talk: '話す', train: '電車に乗る', air: '飛行機に乗る' };
  function enter(r) { G.ride = r; G.mode = 'car'; if (!G.rides.includes(r)) G.rides.push(r); G.cam.snap(); G.cam.idle = 9; hud.mode('car', r.model); sound?.door(); G.play?.onExit(); }
  function exit() {
    const r = G.ride, m = G.me, s = Math.sin(r.yaw), c = Math.cos(r.yaw), side = G.land.roads.side > 0 ? -1 : 1; for (const k of [side, -side]) { const o = r.model.W + 0.65; m.x = r.x + c * o * k; m.z = r.z - s * o * k; if (!solids.push({ x: m.x, z: m.z }, 0.3, r.y + 0.5, r.y + 1.6)) break; } m.y = r.y; m.vx = m.vz = m.vy = 0; m.yaw = r.yaw; m.on = true; r.vx = r.vz = r.v = 0; r.brake = 0; r.lights = r.siren = r.turn = 0; G.ride = null; G.mode = 'walk'; G.cam.snap(); hud.mode('walk'); sound?.door(); G.play?.onExit();
  }
  function use(n) {
    if (!n) return; const m = G.me; if (n.f) n.f(); else if (n.what === 'ride') { if (n.o.model.bed && G.play) G.play.cars.camp(n.o); else enter(n.o); } else if (n.what === 'parked') { G.parked.splice(G.parked.indexOf(n.o), 1); (G.taken ||= new Set()).add(n.o.x + ',' + n.o.z); solids.drop(n.o.x, n.o.z); G.play?.onSteal('parked'); enter(newRide(n.o)); }
    else if (n.what === 'traffic') { const c = n.o; G.traffic.remove(c); const r = newRide({ ...c, yaw: Math.atan2(c.hx, c.hz), color: FIXED[c.kind] ?? PAINTS[c.paint] }); r.vx = c.hx * c.v; r.vz = c.hz * c.v; G.crowd.fill(m.x, m.z, true, G.crowd.list.length + 1); const p = G.crowd.list[G.crowd.list.length - 1]; if (p) { p.x = c.x + c.hz * 1.7; p.z = c.z - c.hx * 1.7; p.state = 'walk'; p.fear = 5; p.fx = c.x; p.fz = c.z; } G.crowd.scare(c.x, c.z, 9, 4); G.play?.onSteal('traffic'); enter(r); }
    else if (n.what === 'train') { if (G.play && !G.play.pay(180)) return say('運賃の 180 円が足りません。'); G.train = n.o; G.mode = 'train'; hud.mode('train'); G.cam.snap(); say('環状線に乗りました。駅に止まったら降りられます。', 5); } else if (n.what === 'talk') G.play?.onTalk(n.o); else if (n.what === 'air') G.play?.flight.desk();
  }
  const all = [], things = [], high = [], own = { gas: 0, brake: 0, x: 0, hand: false }; G.things = things;
  G.step = (dt) => {
    G.time += dt; I.read(); const m = G.me, r = G.ride, solid = G.loaded.has(Math.floor(m.x / CHUNK_W) + ',' + Math.floor(m.z / CHUNK_D));   // 足元の街ができるまでは、落ちないように止めておく
    const T = G.traffic, C = G.crowd; if (I.take('view') && !G.seat) { G.cam.first = !G.cam.first; save.set.first = G.cam.first; G.cam.snap(); }
    // 主人公
    const sy = Math.sin(G.cam.yaw), cy = Math.cos(G.cam.yaw); G.near = null;
    if (G.mode === 'walk') { const mx = I.x * cy - I.y * sy, mz = -I.x * sy - I.y * cy; if (I.take('hit') && !I.touch && document.pointerLockElement) { /* 街では、たたかない */ } if (G.seat) I.take('jump'); else if (solid && !(G.play?.hold > 0)) { if (G.play?.busy) m.step(dt, 0, 0, false, false); else m.step(dt, mx, mz, I.run, I.take('jump')); } if (G.lens?.self) m.yaw = G.cam.yaw; else if (G.cam.first) m.yaw = G.cam.yaw + Math.PI; fence(m); if (m.y < -2.3) rescue(m); const talk = G.dialog?.open ? G.dialog.at.near : null; if (talk && Math.hypot(talk.x - m.x, talk.z - m.z) > 3.4) G.dialog.close(); G.near = G.dialog?.open || G.lens ? null : look(); if (I.take('use')) use(G.near); hud.prompt(G.near ? G.near.label || LABEL[G.near.what] : ''); }
    else if (G.mode === 'car') {
      all.length = 0; if (G.flow && r.y > 3) for (const c of G.flow.cars) if (Math.abs(c.x - r.x) < 16 && Math.abs(c.z - r.z) < 16) { c.hit ||= (ix, iz) => G.flow.bump(c, ix, iz); all.push({ x: c.x, z: c.z, hx: 0, hz: c.hz, v: c.v, len: c.len, wide: c.wide, push: c.hit }); } if (r.y < 3) for (const c of T.cars) if (Math.abs(c.x - r.x) < 16 && Math.abs(c.z - r.z) < 16) { c.push = c.push || ((ix, iz) => T.bump(c, ix, iz)); all.push(c); } for (const u of G.play?.cops.units || []) if (Math.abs(u.x - r.x) < 16 && Math.abs(u.z - r.z) < 16 && Math.abs(u.y - r.y) < 3) all.push({ x: u.x, z: u.z, hx: Math.sin(u.yaw), hz: Math.cos(u.yaw), v: u.v, len: u.len, wide: u.wide, police: 1, push: (ix, iz) => { u.x += ix * 0.04; u.z += iz * 0.04; u.v *= 0.6; u.stun = 0.7; } }); for (const o of G.rides) if (o !== r && Math.abs(o.x - r.x) < 14 && Math.abs(o.z - r.z) < 14) all.push({ x: o.x, z: o.z, hx: Math.sin(o.yaw), hz: Math.cos(o.yaw), v: 0, len: o.model.L, wide: wide(o) });
      const ax = I.stick.on ? I.stick.x : I.x; Object.assign(own, { gas: I.gas, brake: I.brake, x: Math.sign(ax) * Math.abs(ax) ** 1.3, hand: I.hand }); drive(r, G.play ? G.play.ev.input(r, I, own, dt) : own, dt, all, clock.w.wet); r.lights = night() > 0.2 || clock.w.rain > 0.4 ? 1 : 0; r.turn = r.siren ? 2 : G.play?.ev.auto ? r.turn : Math.abs(I.x) > 0.6 && Math.abs(r.v) < 8 ? Math.sign(I.x) : 0; if (r.crash > 2.2) { G.cam.shake = Math.min(1.6, r.crash * 0.12); sound?.crash(r.crash); C.scare(r.x, r.z, 16, 4); r.hp = Math.max(0, r.hp - r.crash); G.play?.onCrash(r); }
      const v = Math.hypot(r.vx, r.vz); if (v > 2.5 && r.y < 3) for (const p of C.list) { if (p.down > 0) continue; const dx = p.x - r.x, dz = p.z - r.z, f = (dx * r.vx + dz * r.vz) / v, s = Math.abs(dx * r.vz - dz * r.vx) / v; if (f > 0 && f < 3 + v * 0.9 && s < r.model.W + 1.2 && p.fear < 2) { p.fear = 2.6; const q = Math.sign(dx * r.vz - dz * r.vx) || 1; p.fx = p.x - (r.vz / v) * q; p.fz = p.z + (r.vx / v) * q; } if (Math.abs(f) < r.model.L * 0.52 && s < r.model.W + 0.15) { p.down = 5; p.x += (r.vx / v) * 0.5; p.z += (r.vz / v) * 0.5; r.vx *= 0.86; r.vz *= 0.86; G.play?.onHurt(p, v); } }
      if (I.take('horn')) { if (r.model.siren) { r.siren = !r.siren; say(r.siren ? 'サイレンを鳴らします。' : 'サイレンを止めました。', 2); } else G.honk = true; }
      fence(r); if (r.y < -1.9) { exit(); rescue(m); say('車が水につかってしまいました。', 4); G.rides.splice(G.rides.indexOf(r), 1); } else { m.x = r.x; m.y = r.y; m.z = r.z; } save.stats.km += (v * dt) / 1000; G.play?.ev.drain(r, v * dt, v); if (G.mode === 'car' && I.take('use')) { if (v < 6) exit(); else say('もう少し、速度を落としてから降りてください。', 2.5); } hud.prompt(v < 6 ? '降りる' : ''); hud.speed(v * 3.6, r);
    } else if (G.mode === 'train') { const c = G.train.cars[2]; m.x = c.x; m.y = G.rail.y + 1; m.z = c.z; const stop = G.train.wait > 1; hud.prompt(stop ? '降りる' : ''); if (stop && I.take('use')) { const s = Math.sign(c.z - G.land.stations[0][1]) || 1; m.z = G.land.stations[0][1] + s * 7.4; m.y = 7.4; m.vx = m.vz = 0; G.mode = 'walk'; G.train = null; hud.mode('walk'); G.cam.snap(); } }
    // 街
    things.length = 0; high.length = 0; if (G.flow) { if (G.mode === 'walk' && m.y > 3) high.push({ x: m.x, y: m.y, z: m.z, len: 0.6 }); for (const o of G.rides) if (o.y > 3) high.push({ x: o.x, y: o.y, z: o.z, len: o.model.L, vz: o.vz }); } if (G.mode === 'walk' && m.y < 3) things.push({ x: m.x, z: m.z, r: 0.4, vx: m.vx, vz: m.vz }); for (const o of G.rides) { if (o.y > 3) continue; const h = Math.sin(o.yaw), k = Math.cos(o.yaw), q = o.model.L / 2 - 0.9; for (const e of [q, 0, -q]) things.push({ x: o.x + h * e, z: o.z + k * e, r: o.model.W, vx: o.vx, vz: o.vz, o }); } for (const u of G.play?.cops.units || []) if (u.y < 3) things.push({ x: u.x, z: u.z, r: 1.4, vx: Math.sin(u.yaw) * u.v, vz: Math.cos(u.yaw) * u.v }); for (const p of C.list) if (p.on || p.follow || p.fear > 0 || p.down > 0) things.push({ x: p.x, z: p.z, r: 0.35, vx: 0, vz: 0 });
    T.step(dt, m.x, m.z, things, C.onCross); C.step(dt, m.x, m.z, { cars: T.cars, player: G.mode === 'walk' && !G.room ? { x: m.x, z: m.z, r: 0.35 } : { x: 1e9, z: 0, r: 0 }, walkY, solids }); const hid = (x, z) => { const dx = x - camera.position.x, dz = z - camera.position.z; return dx * -sy + dz * -cy > 0; }; G.tick = (G.tick || 0) + 1; if (G.tick % 12 === 0) { T.fill(m.x, m.z, false, cap(tier.cars * G.gain.cars)); C.fill(m.x, m.z, false, cap(tier.crowd * G.gain.crowd), hid); } G.rail?.step(dt); if (G.flow) { G.flow.step(dt, m.x, m.z, high); if (G.tick % 6 === 0) G.flow.fill(m.x, m.z, false, Math.round(tier.cars * 0.7 * (0.35 + 0.65 * bustle(clock.hour)))); } if (G.rides.length > 9) { const i = G.rides.findIndex((o) => o !== r && !o.owned && Math.hypot(o.x - m.x, o.z - m.z) > 140); if (i >= 0) G.rides.splice(i, 1); }
    G.play?.step(dt); G.lights.update(dt, m.x, m.z, T.time, night());
    if (G.mode === 'fly') { G.travel.step(dt); I.end(); return; } if (G.play?.hold > 0) { I.x = I.y = 0; }
    // カメラ
    const w = G.mode === 'car' ? r : m; Object.assign(Wt, { x: w.x, y: w.y, z: w.z, yaw: G.mode === 'train' ? G.train.cars[2].yaw : w.yaw, speed: G.mode === 'car' ? Math.hypot(r.vx, r.vz) : G.mode === 'train' ? 0 : m.speed || 0, kind: G.mode, model: r?.model, steps: m.steps || 0, lean: r?.model.bike ? r.lean : 0, back: r?.back, side: G.land.id === 'us' ? 1 : -1, eye: G.seat?.eye || 0, lens: G.lens }); G.cam.update(dt, I, Wt, G.time); I.end();
  };
  const night = () => G.lamps || 0;
  /** 描く前に、見える物だけを並べる */
  G.draw = () => {
    const e = camera.matrixWorld.elements, px = camera.position.x, pz = camera.position.z, fx = -e[8], fz = -e[10], see = (x, z, r) => !!G.room || (x - px) * fx + (z - pz) * fz > -r, D = (o) => Math.hypot(o.x - px, o.z - pz), on = night() > 0.25 || clock.w.rain > 0.4 ? 1 : 0; cars.begin(); beams.begin(); const glow = on && night() > 0.2 ? night() : 0;
    for (const c of G.traffic.cars) if (see(c.x, c.z, 24)) { if (glow && D(c) < 130) beams.add(c.x, 0, c.z, Math.atan2(c.hx, c.hz), c.len, glow, c.brake); cars.add({ kind: c.kind, x: c.x, y: 0.02, z: c.z, yaw: Math.atan2(c.hx, c.hz), color: FIXED[c.kind] ?? PAINTS[c.paint], roll: c.roll, steer: c.steer, brake: c.brake, lean: MODELS[c.kind].bike ? Math.max(-0.5, Math.min(0.5, -c.steer * c.v * 0.12)) : 0, lights: on, turn: c.hurt > 0 ? 2 : c.turn }, D(c)); }
    if (G.flow) for (const c of G.flow.cars) if (see(c.x, c.z, 24)) { const d = D(c), yaw = c.hz > 0 ? 0 : Math.PI; if (d > 420) continue; if (glow && d < 150) beams.add(c.x, c.y, c.z, yaw, c.len, glow, c.brake); cars.add({ kind: c.kind, x: c.x, y: c.y + 0.02, z: c.z, yaw, color: FIXED[c.kind] ?? PAINTS[c.paint], roll: c.roll, brake: c.brake, lights: on, turn: c.hurt > 0 ? 2 : 0 }, d); }
    for (const c of G.parked) { const d = D(c); if (d < 170 && see(c.x, c.z, 12)) cars.add(c, d); } for (const c of G.rides) { const d = D(c); c.open = c === G.ride && G.cam.first && !c.model.bike; if (d < 260) cars.add(c, d); } if (G.rail) for (const t of G.rail.trains) for (const c of t.cars) { const d = D(c); if (d < 620 && see(c.x, c.z, 22)) { c.y = G.rail.y; cars.add(c, d); } } G.play?.draw(cars, D, see); cars.end(); cockpit.update(G.mode === 'car' && G.cam.first ? G.ride : null, G.land.id === 'us' ? 1 : -1); if (glow && G.ride) beams.add(G.ride.x, G.ride.y, G.ride.z, G.ride.yaw, G.ride.model.L, glow * 1.3, G.ride.brake); beams.end();
    people.begin(); bags.begin(); G.play?.people(people, D); riders.draw(G, see, D); for (const p of G.extra) people.add(p, 1); for (const p of G.crowd.list) if (!p.hidden && see(p.x, p.z, 5)) people.add(p, D(p), p.from2); const m = G.me, R = G.play?.admin.robe(), W = R || G.trying || save.wear, who = R?.who || G.trying?.who || save.who, B = save.bags || []; if (G.mode === 'walk' && !G.cam.first) people.add({ kind: who, x: m.x, y: m.y, z: m.z, yaw: m.yaw, clip: m.clip, t: m.t, fromT: m.fromT, blend: m.blend, top: W.top, low: W.low, hair: G.play?.heist.mask ? [0.004, 0.004, 0.005] : W.hair || null, bag: B[0] ?? -1, bag2: B[1] ?? -1, mask: G.play?.heist.mask ? 1 : 0, tier: R?.tier, sit: !!G.seat, purse: G.play?.heist.loaded ? 'boston' : STOCK[save.hand]?.bag && save.bag?.[save.hand] ? save.hand : '' }, 1, m.from); else if (G.mode === 'car' && G.ride.model.seat && !G.cam.first) riders.put(G.ride, { kind: who, top: W.top, low: W.low, hair: W.hair || null, tier: R?.tier }, G.time, 1); people.end(); bags.end();
  };
  G.load = async () => { const need = new Set([save.who]); await people.load([...need]); const rest = ['suit', 'ladyA', 'office', 'jacket', 'casual', 'elder', 'tee', 'ladyB', 'manA', 'ladyC', 'worker', 'sporty', 'kid', 'kidG'].filter((k) => !need.has(k)); return Promise.all(rest.map((k) => people.kind(k))); };
  G.exit = exit; G.enter = enter; G.newRide = newRide; G.people = people; G.cars = cars; return G;
}
