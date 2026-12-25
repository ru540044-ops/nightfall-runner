// 本物の街（東京・ニューヨーク）を、遊べる国の表の形にする。道・建物の形は、近づいた時にデータから作る（build.js）
import { createRoads } from '../../life/roads.js';
import { BEND } from '../bend.js';
import { createFoot } from './foot.js';
import { createStreets } from './flow.js';
import { readNet } from './net.js';
import { createWay } from './way.js';
import { BOUNDS, local } from './geo.js';
import { realAir } from './doors.js';
import { FLOOR, NW, STEP } from './ground.js';
import { NAMES } from './names.js';
import { servedStations } from './rail-stops.js';
import { createStore } from './store.js';

export const REAL = new Set(['tokyo', 'newyork']); const got = new Map(), W = 48, D = 52, WATER = 5;
/** 街へ行く前に 1 回: 一覧・土地の高さ・地図の絵を取っておく */
export function openCity(base, id) { if (!got.has(id)) { const s = createStore(base, id); const p = Promise.all([s.open(), s.raw('map.webp').then((b) => createImageBitmap(new Blob([b], { type: 'image/webp' }))), s.unzip('graph.bin'), s.unzip('rail.bin')]).then(([info, pic, net, rail]) => ({ info, pic, store: s, net: readNet(net), rail: JSON.parse(new TextDecoder().decode(rail)) })); got.set(id, p); p.then((v) => got.set(id, Object.assign(p, { v })), () => got.delete(id)); } return got.get(id); }
/** はじめの画面のカメラ [経度, 緯度, 高さ, 上下, 向き（北 = 0、東がマイナス）] */
const VIEW = { tokyo: [139.70125, 35.65885, 40, -0.42, 0.72], newyork: [-73.9857, 40.7567, 26, -0.05, -0.33] };
const START = { tokyo: [139.70065, 35.65905, 2.4], newyork: [-73.98545, 40.75785, 3.6] };
/** 地名の表 → 座標つき */
export const placesOf = (id) => NAMES[id].map(([name, lon, lat, r, sight]) => { const [x, z] = local(id, lon, lat); return { name, x, z, r, sight: !!sight }; });

/** 街の動きの表: 車の道・歩道・道案内。データがまだ無い所（Worker やテスト）では null */
function livingOf(id, us, kind) { const v = got.get(id)?.v; if (!v?.net) return null; const high = BEND.high, S = createStreets(v.net, { us, high }); S.foot = createFoot(S, { kind }); S.way = createWay(S, { high }); return S; }
/** 電車の駅だけ [[x, z, 名前, 路線の番号の並び]] */
const railStops = (id) => { const d = got.get(id)?.v?.rail; return d ? servedStations(d).map(([n, x, z, on]) => [x, z, n, [...new Set(on.map(([t]) => d.tracks[t][0]))]]) : []; };
function realLand(id, o) {
  const rasters = new Map(), places = placesOf(id), HALF = [0, 3, 5, 9], b = BOUNDS[id], [sx, sz] = local(id, START[id][0], START[id][1]), [vx, vz] = local(id, VIEW[id][0], VIEW[id][1]), roads = createRoads({ armsAt: () => ({ e: 0, s: 0, w: 0, n: 0 }), signalAt: () => false, CX: 24, CZ: 26, HALF, left: o.base === 'jp', us: o.base === 'us' });
  const kind = (x, z) => { const n = Math.floor(x / W), t = Math.floor(z / D), r = rasters.get(n + ',' + t); return r ? r[Math.floor((z - t * D) / STEP) * NW + Math.floor((x - n * W) / STEP)] : -1; }, floor = (x, z) => { const k = kind(x, z); return k < 0 ? 0 : FLOOR[k]; };
  let streets, stops; const lively = places.filter((p) => p.r >= 200); return {
    get streets() { return streets === undefined ? (streets = livingOf(id, o.base === 'us', kind)) : streets; }, get railway() { return got.get(id)?.v?.rail || null; }, get stations() { return stops?.length ? stops : (stops = railStops(id)); },
    id, real: true, credit: '© OpenStreetMap contributors・Overture Maps（ODbL）' + (o.base === 'jp' ? '・国土交通省 PLATEAU' : ''), roads, BACK: [0, 4, 7, 12], air: realAir(id), start: [sx, 0.2, sz, START[id][2]], bounds: { x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 }, view: [vx - sx, VIEW[id][2], vz - sz, VIEW[id][3], VIEW[id][4]], areas: places.map((p) => ({ name: p.name, x0: p.x - p.r * 0.7, x1: p.x + p.r * 0.7, z0: p.z - p.r * 0.7, z1: p.z + p.r * 0.7, color: '' })), ring: null, places, get pic() { return got.get(id)?.v; }, kind, floor, walk: floor, ...o,
    addChunk(c) { if (c.raster) rasters.set(c.key, c.raster); }, dropChunk(c) { rasters.delete(c.key); },
    /** いちばん近い所の名前 */
    spotAt(x, z) { let best = '', m = 1.9; for (const p of places) { const d = Math.hypot(p.x - x, p.z - z) / p.r; if (d < m) { m = d; best = p.name; } } return best; },
    /** 水に落ちた時: いちばん近い岸 */
    rescue(x, z) { for (let r = 3; r < 150; r += 3) for (let a = 0; a < 24; a++) { const u = x + Math.cos(a * 0.2618) * r, v = z + Math.sin(a * 0.2618) * r, k = kind(u, v); if (k >= 0 && k !== WATER) return [u, 0.4, v, '水に落ちました。岸へもどります。']; } return [sx, 0.3, sz, '水に落ちました。安全な所へもどります。']; },
    water: (x, z) => kind(x, z) === WATER, zoneAt: () => null, /** にぎわい: 名のある所のまわりは多く、ふつうの町は少なめ */ busy: (x, z) => { let m = 0; for (const p of lively) m = Math.max(m, 1 - Math.max(0, Math.hypot(p.x - x, p.z - z) - p.r * 0.6) / (p.r * 1.2)); return 0.72 + 0.5 * Math.max(0, m); }, green: (x, z) => (kind(x, z) === 3 ? 0.8 : 0.15),
  };
}
const JP_PARK = ['sedan', 'kei', 'van', 'wagon', 'suv', 'kei', 'ev', 'sedan', 'coco', 'sports', 'mare', 'retro', 'suv', 'limo', 'cabrio', 'sedan', 'grand', 'kei', 'super'], US_PARK = ['sedan', 'suv', 'suv', 'pickup', 'sedan', 'ev', 'van', 'sports', 'sedan', 'mare', 'cabrio', 'suv', 'block', 'grand', 'limo', 'sedan', 'muscle', 'retro', 'super'];
export const tokyo = () => realLand('tokyo', { base: 'jp', name: '東京', country: '日本', money: 'yen', kinds: null, park: JP_PARK, paint: { taxi: 0x14202e, bus: 0x2f7a5c, truck: 0xf0f2f2, police: 0xf4f4f4 }, colors: { ground: '#dedace', sea: '#9cc4dc', road: ['', '#ffffff', '#ffffff', '#ffd98a'] } });
/** ニューヨークの車: 黄色いタクシーが多い [車種, 多さ, 長さ, 幅] */
const NY_CARS = [['taxi', 30, 4.4], ['sedan', 22, 4.6], ['suv', 26, 4.6], ['van', 9, 4.7], ['pickup', 6, 5.6], ['ev', 7, 4.8], ['truck', 8, 6.2], ['usbus', 6, 10.6], ['limo', 3, 5.8], ['grand', 4, 5.2], ['muscle', 3, 4.9], ['mare', 2, 5.1], ['sports', 2, 4.4], ['jeep', 3, 4.1], ['ambulance', 1.6, 5.6], ['fire', 1, 7.7], ['bike', 2, 2.1, 0.9]];
export const newyork = () => realLand('newyork', { base: 'us', name: 'ニューヨーク', country: 'アメリカ', money: 'usd', curb: 1, kinds: NY_CARS, park: US_PARK, paint: { taxi: 0xe8b81c, usbus: 0xe6e8ea, truck: 0xf0f2f2, cruiser: 0x14171b }, colors: { ground: '#dedace', sea: '#9cc4dc', road: ['', '#ffffff', '#ffffff', '#ffd98a'] } });
