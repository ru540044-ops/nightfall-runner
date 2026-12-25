// 遊べる国の表: 道・線路・地図の色・初めの場所
import { createRoads } from '../life/roads.js';
import { createLoop } from '../life/rail.js';
import { CX, CZ } from './jp/grid.js';
import { JP_ROADS } from './jp/land.js';
import { A0, A1, B0, B1, BANK, BED, RING, ZONES, quarter, riverAt, streetV, zoneAt } from './jp/plan.js';
import { BIG_WHEEL } from './jp/bay.js';
import { STOPS2 } from './jp/express.js';
import { WINDMILLS } from './jp/industry.js';
import { wideAreas } from './jp/wide-map.js';
import { HWY, LINE2, RIVER_A, hwyY, typeAt } from './jp/wide.js';
import { DECK } from './jp/road.js';
import { MILLS } from './us/desert.js';
import { US_ROADS } from './us/land.js';
import { WHEEL } from './us/marks.js';
import { newyork, tokyo } from './real/lands.js';
import * as us from './us/plan.js';
import { lakeOut } from './us/wide.js';
import { usWideAreas } from './us/wide-map.js';

const ringOf = ({ a0, a1, b0, b1, c }) => ({ W: (a0 + 0.5) * CX, E: (a1 + 0.5) * CX, N: (b0 + 0.5) * CZ, S: (b1 + 0.5) * CZ, cw: (a0 + c) * CX, ce: (a1 + 1 - c) * CX, cn: (b0 + c) * CZ, cs: (b1 + 1 - c) * CZ }), ring = ringOf(RING), ring2 = ringOf(LINE2);
const jp = () => { const roads = createRoads(JP_ROADS); return {
  id: 'jp', base: 'jp', name: '日本・星渡市', country: '日本', air: { desk: [1008, -1183.4], out: [1008, 0.2, -1170, 0], name: 'あさひ空港', run: [1008, -1376, 780] },
  kinds: null, park: ['sedan', 'kei', 'van', 'wagon', 'suv', 'kei', 'sedan', 'keitruck', 'ev', 'sedan', 'coco', 'sports', 'kei', 'mare', 'drift', 'van', 'retro', 'suv', 'kei', 'limo', 'wagon', 'cabrio', 'sedan', 'grand', 'jeep'], paint: { taxi: 0x14202e, bus: 0x2f7a5c, truck: 0xf0f2f2, police: 0xf4f4f4 }, roads, BACK: JP_ROADS.BACK, start: [8.9, 0.14, 34, Math.PI], money: 'yen',
  bounds: { x0: A0 * CX, x1: (A1 + 1) * CX, z0: B0 * CZ, z1: (B1 + 1) * CZ }, colors: { ground: '#d9d6cb', sea: '#9cc4dc', road: ['', '#ffffff', '#ffffff', '#ffd98a'] },
  areas: [...wideAreas(), { color: '#c7c9d6', x0: -14 * CX, x1: 14 * CX, z0: -7 * CZ, z1: 14 * CZ, name: '' }, { color: '#8fc0de', x0: RIVER_A * CX, x1: (A1 + 1) * CX, z0: BANK[0], z1: BANK[1], name: 'さくら川' }, ...ZONES.map((q) => ({ color: q.map + '99', x0: q.u0, x1: q.u1, z0: q.v0, z1: q.v1, name: q.name }))],
  ring, tracks: [[createLoop(ring, 0), '#7fb93a'], [createLoop(ring2, 0), '#2f9ab8']], railY: DECK + 0.39, stations: [[0, -195, '星渡駅']], lines: [{ ring: ring2, stations: STOPS2.map(([x, z, , name]) => [x, z, name + '駅']), each: 4, top: 25 }],
  /** 都市高速の車の流れと、地図の線 */ flow: { x: HWY.x, y: HWY.top, off: [2.65, 6.15], z0: (HWY.b0 + 4) * CZ, z1: (HWY.b1 - 3) * CZ, left: 1 }, ways: [{ color: '#f0a23a', w: 9, pts: [[HWY.x, HWY.b0 * CZ], [HWY.x, (HWY.b1 + 1) * CZ]] }], spins: [{ kind: 'wheel', ...BIG_WHEEL }, ...WINDMILLS],
  /** 港の海（地面の高さでは分からない水） */ water: (x, z) => (z > 1200 && z < 1440 && x > 50 && x < 1436) || (z > 1440 && typeAt(Math.floor(x / CX), Math.floor(z / CZ)) === 'sea'),
  /** 固い箱が無い所の、地面の高さ */ floor(x, z) { const a = Math.floor(x / CX), b = Math.floor(z / CZ); if (z > 1440 && typeAt(a, b) === 'sea') return BED; if (riverAt(a, b)) return z > BANK[0] && z < BANK[1] && !streetV(Math.round(x / CX), b) ? BED : 0; return Math.abs(x - HWY.x) < 14 ? (hwyY(x, z) ?? 0) : 0; },
  zoneAt: (x, z) => quarter(Math.floor(x / CX), Math.floor(z / CZ)),
  busy: (x, z) => ({ downtown: 1, denki: 1, yoko: 1, inner: 0.62, outer: 0.4, bay: 0.8, newtown: 0.42, industry: 0.3, onsen: 0.5, country: 0.14, shore: 0.4, forest: 0.1 })[quarter(Math.floor(x / CX), Math.floor(z / CZ))],
  /** 木や草の多さ 0..1（鳥や虫の声に使う） */ green: (x, z) => ({ shrine: 1, bamboo: 1, village: 0.9, castle: 0.75, tower: 0.7, temple: 0.6, danchi: 0.5, port: 0.25, station: 0.05, airport: 0.35 })[zoneAt(x, z)?.id] ?? { downtown: 0.08, denki: 0.05, yoko: 0.1, inner: 0.3, bay: 0.3, newtown: 0.6, industry: 0.1, onsen: 0.7, country: 0.95, shore: 0.4, forest: 1 }[quarter(Math.floor(x / CX), Math.floor(z / CZ))] ?? 0.55,
}; };
/** アメリカ */
function usAreas() {
  const { BW, BD, SHORE, FWY, ZONES: Z, I0, I1, J0, J1 } = us, box = (color, i0, i1, j0, j1, name) => ({ color, x0: i0 * BW, x1: (i1 + 1) * BW, z0: j0 * BD, z1: (j1 + 1) * BD, name });
  return [box('#9cc4dc', I0, SHORE - 1, J0, J1, '太平洋'), ...usWideAreas(), box('#ecd9a8', SHORE, SHORE, J0, J1, 'ゴールデン・ビーチ'), box('#cfd6e2', SHORE + 1, -10, -17, 42, 'オーシャン・ドライブ'), box('#d3c1b4', -7, -5, -3, 3, '旧市街'), box('#c3c8d8', -4, 2, -3, 2, 'ダウンタウン'), box('#d3c1b4', 3, 4, -3, 3, 'イースト・エンド'), box('#e8c9b0', -9, 4, 4, 5, 'サンセット大通り'), { color: '#b9bcc4', x0: FWY.x - 16, x1: FWY.x + 16, z0: FWY.z0, z1: FWY.z1, name: 'フリーウェイ 9 号' }, ...Z.map((q) => ({ color: q.map, x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1, name: q.name }))];
}
const usa = () => { const roads = createRoads(US_ROADS), { BW, BD, I0, I1, J0, J1, FWY } = us, air = us.ZONES.find((q) => q.id === 'airport'), ax = (air.x0 + air.x1) / 2, spins = [{ kind: 'wheel', ...WHEEL }]; for (let i = 10; i < 47; i++) for (let j = -12; j < 12; j++) if (us.kindOf(i, j) === 'wind') { const [x0, x1, z0, z1] = us.lotOf(i, j).r; for (const [a, b] of MILLS) spins.push({ kind: 'blades', x: x0 + (x1 - x0) * a + 2.4, y: 48.6, z: z0 + (z1 - z0) * b }); } return {
  id: 'us', base: 'us', name: 'アメリカ・サンタルナ', country: 'アメリカ', roads, BACK: us.BACK, start: [11, 0.14, 40, Math.PI], money: 'usd', curb: 1, air: { desk: [ax, air.z0 + 16 + 58 - 8.4], out: [ax, 0.2, air.z0 + 16 + 58 - 24, Math.PI], name: 'サンタルナ国際空港', run: [ax, air.z1 - 150, 678] },
  bounds: { x0: I0 * BW, x1: (I1 + 1) * BW, z0: J0 * BD, z1: (J1 + 1) * BD }, colors: { ground: '#d6d9c2', sea: '#9cc4dc', road: ['', '#ffffff', '#ffffff', '#ffd98a'] }, areas: usAreas(), ring: null, stations: [],
  kinds: [['sedan', 20, 4.6], ['suv', 20, 4.6], ['pickup', 16, 5.6], ['taxi', 11, 4.4], ['muscle', 8, 4.9], ['jeep', 7, 4.1], ['ev', 7, 4.8], ['coco', 3, 3.7], ['mare', 4, 5.1], ['block', 3, 5.6], ['van', 6, 4.7], ['truck', 6, 6.2], ['grand', 5, 5.2], ['cabrio', 4, 4.2], ['sports', 4, 4.4], ['chopper', 4, 2.4, 1], ['usbus', 4, 10.6], ['school', 3, 9.8], ['camper', 3, 6.6], ['limo', 2, 5.8], ['ambulance', 1.4, 5.6], ['super', 1, 4.5], ['fire', 0.9, 7.7]], park: ['sedan', 'suv', 'pickup', 'jeep', 'sedan', 'muscle', 'van', 'suv', 'sports', 'pickup', 'ev', 'sedan', 'block', 'grand', 'mare', 'cabrio', 'suv', 'pickup', 'retro', 'super', 'sedan', 'limo', 'wagon'], paint: { taxi: 0xe8b81c, usbus: 0xe6e8ea, truck: 0xf0f2f2, cruiser: 0x14171b },
  flow: { x: FWY.x, y: FWY.top, off: [2.8, 6.4, 10], z0: FWY.z0, z1: FWY.z1 }, ways: [{ color: '#f0a23a', w: 9, pts: [[FWY.x, FWY.z0], [FWY.x, FWY.z1]] }], spins, ocean: { x1: -1070, y: us.BEACH.sea },
  floor: us.floorY, rescue: (x, z) => (x > 1700 ? lakeOut(x, z) : null) || [us.BEACH.x1 + 10, 0.3, Math.max(J0 * BD + 60, Math.min(J1 * BD, z))],
  zoneAt: (x, z) => us.quarter(Math.floor(x / BW), Math.floor(z / BD)),
  busy: (x, z) => ({ downtown: 1, brick: 0.85, strip: 0.75, coast: 0.75, beach: 0.75, freeway: 0.6, desert: 0.12, zone: 0.55, harbor: 0.9, casino: 1, vegas: 0.5, town: 0.5, estate: 0.3, industry: 0.35, farm: 0.08, pines: 0.06, mesa: 0.03, ghost: 0.35, view: 0.3 })[us.quarter(Math.floor(x / BW), Math.floor(z / BD))] ?? 0.42,
  green: (x, z) => ({ hills: 1, park: 0.95, school: 0.5, stadium: 0.3, airport: 0.35, port: 0.1, lake: 0.95 })[us.zoneOf(Math.floor(x / BW), Math.floor(z / BD))?.id] ?? { downtown: 0.08, brick: 0.25, strip: 0.2, suburb: 0.65, desert: 0.4, coast: 0.3, beach: 0.12, freeway: 0.05, harbor: 0.15, casino: 0.1, vegas: 0.25, town: 0.45, estate: 0.8, industry: 0.1, farm: 0.9, pines: 1, mesa: 0.35, ghost: 0.35, view: 0.4 }[us.quarter(Math.floor(x / BW), Math.floor(z / BD))] ?? 0.4,
}; };
export const LANDS = { jp, us: usa, tokyo, newyork };
/** 歩道の段 */
export function walkHeight(land) { if (land.walk) return land.walk; const { roads: R, BACK } = land, { CX: X, CZ: Z, HALF } = R, cw = land.curb ? 0 : 1; return (x, z) => { const a = Math.round(x / X), b = Math.round(z / Z), w = R.node(a, Math.floor(z / Z)).arm[1], h = R.node(Math.floor(x / X), b).arm[0], dx = Math.abs(x - a * X), dz = Math.abs(z - b * Z); if ((w && dx < HALF[w]) || (h && dz < HALF[h])) return 0; return (w > cw && dx < BACK[w]) || (h > cw && dz < BACK[h]) ? 0.14 : 0.03; }; }
