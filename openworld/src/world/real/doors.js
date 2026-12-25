// 本物の街の、入口・家・充電器・空港行きの乗り場（純ロジック）。場所は sites.js の表
import { REAL_SITES } from './sites.js';

/** 壁から入口の点までの遠さ [m] */
const STEP = 1.2;
const at = ([id, x, z, yaw, w, h, name]) => ({ id, name: name || '', x: x + Math.sin(yaw) * STEP, z: z + Math.cos(yaw) * STEP, yaw, w, h });
/** kind = shop・fun・civic・home。戻り値 [{ id, name 表に出す名前か町の名前, x, z 入口の前の点, yaw 建物を背にした向き }] */
export const realDoors = (land, kind) => (REAL_SITES[land]?.[kind] || []).map(at);
/** 道ばたの充電器。車を置く所 bays は、charge.js の表と同じ形 */
export const realStations = (land) => (REAL_SITES[land]?.charge || []).map(([name, ...L], i) => ({ id: land + i, name, x: L[0][0], z: L[0][1], bays: L.map(([x, z, yaw, deep]) => ({ x, z, yaw, back: 0, deep, auto: true })) }));
/** 空港: 街の駅から電車で行く。run = 離着陸の時に飛ぶ所 [x, z, 長さ]（海の上）、lift = その高さ、side = カメラの側（-1 = 南から、街を背にして見る） */
const PORT = { tokyo: { name: '羽田空港', run: [700, 5050, 1500], lift: 190, side: -1, ride: '電車で、羽田空港へ', back: '羽田空港から、電車で東京駅に着きました。' }, newyork: { name: 'ケネディ国際空港', run: [-3700, 10050, 1500], lift: 190, side: -1, ride: '電車で、ケネディ国際空港へ', back: 'ケネディ国際空港から、電車でグランドセントラル駅に着きました。' } };
export function realAir(land) { const [stop, x, z, yaw] = REAL_SITES[land].air[0]; return { ...PORT[land], stop, near: 3.2, desk: [x, z], out: [x, 0.2, z, yaw] }; }
