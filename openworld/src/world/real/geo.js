// 緯度経度と、街の座標 [m] のつなぎ（純ロジック）。式は tools/city/common.py の Plane と同じ
const AT = { tokyo: [139.75, 35.678], newyork: [-73.9785, 40.7825] };
/** 街の範囲（tools/city の build が書く index.json の bounds と同じ） */
export const BOUNDS = { tokyo: { x0: -5760, z0: -5720, x1: 5760, z1: 5720 }, newyork: { x0: -5760, z0: -10920, x1: 5760, z1: 10920 } };
const K = {}; for (const [id, [, lat]] of Object.entries(AT)) { const a = (lat * Math.PI) / 180; K[id] = [111412.84 * Math.cos(a) - 93.5 * Math.cos(3 * a) + 0.118 * Math.cos(5 * a), 111132.92 - 559.82 * Math.cos(2 * a) + 1.175 * Math.cos(4 * a)]; }
/** (経度, 緯度) → [x 東, z 南] */
export const local = (id, lon, lat) => [(lon - AT[id][0]) * K[id][0], (AT[id][1] - lat) * K[id][1]];
