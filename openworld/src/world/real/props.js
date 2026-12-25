// 本物の街の、道ばたの物: 木・街灯・自販機・止まっている車など（純ロジック）。場所は写し取った物、形は今までの街の形を使う
import { layerOf } from '../jp/layers.js';
import { VEND_COLOR } from '../jp/vend.js';
import { chance } from './houses.js';
import { D, FLOOR, NW, ND, STEP, W } from './ground.js';

const GLOSS = layerOf('gloss'), FLAT = layerOf('flat'), GLOW = layerOf('lamp'), CONC = layerOf('concrete'), WARM = [1, 0.85, 0.62], COOL = [0.85, 0.95, 1];
/** env = { S, put(形, x, y, z, 大きさ, 向き), leaf(同じ・葉), us, raster, x0, z0, high, box(固い箱), light(灯り), marks } */
export function buildProps(things, env) {
  const { S, put, us, high, box, light, marks } = env, at = (x, z) => { const i = Math.floor((x - env.x0) / STEP), j = Math.floor((z - env.z0) / STEP); return i < 0 || j < 0 || i >= NW || j >= ND ? 0 : env.raster[j * NW + i]; };
  for (const [k, x, z, yaw, big] of things) {
    const v = at(x, z), f = FLOOR[v]; if (v === 5 || (v === 1 && k !== 'tree')) continue; const y = high(x, z) + f, c = (i) => chance(x, z, i), sx = Math.sin(yaw), sz = Math.cos(yaw), arm = Math.atan2(-sz, sx);
    if (k === 'tree' || k === 'wood') { if (v === 1) continue; const h = k === 'wood' ? 8 + c(1) * 7 : us ? 6.5 + c(1) * 6 : 5.5 + c(1) * 5, kind = us ? (c(2) < 0.14 ? 'ginkgo' : c(2) < 0.2 ? 'maple' : 'leaf') : k === 'wood' ? (c(2) < 0.2 ? 'sakura' : c(2) < 0.32 ? 'maple' : 'leaf') : c(2) < 0.4 ? 'ginkgo' : c(2) < 0.52 ? 'sakura' : 'leaf'; env.tree(kind, x, y, z, h, 1 + Math.floor(c(3) * 9e5), k === 'wood' && c(4) < 0.6); box(x, f + h * 0.2, z, 0.4, h * 0.4, 0.4); if (k === 'tree' && v === 2) S.box(x, y - 0.02, z, 1.3, 0.05, 1.3, yaw, 0x4a3f34, FLAT); }
    else if (k === 'lamp') { const h = big ? 8.6 : us ? 7.4 : 5.6; put('lamp', x, y, z, { h }, arm); box(x, f + 2, z, 0.3, 4, 0.3); light(x + sx * 1.4, z + sz * 1.4, us ? [1, 0.8, 0.52] : WARM, 1.1, big ? 19 : 14); }
    else if (k === 'vend') { const q = Math.floor(c(1) * 4); put('vend', x, y, z, { c: VEND_COLOR[q], k: q }, yaw); box(x, f + 0.93, z, 0.95, 1.86, 0.95); light(x + sx * 0.9, z + sz * 0.9, COOL, 0.6, 3.6); marks.push({ t: 'mesh', kind: 'vend', x, y: f, z, yaw, o: { c: VEND_COLOR[q], k: q } }); }
    else if (k === 'bench') { put('scan', x, y, z, { id: 'bench', s: 1 }, yaw); box(x, f + 0.25, z, 0.9, 0.5, 0.9); }
    else if (k === 'hydrant') { if (us) { put('hydrant', x, y, z, {}, yaw); box(x, f + 0.38, z, 0.34, 0.76, 0.34); } else S.box(x, y - 0.01, z, 0.5, 0.03, 0.4, yaw, 0xd8b02a, FLAT); }
    else if (k === 'post') { if (us) put('mailbox', x, y, z, {}, yaw); else { S.box(x, y, z, 0.16, 0.5, 0.16, yaw, 0x8a1f1a, GLOSS); S.box(x, y + 0.5, z, 0.52, 0.86, 0.46, yaw, 0xc8261c, GLOSS); S.box(x + sx * 0.235, y + 1.08, z + sz * 0.235, 0.34, 0.05, 0.02, yaw, 0x2a0c0a, FLAT); } box(x, f + 0.7, z, 0.55, 1.4, 0.55); }
    else if (k === 'pole') { if (!us) put('pole', x, y, z, { h: 9.4, tank: c(1) < 0.3 ? 1 : 0, seed: Math.floor(c(2) * 99) }, yaw); else { S.box(x, y, z, 0.26, 9.5, 0.26, yaw, 0x6a5540, CONC); S.box(x, y + 8.6, z, 2.2, 0.12, 0.1, yaw, 0x5a4836, FLAT); } box(x, f + 2, z, 0.36, 4, 0.36); }
    else if (k === 'bin') { if (us) put('basket', x, y, z, {}); else put('scan', x, y, z, { id: 'trash', s: 0.9 }, yaw); box(x, f + 0.42, z, 0.6, 0.84, 0.6); }
    else if (k === 'bike') { const n = 3 + Math.floor(c(1) * 5); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.62, u = x + sz * o, w = z - sx * o; if (at(u, w) === 1) continue; put('bike', u, y, w, { c: [0x2f6fae, 0xc23a2e, 0x3a3f44, 0x8a8f94, 0x3f8a5a, 0xd8d8d2][Math.floor(c(5 + i) * 6)] }, yaw + 0.1 * (c(20 + i) - 0.5)); } box(x, f + 0.5, z, 1, 1, 1); }
    else if (k === 'bollard') { S.box(x, y, z, 0.13, 0.82, 0.13, yaw, us ? 0x3a3d40 : 0xd8d4c8, GLOSS); S.box(x, y + 0.6, z, 0.14, 0.1, 0.14, yaw, 0xe0a020, FLAT); box(x, f + 0.41, z, 0.16, 0.82, 0.16); }
    else if (k === 'busstop') { const c0 = us ? 0x2f5f9a : 0x2f7a5c; S.box(x, y, z, 0.07, 2.6, 0.07, yaw, 0x8d9296, GLOSS); S.box(x, y + 2.05, z, 0.5, 0.55, 0.05, yaw, c0, GLOSS); S.box(x, y + 0.9, z, 0.42, 0.7, 0.05, yaw, 0xf0f0ec, FLAT); box(x, f + 1.3, z, 0.2, 2.6, 0.2); }
    else if (k === 'subway') entrance(S, x, y, z, yaw, us, light);
  }
}
/** 地下鉄の入口 */
function entrance(S, x, y, z, yaw, us, light) {
  const P = (a, b) => [x + a * Math.cos(yaw) + b * Math.sin(yaw), z - a * Math.sin(yaw) + b * Math.cos(yaw)], B = (a, h, b, w, t, d, c, l) => { const [u, v] = P(a, b); S.box(u, y + h, v, w, t, d, yaw, c, l); };
  if (us) { const g = 0x1f4a34; for (const a of [-1, 1]) { B(a, 0, 0, 0.1, 1.05, 3.6, g, GLOSS); B(a, 0, 1.8, 0.14, 2.5, 0.14, g, GLOSS); B(a, 2.5, 1.8, 0.4, 0.4, 0.4, 0x5fd08a, GLOW); } B(0, 0, -1.8, 2, 1.05, 0.1, g, GLOSS); B(0, 0, 0, 1.8, 0.03, 3.5, 0x14171a, FLAT); B(0, 1.9, 1.8, 1.8, 0.42, 0.08, 0x15181a, GLOSS); }
  else { for (const a of [-1.2, 1.2]) { B(a, 0, 0, 0.16, 1.1, 4, 0xb8b4aa, CONC); for (const b of [-1.8, 1.8]) B(a, 1.1, b, 0.12, 1.5, 0.12, 0x9aa0a4, GLOSS); } B(0, 2.6, 0, 2.9, 0.16, 4.4, 0xd8dadb, GLOSS); B(0, 0, 0, 2.2, 0.03, 3.9, 0x17191b, FLAT); B(0, 2.15, 2.05, 2.4, 0.42, 0.1, 0x2a5a9a, GLOW); } const [u, v] = P(0, 2.4); light(u, v, COOL, 0.7, 7);
}
/** 道のふちに止まっている車。車道の面の、長くてまっすぐなふちにそって置く */
export function parked(g, env) {
  if (!env.us) return;   // 日本の道のふちには、止めない（走る車の車線にかかる）
  const { us, marks, box, raster } = env, at = (x, z) => { const i = Math.floor((x - env.x0) / STEP), j = Math.floor((z - env.z0) / STEP); return i < 0 || j < 0 || i >= NW || j >= ND ? 9 : raster[j * NW + i]; };
  for (const [k, ...rings] of g) if (k === 'road') for (let q = 0; q < rings.length; q++) { const r = rings[q], n = r.length / 2; for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], dx = r[j * 2] - ax, dz = r[j * 2 + 1] - az, len = Math.hypot(dx, dz); if (len < 13 || (Math.abs(dx) < 0.1 && ax % W === 0) || (Math.abs(dz) < 0.1 && az % D === 0)) continue; const ux = dx / len, uz = dz / len, nx = -uz, nz = ux;   // 車道の中を向く
    for (let s = 6; s < len - 6; s += 6.6) { const x = ax + ux * s + nx * 1.25, z = az + uz * s + nz * 1.25; if (chance(x, z, 31) > 0.3 || env.taken?.(x, z)) continue; const far = (m) => at(ax + ux * s + nx * m, az + uz * s + nz * m); if (at(x, z) !== 1 || far(us ? 6.5 : 7.5) !== 1 || at(x + ux * 2.4, z + uz * 2.4) !== 1 || at(x - ux * 2.4, z - uz * 2.4) !== 1) continue; const side = us ? 1 : -1, yaw = Math.atan2(ux * side, uz * side); marks.push({ t: 'mesh', kind: 'car', x, y: 0, z, yaw, o: {} }); const c = Math.abs(Math.cos(yaw)), t = Math.abs(Math.sin(yaw)); box(x, 0.75, z, 1.8 * c + 4.2 * t, 1.5, 4.2 * c + 1.8 * t); }
  } }
}
