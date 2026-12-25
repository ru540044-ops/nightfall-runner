// 本物の街（東京・ニューヨーク）を、遊べる国の表の形にする。道・建物の形は、近づいた時にデータから作る（build.js）
import { createRoads } from '../../life/roads.js';
import { BOUNDS, local } from './geo.js';
import { FLOOR, NW, STEP } from './ground.js';
import { NAMES } from './names.js';
import { createStore } from './store.js';

export const REAL = new Set(['tokyo', 'newyork']); const got = new Map(), W = 48, D = 52, WATER = 5;
/** 街へ行く前に 1 回: 一覧・土地の高さ・地図の絵を取っておく */
export function openCity(base, id) { if (!got.has(id)) { const s = createStore(base, id); const p = Promise.all([s.open(), s.raw('map.webp').then((b) => createImageBitmap(new Blob([b], { type: 'image/webp' })))]).then(([info, pic]) => ({ info, pic, store: s })); got.set(id, p); p.then((v) => got.set(id, Object.assign(p, { v })), () => got.delete(id)); } return got.get(id); }
/** はじめの画面のカメラ [経度, 緯度, 高さ, 上下, 向き（北 = 0、東がマイナス）] */
const VIEW = { tokyo: [139.70125, 35.65885, 40, -0.42, 0.72], newyork: [-73.9857, 40.7567, 26, -0.05, -0.33] };
const START = { tokyo: [139.70065, 35.65905, 2.4], newyork: [-73.98545, 40.75785, 3.6] };
/** 地名の表 → 座標つき */
export const placesOf = (id) => NAMES[id].map(([name, lon, lat, r, sight]) => { const [x, z] = local(id, lon, lat); return { name, x, z, r, sight: !!sight }; });

function realLand(id, o) {
  const rasters = new Map(), places = placesOf(id), HALF = [0, 3, 5, 9], b = BOUNDS[id], [sx, sz] = local(id, START[id][0], START[id][1]), [vx, vz] = local(id, VIEW[id][0], VIEW[id][1]), roads = createRoads({ armsAt: () => ({ e: 0, s: 0, w: 0, n: 0 }), signalAt: () => false, CX: 24, CZ: 26, HALF, left: o.base === 'jp', us: o.base === 'us' });
  const kind = (x, z) => { const n = Math.floor(x / W), t = Math.floor(z / D), r = rasters.get(n + ',' + t); return r ? r[Math.floor((z - t * D) / STEP) * NW + Math.floor((x - n * W) / STEP)] : -1; }, floor = (x, z) => { const k = kind(x, z); return k < 0 ? 0 : FLOOR[k]; };
  return {
    id, real: true, credit: '© OpenStreetMap contributors・Overture Maps（ODbL）' + (o.base === 'jp' ? '・国土交通省 PLATEAU' : ''), roads, BACK: [0, 4, 7, 12], air: null, start: [sx, 0.2, sz, START[id][2]], bounds: { x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 }, view: [vx - sx, VIEW[id][2], vz - sz, VIEW[id][3], VIEW[id][4]], areas: places.map((p) => ({ name: p.name, x0: p.x - p.r * 0.7, x1: p.x + p.r * 0.7, z0: p.z - p.r * 0.7, z1: p.z + p.r * 0.7, color: '' })), ring: null, stations: [], places, get pic() { return got.get(id)?.v; }, kind, floor, walk: floor, ...o,
    addChunk(c) { if (c.raster) rasters.set(c.key, c.raster); }, dropChunk(c) { rasters.delete(c.key); },
    /** いちばん近い所の名前 */
    spotAt(x, z) { let best = '', m = 1.9; for (const p of places) { const d = Math.hypot(p.x - x, p.z - z) / p.r; if (d < m) { m = d; best = p.name; } } return best; },
    /** 水に落ちた時: いちばん近い岸 */
    rescue(x, z) { for (let r = 3; r < 150; r += 3) for (let a = 0; a < 24; a++) { const u = x + Math.cos(a * 0.2618) * r, v = z + Math.sin(a * 0.2618) * r, k = kind(u, v); if (k >= 0 && k !== WATER) return [u, 0.4, v, '水に落ちました。岸へもどります。']; } return [sx, 0.3, sz, '水に落ちました。安全な所へもどります。']; },
    water: (x, z) => kind(x, z) === WATER, zoneAt: () => null, busy: () => 1, green: (x, z) => (kind(x, z) === 3 ? 0.8 : 0.15),
  };
}
const JP_PARK = ['sedan', 'kei', 'van', 'wagon', 'suv', 'kei', 'ev', 'sedan', 'coco', 'sports', 'mare', 'retro', 'suv', 'limo', 'cabrio', 'sedan', 'grand', 'kei', 'super'], US_PARK = ['sedan', 'suv', 'suv', 'pickup', 'sedan', 'ev', 'van', 'sports', 'sedan', 'mare', 'cabrio', 'suv', 'block', 'grand', 'limo', 'sedan', 'muscle', 'retro', 'super'];
export const tokyo = () => realLand('tokyo', { base: 'jp', name: '東京', country: '日本', money: 'yen', kinds: null, park: JP_PARK, paint: { taxi: 0x14202e, bus: 0x2f7a5c, truck: 0xf0f2f2, police: 0xf4f4f4 }, colors: { ground: '#dedace', sea: '#9cc4dc', road: ['', '#ffffff', '#ffffff', '#ffd98a'] } });
export const newyork = () => realLand('newyork', { base: 'us', name: 'ニューヨーク', country: 'アメリカ', money: 'usd', curb: 1, park: US_PARK, paint: { taxi: 0xe8b81c, usbus: 0xe6e8ea, truck: 0xf0f2f2, cruiser: 0x14171b }, colors: { ground: '#dedace', sea: '#9cc4dc', road: ['', '#ffffff', '#ffffff', '#ffd98a'] } });
