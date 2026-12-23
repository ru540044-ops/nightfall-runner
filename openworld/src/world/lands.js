// 遊べる国の表: 道・線路・地図の色・初めの場所
import { createRoads } from '../life/roads.js';
import { createLoop } from '../life/rail.js';
import { CX, CZ } from './jp/grid.js';
import { JP_ROADS } from './jp/land.js';
import { A0, A1, B0, B1, BANK, BED, RING, ZONES, isRiver, quarter, streetV } from './jp/plan.js';
import { DECK } from './jp/road.js';

const { a0, a1, b0, b1, c } = RING, ring = { W: (a0 + 0.5) * CX, E: (a1 + 0.5) * CX, N: (b0 + 0.5) * CZ, S: (b1 + 0.5) * CZ, cw: (a0 + c) * CX, ce: (a1 + 1 - c) * CX, cn: (b0 + c) * CZ, cs: (b1 + 1 - c) * CZ };
const jp = () => { const roads = createRoads(JP_ROADS); return {
  id: 'jp', name: '日本・星渡市', roads, BACK: JP_ROADS.BACK, start: [8.9, 0.14, 34, Math.PI], money: 'yen',
  bounds: { x0: A0 * CX, x1: (A1 + 1) * CX, z0: B0 * CZ, z1: (B1 + 1) * CZ }, colors: { ground: '#d9d6cb', sea: '#9cc4dc', road: ['', '#ffffff', '#ffffff', '#ffd98a'] },
  areas: [{ color: '#c7c9d6', x0: -14 * CX, x1: 14 * CX, z0: -7 * CZ, z1: 14 * CZ, name: '' }, { color: '#8fc0de', x0: A0 * CX, x1: (A1 + 1) * CX, z0: BANK[0], z1: BANK[1], name: 'さくら川' }, ...ZONES.map((q) => ({ color: q.map + '99', x0: q.u0, x1: q.u1, z0: q.v0, z1: q.v1, name: q.name }))],
  ring, rail: createLoop(ring, 0), railY: DECK + 0.39, stations: [[0, -195, '星渡駅']],
  /** 固い箱が無い所の、地面の高さ */ floor: (x, z) => (isRiver(Math.floor(z / CZ)) && z > BANK[0] && z < BANK[1] && !streetV(Math.round(x / CX), Math.floor(z / CZ)) ? BED : 0),
  busy: (x, z) => ({ downtown: 1, denki: 1, yoko: 1, inner: 0.62, outer: 0.4 })[quarter(Math.floor(x / CX), Math.floor(z / CZ))],
}; };
export const LANDS = { jp };
/** 歩道の段 */
export function walkHeight(land) { const { roads: R, BACK } = land, { CX: X, CZ: Z, HALF } = R; return (x, z) => { const a = Math.round(x / X), b = Math.round(z / Z), w = R.node(a, Math.floor(z / Z)).arm[1], h = R.node(Math.floor(x / X), b).arm[0], dx = Math.abs(x - a * X), dz = Math.abs(z - b * Z); if ((w && dx < HALF[w]) || (h && dz < HALF[h])) return 0; return (w > 1 && dx < BACK[w]) || (h > 1 && dz < BACK[h]) ? 0.14 : 0.03; }; }
