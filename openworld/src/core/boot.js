// 起動の順番（配線だけ）
import * as THREE from 'three';
import { TIERS, pickTier } from './quality.js';
import { createView } from '../render/view.js';
import { createSky } from '../render/sky.js';
import { createSurface } from '../render/surface.js';
import { createLeaves } from '../render/leaves.js';
import { createLightmap } from '../render/lightmap.js';
import { createSigns } from '../render/signs.js';
import { WEATHER, daylight } from '../render/daylight.js';
import { createStreamer } from '../world/streamer.js';
import { JP_ART, drawJpArt, jpRect } from '../world/jp/art.js';
import { VEND_ART, drawVendArt, vendRect } from '../world/jp/vend-art.js';
import { vendPrints } from '../world/jp/vend.js';

const BASE = import.meta.env.BASE_URL;
export async function boot() {
  const q = new URLSearchParams(location.search), id = q.get('q') || pickTier({ ua: navigator.userAgent, touch: navigator.maxTouchPoints, cores: navigator.hardwareConcurrency, memory: navigator.deviceMemory || 8 }), tier = { ...TIERS[id] };
  const view = createView(document.getElementById('view'), tier), { scene, camera, renderer } = view, sky = createSky({ scene, renderer, loader: new THREE.TextureLoader(), base: BASE });
  const surface = createSurface({ base: BASE, px: tier.px }), leaves = createLeaves(), lamps = createLightmap(), scans = await (await fetch(BASE + 'props.json')).json(); await surface.load();
  const signs = createSigns(scene, { size: JP_ART, draw: drawJpArt, rect: jpRect, cap: 1800, dim: 0 }, 'jp'), prints = createSigns(scene, { size: VEND_ART, draw: drawVendArt, rect: vendRect, cap: 700, dim: 0.25 }, 'vend'); let dirty = true;
  const town = createStreamer({ scene, surface, leaves, scans, tier, onNear: () => { dirty = true; }, onDrop: () => { dirty = true; } }); town.go('jp');
  const w = { ...WEATHER[q.get('w') || 'fair'], wet: +(q.get('wet') || 0) }; let hour = +(q.get('h') || 10);
  const eye = (q.get('at') || '14,1.7,40,0,0').split(',').map(Number); camera.position.set(eye[0], eye[1], eye[2]); camera.rotation.set(eye[4] || 0, eye[3] || 0, 0);
  const relight = (now) => { const L = daylight(hour, w); view.light(L); sky.update(L, 0.016, now); }; relight(true); sky.onCloud(() => sky.refresh());
  const D = (window.__ow = { view, sky, town, scene, camera, THREE, set(h, x) { hour = h; Object.assign(w, x || {}); relight(true); }, go(x, y, z, a, b) { camera.position.set(x, y, z); camera.rotation.set(b || 0, a || 0, 0); }, get busy() { return town.busy; }, frames: 0 });
  renderer.setAnimationLoop(() => {
    const p = camera.position; town.update(p.x, p.z); if (dirty) { dirty = false; const a = [], v = []; for (const c of town.near.values()) { a.push(...c.arts); for (const m of c.marks) if (m.kind === 'vend') v.push(...vendPrints(m)); } const d = (s) => Math.hypot(s[1] - p.x, s[3] - p.z); signs.set(a.sort((m, n) => d(m) - d(n))); prints.set(v); lamps.touch(); }
    lamps.update(p.x, p.z, [...town.near.values()].map((c) => c.lights)); relight(false); view.draw(0.016); D.frames++;
  });
}
