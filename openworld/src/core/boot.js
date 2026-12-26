// 起動の順番と、1 こまの流れ（配線だけ）
import * as THREE from 'three';
import { createSound } from '../audio/sound.js';
import { createEar } from '../audio/scene.js';
import { signalState } from '../life/signals.js';
import { daylight } from '../render/daylight.js';
import { createInterior } from '../render/interior.js';
import { createLeaves } from '../render/leaves.js';
import { createLightmap } from '../render/lightmap.js';
import { createRain } from '../render/rain.js';
import { createShower } from '../render/shower.js';
import { createSnow } from '../render/snow.js';
import { createStill } from '../render/still.js';
import { createStudio } from '../render/studio.js';
import { createSky } from '../render/sky.js';
import { createSurface } from '../render/surface.js';
import { createView } from '../render/view.js';
import { createBeacon } from '../render/beacon.js';
import { createCloudSea } from '../render/clouds.js';
import { createProp } from '../render/prop.js';
import { createSteam } from '../render/steam.js';
import { createBall } from '../render/ball.js';
import { createToys } from '../render/toys.js';
import { createScreen } from '../render/screen.js';
import { createFunUi } from '../ui/fun.js';
import { createClips } from '../play/clips.js';
import { createPlay } from '../play/index.js';
import { createDialog } from '../ui/dialog.js';
import { createHud } from '../ui/hud.js';
import { createGauge } from '../ui/gauge.js';
import { createRhythm } from '../ui/rhythm.js';
import { createMap } from '../ui/map.js';
import { createMapGuide } from '../ui/map-guide.js';
import { createPhone } from '../ui/phone.js';
import { createTouch } from '../ui/touch.js';
import { createViewfinder } from '../ui/viewfinder.js';
import { createVeil } from '../ui/veil.js';
import { LANDS } from '../world/lands.js';
import { createGateTo } from '../ui/gate-to.js';
import { REAL, openCity } from '../world/real/lands.js';
import { createStreamer } from '../world/streamer.js';
import { bustle, createClock } from './clock.js';
import { createGame } from './game.js';
import { createInput } from './input.js';
import { money } from './money.js';
import { TIERS, createScaler, pickTier } from './quality.js';
import { load, store, wipe } from './save.js';
import { createScenery } from './scenery.js';
import { createFarCars } from '../render/far-cars.js';
import { createTrims } from '../render/trims.js';
import { savePhoto } from './photo.js';
import { placeOf } from './place.js';
import { BEND } from '../world/bend.js';
import { createTravel } from './travel.js';
import { createCityShade } from '../render/city-shade.js';
import { createHorizon } from '../render/horizon.js';
import { createLandmarks } from '../render/landmarks.js';
import { setLens } from '../render/lens.js';

const BASE = import.meta.env.BASE_URL, CITY = new URL('../city/', new URL(BASE, location.href)).href;   // 本物の街のデータは、公開フォルダの city/ にある
export async function boot() {
  const q = new URLSearchParams(location.search), save = load(), id = q.get('q') || save.set.tier || pickTier({ ua: navigator.userAgent, touch: navigator.maxTouchPoints, cores: navigator.hardwareConcurrency, memory: navigator.deviceMemory || 8 }), tier = { id, ...(TIERS[id] || TIERS.mid) };
  const canvas = document.getElementById('view'), ui = document.getElementById('ui'), gate = document.querySelector('.gate'), go = gate.querySelector('button'), bar = gate.querySelector('.load i'), prog = (v) => { bar.style.width = v * 100 + '%'; };
  const view = createView(canvas, tier), { scene, camera, renderer } = view, sky = createSky({ scene, renderer, loader: new THREE.TextureLoader(), base: BASE }), surface = createSurface({ base: BASE, px: tier.px }), leaves = createLeaves(), lamps = createLightmap(), rain = createRain(scene, tier.id === 'low' ? 700 : 1600), snow = createSnow(scene, tier.id === 'low' ? 700 : 1700);
  const interior = createInterior({ scene, renderer, camera, surface, clouds: createCloudSea(scene), size: { low: 384, mid: 640, high: 1024, ultra: 1280 }[tier.id] || 640 }); let frame = 0; const eyeAt = new THREE.Vector3();
  const clock = createClock({ hour: +(q.get('h') || save.hour), day: save.day, weather: q.get('w') || save.weather, real: save.set.real }), I = createInput(canvas), hud = createHud(ui), map = createMap(ui), sound = createSound(save.set.sound); const touch = createTouch(ui, I, hud); I.sense = save.set.sense; hud.mode('walk'); prog(0.1);
  const [scans] = await Promise.all([fetch(BASE + 'props.json').then((r) => r.json()), surface.load()]); prog(0.35);
  const veil = createVeil(ui), dialog = createDialog(ui, I), scenery = createScenery(scene, surface); let dirty = true;
  const G = createGame({ view, surface, clock, tier, base: BASE, save, input: I, hud, sound }); let first = LANDS[q.get('land')] ? q.get('land') : LANDS[save.land] ? save.land : 'jp'; if (REAL.has(first)) await openCity(CITY, first).catch((e) => { console.error('[街]', e); first = 'jp'; }); const at = q.get('at') ? q.get('at').split(',').map(Number) : first === save.land ? save.at : null;
  const studio = createStudio({ view, G, surface, interior, light: () => daylight(clock.hour, clock.w), frames: tier.id === 'low' ? 6 : 9, every: tier.id === 'low' ? 8 : 4 }), finder = createViewfinder(ui), clips = createClips({ canvas: view.renderer.domElement }); G.dialog = dialog; const phone = createPhone(ui), gauge = createGauge(ui, I); let gone = false; const trims = createTrims(scene, tier), farCars = createFarCars(scene, tier), horizon = createHorizon(scene), shade = createCityShade(tier.reach), landmarks = createLandmarks(scene, surface, (i) => town.mark(i)), town = createStreamer({ scene, surface, leaves, scans, city: CITY, tier, onNear: (c) => { dirty = true; G.addChunk(c); }, onDrop: (c) => { dirty = true; G.dropChunk(c); }, onFar: (f) => { if (f.arts.length) dirty = true; }, onHorizon: (h) => { horizon.show(h, G.land.base === 'us'); shade.show(G.land.real ? h.box : null); }, onCover: horizon.cover, onMarks: (d) => { landmarks.show(d.marks, d.arts); dirty = true; }, onMark: (d) => landmarks.add(d.i, d.pack) }), visit = (id, p = null) => { G.go(id, p); horizon.clear(); shade.show(null); landmarks.clear(); town.go(id, !!G.land.real); map.setLand(G.land); scenery.go(G.land); dirty = true; G.play?.go(); }; visit(first, at); createGateTo(gate, first); const travel = (G.travel = createTravel({ G, scene, surface, camera, clock, save, hud, dialog, veil, visit, busy: () => town.busy > 0, load: (id) => openCity(CITY, id) })); G.play = createPlay({ guide: createMapGuide(ui), gear: createToys(scene, surface), show: createToys(scene, surface), shower: createShower(scene, tier.id === 'low' ? 2000 : 3600), still: createStill(scene, surface), stage: createStill(scene, surface), view, relamp: () => lamps.touch(), clips, G, interior, prop: createProp(scene, surface), steam: createSteam(scene, tier.id === 'low' ? 4 : 12), scenery, save, hud, dialog, clock, sound, veil, map, phone, gauge, rhythm: createRhythm(ui, sound), I, tier, scene, beacon: createBeacon(scene), ball: createBall(scene, surface), toys: createToys(scene, surface), screen: createScreen(scene), fun: createFunUi(ui), busy: () => town.busy, keep: () => keep(), visit, city: (id) => openCity(CITY, id), reset: () => { gone = true; wipe(); location.search = ''; }, studio, finder, savePhoto, camera, touch }); G.play.go(); await G.load().then(() => prog(0.6));
  const relight = (dt, now) => { const L = daylight(clock.hour, clock.w); view.deep = G.land.real ? 1 : 0.35; view.light(L); if (G.tv && L.lamps > 0.05) view.final.uniforms.uE.value *= 1.36; /* 夜の配信は、カメラを明るめに */ sky.update(L, dt, now); shade.update(L, camera.position.x, camera.position.z); view.room = G.tv ? null : interior.update(L, G.room?.lamp ?? 1, tier.id === 'low' ? 30 : tier.id === 'mid' ? 10 : 4, frame++); G.lamps = L.lamps; G.dayK = L.day; }; relight(0.016, true); sky.onCloud(() => sky.refresh());
  const ear = createEar(), amb = { hour: 0, rain: 0, green: 0, sea: 0, crowd: 0, room: 0, cabin: 0, jp: 0, hot: 0 }, scaler = createScaler(), timer = new THREE.Timer(); let playing = false, saveIn = 12, area = '', free = null, held = 0;
  const D = (window.__ow = { trims, farCars, view, studio, sky, town, landmarks, scene, visit, travel, camera, THREE, BEND, G, clock, map, hud, save, input: I, set(h, x) { clock.hour = h; if (x) { if (x.is) clock.set(x.is, true); Object.assign(clock.w, x); } relight(0.016, true); }, go(x, y, z, a, b) { free = [x, y, z, a || 0, b || 0]; }, unfree() { free = null; }, get busy() { return town.busy; }, frames: 0, play: () => start(), step: (dt) => G.step(dt) });
  const start = () => { if (playing) return; playing = true; sound.start(); gate.style.opacity = 0; setTimeout(() => gate.remove(), 500); G.cam.snap(); hud.say(I.touch ? '左で歩く・右をなぞって見回す' : 'WASD で歩く・Shift で走る・E で乗る / 話す・M で地図', 6); }; go.addEventListener('click', start); if (q.has('play')) start();
  const keep = () => { const m = G.me; if (gone || !playing || G.mode === 'train' || G.mode === 'fly') return; save.land = G.land.id; save.at = G.room ? [...(G.room.out || G.land.start)] : [m.x, m.y + 0.1, m.z, m.yaw]; save.hour = clock.hour; save.day = clock.day; save.weather = clock.weather; store(save); }; addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) { keep(); sound.pause(); } else sound.resume(); });
  renderer.setAnimationLoop((now) => {
    timer.update(now); const dt = Math.min(0.05, timer.getDelta()), m = G.me, p = camera.position; clock.step(playing && !G.still ? dt : 0); relight(dt);
    if (I.take('phone') && playing && !(G.play.hold > 0)) phone.toggle(); if (I.take('map')) map.toggle(); if (!map.open || !playing) { G.step(playing ? dt : Math.min(dt, 0.033)); } else { I.read(); I.end(); }
    if (free) setLens(camera, free[0], free[1], free[2], free[4], free[3]); else if (!playing) { const t = now / 1000; const s = G.land.real ? [m.x, 0, m.z] : G.land.start, v = G.land.view || [-43, 9.5, 12, -0.08, -0.72]; setLens(camera, s[0] + v[0] + Math.sin(t * 0.05) * 6, v[1], s[2] + v[2], v[3], v[4] + Math.sin(t * 0.04) * 0.1); } camera.updateMatrixWorld(); const E = camera.at, H = G.land.real && !playing && !free ? m : E; /* 空から見る はじめの画面でも、細かい街は自分のまわりに作る */ town.update(H.x, H.z); landmarks.update(E.x, E.z);
    if (dirty) { dirty = false; scenery.lay(town.near.values(), E, (function* () { yield* town.signs(); yield* landmarks.arts; })()); G.play.signs([...town.near.values()].flatMap((c) => c.arts)); lamps.touch(); trims.touch(); } trims.update(camera.position, town.near.values(), !!G.land.real && !G.room); farCars.update(E, G.land, !G.room || !!G.tv, now / 1000); scenery.update(now / 1000);
    lamps.update(p.x, p.z, [...[...town.near.values()].map((c) => c.lights), G.play.fence.lamp, G.play.watch.lamp, G.play.admin.events.lamps], E, G.play.station.lift); snow.update(p, now / 1000, G.room && !G.tv ? 0 : clock.w.snow, G.dayK); rain.update(G.room && !G.tv ? eyeAt.set(...interior.eye) : p, now / 1000, clock.w.rain, G.dayK); studio.run(); G.draw(); G.play.fight.late(playing ? dt : 0); const r = G.ride; view.draw(dt, r && !free ? Math.max(0, (Math.hypot(r.vx, r.vz) - 24) / 40) : 0); studio.after(); clips.after(); D.frames++;
    if (!playing) { const k = town.near.size / Math.max(1, town.near.size + town.busy); prog(0.6 + 0.4 * k); if (go.disabled && (k > 0.9 || (held += dt) > 12)) { go.disabled = false; go.textContent = 'はじめる'; } return; }
    hud.tick(now / 1000, clock, money(save.yen, G.land)); ui.classList.toggle('indoor', !!G.room); map.pins = G.pins || []; map.update(dt, m.x, m.z, G.cam.yaw, m.yaw, r ? 0.72 : 1); const n = G.land.streets ? G.land.streets.way.corner(m.x, m.z) : G.land.roads.at(m.x, m.z), s = n.sig && Math.hypot(n.x - m.x, n.z - m.z) < 22 ? signalState(n.a, n.b, G.traffic.time, n.all) : null; let td = 1e9; if (G.rail) for (const t of G.rail.trains) if (t.v > 1) for (const c of t.cars) td = Math.min(td, Math.hypot(c.x - m.x, c.z - m.z));
    { const e = ear(dt, G.land, m.x, m.z, m.y, bustle(clock.hour)); amb.hour = clock.hour; amb.rain = clock.w.rain; amb.green = e.green; amb.sea = e.sea; amb.crowd = e.crowd; amb.room = G.room ? 1 : 0; amb.cabin = G.play.flight.plug ? 1 : 0; amb.bath = G.play.bathing.on || G.play.bathing.dipping ? 1 : 0; amb.jp = G.land.base === 'jp'; amb.hot = clock.w.rain < 0.1; }
    sound.update(dt, { amb, talk: dialog.open, car: r ? { v: Math.hypot(r.vx, r.vz), top: r.model.speed / 3.6, gas: I.gas, slip: r.slip || 0, bike: r.model.bike, voice: r.model.voice, ev: r.model.ev } : null, speed: m.speed || 0, steps: m.steps, ground: m.on && G.mode === 'walk', busy: (G.room ? 0.12 : 1) * bustle(clock.hour) * (G.land.busy?.(m.x, m.z) ?? 1), rain: clock.w.rain * (G.room ? 0.25 : 1), train: G.room ? 1e9 : td, siren: Math.max(G.play.cops.level >= 1 ? 1 - G.play.cops.near / 150 : 0, r?.siren ? 0.62 : 0), us: G.land.base === 'us', walk: s && (s.pv === 'g' || s.ph === 'g') ? 1 : 0 }); if (G.honk) { G.honk = false; sound.horn(); }
    const w = placeOf(G.land, m); if (w !== area) { area = w; hud.spot(w); } saveIn -= dt; if (saveIn < 0) { saveIn = 12; keep(); } if (!document.hidden && !q.has('fix') && scaler.step(timer.getDelta())) view.setScale(scaler.scale);
  });
}
