// 起動の順番と、1 こまの流れ（配線だけ）
import * as THREE from 'three';
import { createSound } from '../audio/sound.js';
import { signalState } from '../life/signals.js';
import { daylight } from '../render/daylight.js';
import { createLeaves } from '../render/leaves.js';
import { createLightmap } from '../render/lightmap.js';
import { createRain } from '../render/rain.js';
import { createSigns } from '../render/signs.js';
import { createSky } from '../render/sky.js';
import { createSurface } from '../render/surface.js';
import { createView } from '../render/view.js';
import { chat } from './social.js';
import { createDialog } from '../ui/dialog.js';
import { createHud } from '../ui/hud.js';
import { createMap } from '../ui/map.js';
import { createTouch } from '../ui/touch.js';
import { JP_ART, drawJpArt, jpRect } from '../world/jp/art.js';
import { VEND_ART, drawVendArt, vendRect } from '../world/jp/vend-art.js';
import { vendPrints } from '../world/jp/vend.js';
import { createStreamer } from '../world/streamer.js';
import { bustle, createClock } from './clock.js';
import { createGame } from './game.js';
import { createInput } from './input.js';
import { TIERS, createScaler, pickTier } from './quality.js';
import { load, store } from './save.js';

const BASE = import.meta.env.BASE_URL;
export async function boot() {
  const q = new URLSearchParams(location.search), save = load(), id = q.get('q') || save.set.tier || pickTier({ ua: navigator.userAgent, touch: navigator.maxTouchPoints, cores: navigator.hardwareConcurrency, memory: navigator.deviceMemory || 8 }), tier = { id, ...(TIERS[id] || TIERS.mid) };
  const canvas = document.getElementById('view'), ui = document.getElementById('ui'), gate = document.querySelector('.gate'), go = gate.querySelector('button'), bar = gate.querySelector('.load i'), prog = (v) => { bar.style.width = v * 100 + '%'; };
  const view = createView(canvas, tier), { scene, camera, renderer } = view, sky = createSky({ scene, renderer, loader: new THREE.TextureLoader(), base: BASE }), surface = createSurface({ base: BASE, px: tier.px }), leaves = createLeaves(), lamps = createLightmap(), rain = createRain(scene, tier.id === 'low' ? 700 : 1600);
  const clock = createClock({ hour: +(q.get('h') || save.hour), day: save.day, weather: q.get('w') || save.weather, real: save.set.real }), I = createInput(canvas), hud = createHud(ui), map = createMap(ui), sound = createSound(save.set.sound); createTouch(ui, I, hud); I.sense = save.set.sense; hud.mode('walk'); prog(0.1);
  const [scans] = await Promise.all([fetch(BASE + 'props.json').then((r) => r.json()), surface.load()]); prog(0.35);
  const dialog = createDialog(ui, I), signs = createSigns(scene, { size: JP_ART, draw: drawJpArt, rect: jpRect, cap: 1800, dim: 0 }, 'jp'), prints = createSigns(scene, { size: VEND_ART, draw: drawVendArt, rect: vendRect, cap: 700, dim: 0.25 }, 'vend'); let dirty = true;
  const G = createGame({ view, clock, tier, base: BASE, save, input: I, hud, sound }), at = q.get('at') ? q.get('at').split(',').map(Number) : save.at; G.go('jp', at);
  G.dialog = dialog; G.onTalk = (p) => chat(G, p, { clock, dialog }); const town = createStreamer({ scene, surface, leaves, scans, tier, onNear: (c) => { dirty = true; G.addChunk(c); }, onDrop: (c) => { dirty = true; G.dropChunk(c); } }); town.go('jp'); map.setLand(G.land); await G.load().then(() => prog(0.6));
  const relight = (dt, now) => { const L = daylight(clock.hour, clock.w); view.light(L); sky.update(L, dt, now); G.lamps = L.lamps; G.dayK = L.day; }; relight(0.016, true); sky.onCloud(() => sky.refresh());
  const scaler = createScaler(), timer = new THREE.Timer(); let playing = false, saveIn = 12, area = '', free = null, held = 0;
  const D = (window.__ow = { view, sky, town, scene, camera, THREE, G, clock, map, hud, save, input: I, set(h, x) { clock.hour = h; if (x) { if (x.is) clock.set(x.is, true); Object.assign(clock.w, x); } relight(0.016, true); }, go(x, y, z, a, b) { free = [x, y, z, a || 0, b || 0]; }, unfree() { free = null; }, get busy() { return town.busy; }, frames: 0, play: () => start(), step: (dt) => G.step(dt) });
  const start = () => { if (playing) return; playing = true; sound.start(); gate.style.opacity = 0; setTimeout(() => gate.remove(), 500); G.cam.snap(); hud.say(I.touch ? '左で歩く・右をなぞって見回す' : 'WASD で歩く・Shift で走る・E で乗る / 話す・M で地図', 6); }; go.addEventListener('click', start); if (q.has('play')) start();
  const keep = () => { const m = G.me; if (!playing || G.mode === 'train') return; save.at = [m.x, m.y + 0.1, m.z, m.yaw]; save.hour = clock.hour; save.day = clock.day; save.weather = clock.weather; store(save); }; addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) { keep(); sound.pause(); } else sound.resume(); });
  const place = (m) => { for (const z of G.land.areas) if (z.name && m.x > z.x0 && m.x < z.x1 && m.z > z.z0 && m.z < z.z1) return z.name; return G.land.name; };
  renderer.setAnimationLoop((now) => {
    timer.update(now); const dt = Math.min(0.05, timer.getDelta()), m = G.me, p = camera.position; clock.step(playing ? dt : 0); relight(dt);
    if (I.take('map')) map.toggle(); if (!map.open || !playing) { G.step(playing ? dt : Math.min(dt, 0.033)); } else { I.read(); I.end(); }
    if (free) { p.set(free[0], free[1], free[2]); camera.rotation.set(free[4], free[3], 0); } else if (!playing) { const t = now / 1000; p.set(-34 + Math.sin(t * 0.05) * 6, 9.5, 46); camera.rotation.set(-0.08, -0.72 + Math.sin(t * 0.04) * 0.1, 0); } camera.updateMatrixWorld(); town.update(p.x, p.z);
    if (dirty) { dirty = false; const a = [], v = []; for (const c of town.near.values()) { a.push(...c.arts); for (const k of c.marks) if (k.kind === 'vend') v.push(...vendPrints(k)); } const d = (s) => Math.hypot(s[1] - p.x, s[3] - p.z); signs.set(a.sort((i, j) => d(i) - d(j))); prints.set(v); lamps.touch(); }
    lamps.update(p.x, p.z, [...town.near.values()].map((c) => c.lights)); rain.update(p, now / 1000, clock.w.rain, G.dayK); G.draw(); const r = G.ride; view.draw(dt, r && !free ? Math.max(0, (Math.hypot(r.vx, r.vz) - 24) / 40) : 0); D.frames++;
    if (!playing) { const k = town.near.size / Math.max(1, town.near.size + town.busy); prog(0.6 + 0.4 * k); if (go.disabled && (k > 0.9 || (held += dt) > 12)) { go.disabled = false; go.textContent = 'はじめる'; } return; }
    hud.tick(now / 1000, clock, save.yen); map.pins = G.pins || []; map.update(dt, m.x, m.z, G.cam.yaw, m.yaw, r ? 0.72 : 1); const n = G.land.roads.nearest(m.x, m.z), s = n.sig && Math.hypot(n.x - m.x, n.z - m.z) < 22 ? signalState(n.a, n.b, G.traffic.time, n.all) : null; let td = 1e9; if (G.rail) for (const t of G.rail.trains) if (t.v > 1) for (const c of t.cars) td = Math.min(td, Math.hypot(c.x - m.x, c.z - m.z));
    sound.update(dt, { car: r ? { v: Math.hypot(r.vx, r.vz), top: r.model.speed / 3.6, gas: I.gas, slip: r.slip || 0, bike: r.model.bike } : null, speed: m.speed || 0, steps: m.steps, ground: m.on && G.mode === 'walk', busy: bustle(clock.hour) * (G.land.busy?.(m.x, m.z) ?? 1), rain: clock.w.rain, train: td, walk: s && (s.pv === 'g' || s.ph === 'g') ? 1 : 0 }); if (I.take('horn')) sound.horn();
    const w = place(m); if (w !== area) { area = w; hud.spot(w); } saveIn -= dt; if (saveIn < 0) { saveIn = 12; keep(); } if (!document.hidden && !q.has('fix') && scaler.step(timer.getDelta())) view.setScale(scaler.scale);
  });
}
