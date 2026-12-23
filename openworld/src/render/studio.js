// SNS の写真を撮る係: 本物の街・街の人・車・料理を、ゲームの中で 1 枚ずつ撮る。1 こまに 1 枚までなので、重くならない
import * as THREE from 'three';
import { cornerOf } from '../play/spots.js';
import { STOCK } from '../play/goods.js';
import { pack } from '../world/chunk.js';
import { createKit } from '../world/home/kit.js';
import { CHUNK_D, CHUNK_W } from '../world/jp/grid.js';
import { layerOf } from '../world/jp/layers.js';
import { createMesher } from '../world/jp/mesh.js';
import { DISHES } from '../world/shop/dishes.js';
import { drawBrandArt, RECT } from '../world/shop/art.js';
import { GOODS3D } from '../world/shop/fixtures.js';
import { U } from './shared.js';

const TOP = 900, BACK = [0xd8c8b4, 0xb8c8d0, 0xe0c0b8, 0xc0ccb0, 0xd0c0d8, 0xe4d4a8], TABLE = [[0x9a7048, 'oak'], [0xe8e4dc, 'marble'], [0x4a3626, 'oak'], [0xd8c8a8, 'oak']];
export function createStudio({ view, G, surface, interior, light, frames = 8, every = 3 }) {
  const { renderer, scene, camera } = view, dom = renderer.domElement, cv = document.createElement('canvas'), c2 = cv.getContext('2d'), queue = [], was = { p: new THREE.Vector3(), r: new THREE.Euler() }; let tick = 0, grab = null;
  const rand = (s) => { let v = Math.floor(s * 2147483646) + 1; return () => ((v = (v * 16807) % 2147483647) / 2147483647); };
  const hold = () => { was.p.copy(camera.position); was.r.copy(camera.rotation); was.fov = camera.fov; was.far = camera.far; was.near = camera.near; was.mask = camera.layers.mask; was.room = view.room; }, back = () => { camera.position.copy(was.p); camera.rotation.copy(was.r); camera.fov = was.fov; camera.far = was.far; camera.near = was.near; camera.layers.mask = was.mask; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); view.room = was.room; view.light(light()); G.extra.length = 0; };
  /** 今の画面のまん中を、w × h に切り取る */
  const crop = (w, h, q = 0.74) => { const W = dom.width, H = dom.height, k = Math.min(W / w, H / h); cv.width = w; cv.height = h; c2.imageSmoothingQuality = 'high'; c2.drawImage(dom, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k, 0, 0, w, h); return cv.toDataURL('image/jpeg', q); };
  const shoot = (s, fov) => { const k = Math.min(dom.width / s.w, dom.height / s.h), f = (dom.height / (s.h * k)) * Math.tan((fov * Math.PI) / 360); camera.fov = (Math.atan(f) * 360) / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); if (s.k === 'self' || s.what === 'dance') view.final.uniforms.uE.value *= 1.32; G.draw(); view.draw(0, 0); return crop(s.w, s.h); };
  const aim = (x, y, z, tx, ty, tz) => { camera.position.set(x, y, z); camera.rotation.set(Math.atan2(ty - y, Math.hypot(tx - x, tz - z)), Math.atan2(x - tx, z - tz), 0); };
  /** 近くの歩道から、見通しのよい所をさがす */
  function spot(r, far = 16) {
    const S = G.solids, m = G.me, R = G.land.roads, o = G.room?.out || [m.x, 0, m.z]; let b = null, best = 0;
    for (let k = 0; k < 36; k++) { const a = r() * 6.283, d = 6 + r() * 60, n = R.nearest(o[0] + Math.sin(a) * d, o[2] + Math.cos(a) * d); if (!G.loaded.has(Math.floor(n.x / CHUNK_W) + ',' + Math.floor(n.z / CHUNK_D))) continue; const sx = r() < 0.5 ? 1 : -1, sz = r() < 0.5 ? 1 : -1, c = cornerOf(G.land, n, sx, sz); c.x -= sx * 1.5; c.z -= sz * 1.5; const q = { x: c.x, z: c.z }; if (S.push(q, 1.1, 0.6, 1.8)) continue; const along = Math.floor(r() * 4) * 1.5708 + (r() - 0.5) * 0.5, y = 1.5 + r() * 0.5, dx = Math.sin(along), dz = Math.cos(along), v = Math.min(...[-0.9, 0, 0.9].map((s) => S.ray(c.x + dz * s, y, c.z - dx * s, c.x + dz * s * 3 - dx * 40, y, c.z - dx * s * 3 - dz * 40) * 40)); if (v > best) { best = v; b = { x: c.x, y, z: c.z, yaw: along, v }; } if (best > far * 2) break; }
    if (b && best > far * 0.4) return b; for (let k = 0; k < 12; k++) { const yaw = r() * 6.283, v = S.ray(o[0], 1.6, o[2], o[0] - Math.sin(yaw) * 40, 1.6, o[2] - Math.cos(yaw) * 40) * 40; if (v > best) { best = v; b = { x: o[0], y: 1.6, z: o[2], yaw, v }; } } return b || { x: o[0], y: 1.6, z: o[2], yaw: 0, v: 1 };
  }
  const head = (kind) => G.people.kinds.get(kind)?.k?.piv?.[4]?.[1] || 1.5, person = (p, x, y, z, yaw, clip, t) => ({ kind: p.kind, x, y, z, yaw, clip, t, fromT: 0, blend: 1, from: null, size: 1, skin: p.look?.skin || 1, top: p.look?.top, low: p.look?.low, hair: p.look?.hair || null });
  const outside = (f) => { view.room = null; view.light(light()); camera.layers.set(0); return interior.outside(f); };
  const city = (s, i = 0) => outside(() => { const r = rand(s.seed), q = (s.at ||= spot(r)), st = i * 0.42; camera.position.set(q.x - Math.sin(q.yaw) * st, q.y + Math.sin(i * 1.3) * 0.02, q.z - Math.cos(q.yaw) * st); camera.rotation.set(0.02 + r() * 0.14, q.yaw, 0); return shoot(s, 46 + r() * 24); });
  const self = (s, i = 0) => outside(() => {
    const r = rand(s.seed), p = s.p, q = (s.at ||= spot(r, 6)), full = s.k === 'clip', d = full ? 2.9 : 0.74 + r() * 0.5, H = head(p.kind), dx = -Math.sin(q.yaw), dz = -Math.cos(q.yaw), y = G.solids.ground(q.x + dx * d, q.z + dz * d, 1, 0.2), clip = full ? ['jog', 'wave', 'walk', 'talk'][Math.floor(r() * 4)] : r() < 0.4 ? 'wave' : r() < 0.6 ? 'talk' : 'idle'; const S = full ? q : { x: q.x, z: q.z };
    G.extra.push(person(p, S.x + dx * d, y, S.z + dz * d, q.yaw + (r() - 0.5) * 0.6, clip, full ? i * 0.13 : 0.8)); aim(S.x, y + H + (full ? -0.4 : 0.16 + r() * 0.12), S.z, S.x + dx * d + dz * 0.06, y + H + (full ? -0.62 : -0.03), S.z + dz * d); return shoot(s, full ? 46 : 50);
  });
  const car = (s) => { const r = rand(s.seed), m = G.me, L = G.parked.filter((c) => Math.hypot(c.x - m.x, c.z - m.z) < 80 && (c.y || 0) < 3), c = (s.car ||= L[Math.floor(r() * L.length)]); if (!c || G.room) return city(s); return outside(() => { for (let k = 0; k < 8; k++) { const a = c.yaw + (r() < 0.7 ? 0 : Math.PI) + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.5), d = 4.9 + r(), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d, y = 0.9 + r() * 0.7; if (G.solids.push({ x, z }, 0.3, 0.5, 1.6) || (k < 7 && G.solids.ray(x, y, z, c.x, 0.9, c.z) < 0.45)) continue; aim(x, y, z, c.x, 0.62, c.z); return shoot(s, 44); } return city({ ...s, car: null, at: null }); }); };
  /** 小さな撮影部屋: 台の上に物を置く・人の顔を撮る */
  function booth(s, i = 0) {
    const r = rand(s.seed ?? 0.5), x = G.me.x, z = G.me.z, M = createMesher(x, z), T = { wood: 0x9a7048, dark: 0x1d2023 }, L = layerOf, bg = s.bg ?? BACK[Math.floor(r() * BACK.length)], face = s.k === 'face', t = TABLE[Math.floor(r() * TABLE.length)], K = createKit(M, M, T, r); K.art = () => K; M.at(x, TOP, z);
    M.box(0, 1.3, -1.25, 3.4, 2.8, 0.1, bg, L('flat')).box(0, 1.3, 1.65, 3.4, 2.8, 0.1, 0xe4e0d8, L('flat')).box(-1.7, 1.3, 0.2, 0.1, 2.8, 3, 0xe4e0d8, L('flat')).box(1.7, 1.3, 0.2, 0.1, 2.8, 3, 0xe4e0d8, L('flat')).box(0, -0.05, 0.2, 3.4, 0.1, 3, bg, L('flat')).box(0, 2.7, 0.2, 3.4, 0.1, 3, 0xf0eeea, L('flat')); let far = 0.62, up = 0.42, ty = 0.035, fov = 27, a = (r() - 0.5) * 0.7 + i * 0.16;
    if (!face) { M.box(0, 0.76, 0, 1.6, 0.06, 1, t[0], L(t[1])); M.at(x, TOP + 0.79, z, s.item ? 0 : 0.2); if (s.item) { const g = STOCK[s.item], [f, c, k] = g?.bag || (g?.by === 'helvion' ? ['watch', 0x10233f] : g?.by === 'celiane' ? ['scent', 0xe8cf98] : g?.by === 'serra' ? ['shoes', 0x5a1626] : ['wallet', 0x5a3418]); (GOODS3D[f] || GOODS3D.wallet)(K, 0, 0, 0, c, k); const big = f === 'tote' || f === 'boston'; far = big ? 1.5 : f === 'shoes' ? 0.9 : 0.55; up = big ? 0.3 : 0.32; ty = big ? 0.15 : f === 'scent' ? 0.07 : 0.045; fov = 25; } else (DISHES[s.dish] || DISHES.latte)(K); }
    const mesh = surface.mesh(pack(M), x, z), V = [U.uRoom, U.uRoomLit, U.uWet].map((u) => [u, u.value]), S0 = U.uRoomSky.value.clone(), A = U.uAir.value.x, B = U.uRoomB.value.map((v) => v.clone()), W = U.uRoomW.value.map((v) => v.clone()), N0 = U.uRoomN.value[0].clone(); mesh.layers.set(1); scene.add(mesh);
    U.uRoom.value = 1; U.uRoomLit.value = 1; U.uWet.value = 0; U.uAir.value.x = 0; U.uRoomSky.value.setRGB(1.3, 1.34, 1.42); for (let k = 0; k < 8; k++) { U.uRoomB.value[k].w = 0; U.uRoomW.value[k].w = 0; } U.uRoomB.value[0].set(x + 0.9, TOP + 2.3, z + 0.9, 0.9); U.uRoomB.value[1].set(x - 1, TOP + 2.1, z - 0.4, 0.5); U.uRoomW.value[0].set(x - 1.5, TOP + 1.7, z + 0.4, 2.4); U.uRoomN.value[0].set(1, 0);
    view.room = { expo: 1, env: 0.16 }; view.light(light()); view.sun.intensity = 0; view.final.uniforms.uE.value = face ? 1.55 : 2.15; view.final.uniforms.uN.value = 0; camera.layers.set(1); camera.far = 6; camera.near = 0.05;
    if (face) { const H = TOP + head(s.p.kind) + 0.075; G.extra.push(person(s.p, x, TOP, z - 0.35, 0.12, 'idle', 0.4)); aim(x - 0.05, H + 0.02, z + 0.62, x, H, z - 0.35); fov = 21; } else { const Y = TOP + 0.79; aim(x + Math.sin(a) * far * Math.cos(up * 1.4), Y + ty + Math.sin(up * 1.4) * far, z + Math.cos(a) * far * Math.cos(up * 1.4), x, Y + ty, z); }
    const url = shoot(s, fov); scene.remove(mesh); mesh.geometry.dispose(); for (const [u, v] of V) u.value = v; U.uRoomSky.value.copy(S0); U.uAir.value.x = A; U.uRoomB.value.forEach((v, k) => v.copy(B[k])); U.uRoomW.value.forEach((v, k) => v.copy(W[k])); U.uRoomN.value[0].copy(N0); return url;
  }
  /** ブランドの広告（p）と印（e）は、絵をそのまま使う */
  function poster(n, part = 'p') { const [x, y, w, h] = RECT[part](n), k = part === 'p' ? 1.35 : 0.34, p = document.createElement('canvas'); p.width = w * k; p.height = h * k; const c = p.getContext('2d'); c.scale(k, k); c.translate(-x, -y); drawBrandArt(c); return p.toDataURL('image/jpeg', 0.86); }
  const DO = { city, self, car, face: booth, food: booth, item: booth };
  const clipOf = (s, i) => (s.what === 'dance' ? self(s, i) : s.what === 'turn' ? booth(s, i) : city({ ...s, at: (s.at ||= outside(() => spot(rand(s.seed)))) }, s.what === 'walk' ? i : 0));
  const need = (s) => (s.p?.kind ? G.people.kind(s.p.kind) : Promise.resolve());
  const T = {
    spot: (seed) => spot(rand(seed)),
    get busy() { return queue.length; }, clear() { for (const j of queue.splice(0)) j.ok(null); },
    /** s = { k: city・self・car・face・food・item・poster・clip, p 人, dish, item, seed, w, h } → 絵（clip は絵の並び） */
    ask(s, first = false) { if (s.k === 'poster') return Promise.resolve(poster(s.n, s.part)); return need(s).then(() => new Promise((ok) => { const j = { s: { w: 432, h: 540, seed: Math.random(), ...s }, ok, i: 0, out: [], gap: 0 }; if (first) queue.unshift(j); else queue.push(j); })); },
    /** 今の画面を、そのまま 1 枚にする（次に描いた後で返す） */
    now: (w, h, rough = 0) => new Promise((ok) => { grab = { w, h, rough, ok }; }),
    after() { if (!grab) return; const { w, h, rough, ok } = grab; grab = null; crop(w, h); if (rough) for (let i = 0; i < 2600 * rough; i++) { const v = Math.random() < 0.5 ? 255 : 0; c2.fillStyle = `rgba(${v},${v * (0.8 + Math.random() * 0.2)},${v},${0.05 + Math.random() * 0.12})`; c2.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.6, 1 + Math.random() * 1.6); } const url = cv.toDataURL('image/jpeg', 0.9), t = document.createElement('canvas'); t.width = 480; t.height = 600; const g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, 480, 600); ok({ url, small: t.toDataURL('image/jpeg', 0.7) }); },
    /** 本番の絵を描く直前に、毎こま呼ぶ */
    run() {
      tick++; const j = queue[0]; if (!j || G.mode === 'fly' || --j.gap > 0 || (j.i === 0 && tick % every)) return; hold(); let url = null; try { url = j.s.k === 'clip' ? clipOf(j.s, j.i) : (DO[j.s.k] || city)(j.s); } catch (e) { console.warn('写真が撮れませんでした', e); } back();
      if (j.s.k !== 'clip') { queue.shift(); return j.ok(url); } if (url) j.out.push(url); j.i++; j.gap = j.s.what === 'pass' ? 6 : 2; if (j.i >= frames) { queue.splice(queue.indexOf(j), 1); j.ok(j.out); }
    },
  }; return T;
}
