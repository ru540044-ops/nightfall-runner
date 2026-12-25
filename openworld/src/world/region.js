// 広い土地の、だいたいの使われ方（純ロジック）。遠くの景色と、街を広げる時の設計の両方で使う
// 戻り値 o = { city 町の濃さ 0..1, tall 高いビルの多さ 0..1, field 田畑, wood 森, rock 岩・荒れ地, sand 砂浜, sea 海 0..1 }
import { RELIEF, noise, step } from './relief.js';
import { kindOf as jpKind, zoneOf as jpZone, inJp } from './jp/plan.js';
import { inCore, typeAt } from './jp/wide.js';
import { CX, CZ } from './jp/grid.js';
import * as us from './us/plan.js';
import { inCore as usCore } from './us/wide.js';

const box = (u, v, x0, x1, z0, z1, soft) => 1 - step(0, soft, Math.hypot(Math.max(x0 - u, 0, u - x1), Math.max(z0 - v, 0, v - z1))), hump = (u, v, cx, cz, r) => 1 - step(0.3, 1, Math.hypot(u - cx, v - cz) / r);
const JZ = { airport: [0.05, 0, 0.2, 0, 0.6], shrine: [0, 0, 0, 1, 0], bamboo: [0, 0, 0, 1, 0], village: [0.1, 0, 0.8, 0.3, 0], castle: [0, 0, 0.1, 0.8, 0], temple: [0.2, 0, 0.1, 0.6, 0], port: [0.35, 0.1, 0, 0, 0.6], tower: [0.2, 0, 0, 0.6, 0], danchi: [0.7, 0.35, 0, 0.3, 0], station: [0.8, 0.6, 0, 0, 0] };
const JW = { house: [0.7, 0, 0.06, 0.12, 0], new: [0.62, 0.04, 0.04, 0.2, 0], bay: [0.8, 0.9, 0, 0.05, 0], onsen: [0.5, 0, 0.05, 0.4, 0], field: [0.05, 0, 0.9, 0.08, 0], farm: [0.1, 0, 0.85, 0.08, 0], tea: [0.04, 0, 0.8, 0.2, 0], solar: [0.1, 0, 0.6, 0, 0.3], golf: [0.03, 0, 0.6, 0.5, 0], mall: [0.7, 0.05, 0, 0.05, 0], school: [0.4, 0, 0, 0.1, 0.3], danchi: [0.6, 0.35, 0, 0.3, 0], bigpark: [0.05, 0, 0.4, 0.6, 0], station: [0.8, 0.3, 0, 0, 0], factory: [0.6, 0.05, 0, 0, 0.4], tanks: [0.4, 0, 0, 0, 0.6], depot: [0.6, 0, 0, 0, 0.4], power: [0.5, 0.2, 0, 0, 0.4], beach: [0.1, 0, 0.2, 0.3, 0.1], bayside: [0.2, 0, 0.4, 0.5, 0], quay: [0.4, 0, 0, 0, 0.6], expo: [0.8, 0.1, 0, 0, 0.1], fair: [0.4, 0.1, 0, 0.2, 0.1], aqua: [0.6, 0, 0, 0.1, 0.1], villa: [0.4, 0, 0.2, 0.3, 0], wood: [0, 0, 0, 1, 0] };
function jp(u, v, o) {
  const a = Math.floor(u / CX), b = Math.floor(v / CZ), wild = RELIEF.jp.wild(u, v), sea = RELIEF.jp.sea(u, v), r = Math.hypot(u * 0.92, v + 150), n = noise(u / 620 + 3.1, v / 620 + 8.7, 41);
  let city = Math.max(1 - step(1900, 3900, r), box(u, v, -1100, 1400, -3300, -1500, 500) * 0.8, box(u, v, 1900, 4400, 300, 1700, 400)), tall = Math.max(hump(u, v, 2650, 820, 620), hump(u, v, 0, 80, 520), hump(u, v, 1500, -100, 500) * 0.3);
  city = Math.max(0, Math.min(1, city + (n - 0.5) * 0.5)) * (1 - step(0.02, 0.2, wild)); let wood = Math.max(step(0.04, 0.22, wild), step(0.7, 0.78, noise(u / 340, v / 340, 52)) * (1 - city)), field = (1 - city) * (1 - wood), rock = step(0.86, 1, wild) * 0.3;
  if (inJp(a, b) && !inCore(a, b)) { const q = JW[typeAt(a, b)]; if (q) [city, tall, field, wood, rock] = q; else if (sea <= 0) [city, tall, field, wood, rock] = JW.beach; }
  const z = inJp(a, b) && jpZone(a, b); if (z) [city, tall, field, wood, rock] = JZ[z.id]; o.city = city; o.tall = tall; o.field = field; o.wood = wood; o.rock = rock; o.sand = 0; o.sea = sea; return o;
}
const UW = { suburb: [0.62, 0, 0.1, 0.15, 0], coast: [0.6, 0, 0, 0.1, 0.1], estate: [0.3, 0, 0.35, 0.3, 0.1], harbor: [0.85, 0.7, 0, 0, 0.1], industry: [0.6, 0, 0, 0, 0.4], pines: [0, 0, 0.1, 0.85, 0.05], farm: [0.03, 0, 0.95, 0.03, 0], town: [0.6, 0, 0.2, 0.1, 0], desert: [0.01, 0, 0.05, 0, 0.95], mesa: [0, 0, 0, 0, 1], ghost: [0.3, 0, 0, 0, 0.7], view: [0.1, 0, 0, 0, 0.9], vegas: [0.6, 0, 0, 0.05, 0.35], casino: [0.9, 0.8, 0, 0, 0.1], freeway: [0.5, 0, 0.1, 0, 0.3] };
const UZ = { lake: [0, 0, 0.2, 0.7, 0.1], park: [0, 0, 0, 0.8, 0], hills: [0, 0, 0.2, 0.35, 0.6], airport: [0.05, 0, 0.2, 0, 0.7], port: [0.35, 0, 0, 0, 0.7], stadium: [0.4, 0, 0.3, 0, 0.3], school: [0.3, 0, 0.6, 0, 0] };
function usa(u, v, o) {
  const i = Math.floor(u / us.BW), j = Math.floor(v / us.BD), wild = RELIEF.us.wild(u, v), sea = RELIEF.us.sea(u, v), n = noise(u / 700 + 5.2, v / 700 + 1.3, 43), dry = step(900, 1500, u + (n - 0.5) * 500);
  let city = Math.max(1 - step(2300, 4300, Math.hypot(Math.max(0, u) * 1.5, v * 0.9)), box(u, v, 2500, 3300, -500, 500, 300) * 0.9), tall = Math.max(hump(u, v, -40, -20, 560), hump(u, v, 2900, 0, 520) * 0.8, hump(u, v, -700, 2500, 420) * 0.5); city *= u > 900 && u < 2300 ? 1 - 0.85 * dry : 1;
  city = Math.max(0, Math.min(1, city + (n - 0.5) * 0.4)) * (1 - step(0.05, 0.3, wild)); let rock = Math.max(dry, step(0.1, 0.5, wild)) * (1 - city), field = (1 - city) * (1 - rock), wood = step(0.62, 0.72, noise(u / 300, v / 300, 57)) * (1 - city) * (1 - dry) * 0.7; field *= 1 - wood;
  const pine = us.inUs(i, j) && us.quarter(i, j) !== 'edge' ? 0 : (1 - step(5100, 7200, Math.abs(v) + (n - 0.5) * 900)) * (1 - step(3000, 3700, u)); if (pine > 0) { city *= 1 - pine; field *= 1 - pine; rock *= 1 - pine; wood += (0.9 - wood) * pine; }   // 地図のすぐ外も、松の森が続く
  const w = us.inUs(i, j) && !usCore(i, j) && UW[us.quarter(i, j)]; if (w) [city, tall, field, wood, rock] = w; const z = us.inUs(i, j) && us.zoneOf(i, j); if (z) [city, tall, field, wood, rock] = UZ[z.id]; o.city = city; o.tall = tall; o.field = field; o.wood = wood; o.rock = rock; o.sand = sea > 0 ? 1 : 0; o.sea = sea; return o;
}
export const REGION = { jp, us: usa };
/** もう設計のある所の、高い建物の高さ（0 = 低い）。k = 0..1 の乱数 */
export function planTall(id, u, v, k) {
  if (id === 'jp') { const a = Math.floor(u / CX), b = Math.floor(v / CZ); if (!inJp(a, b)) return -1; const q = jpKind(a, b); if (q === 'lot') return { bay: 62 + 80 * k, danchi: 20 + 16 * k, mall: 14, expo: 16, aqua: 17, fair: 22, museum: 14, stadium: 20, onsen: 12 }[typeAt(a, b)] || 0; return q === 'tower' || q === 'screen' ? 34 + 22 * k + 34 * Math.max(0, 1 - Math.hypot(a, b) / 16) : q === 'mansion' ? 16 + 14 * k : q === 'zakkyo' ? 13 + 8 * k : 0; }
  const i = Math.floor(u / us.BW), j = Math.floor(v / us.BD); if (!us.inUs(i, j)) return -1; const q = us.kindOf(i, j); return q === 'towers' ? 70 + 80 * k : q === 'highrise' ? 40 + 35 * k : q === 'casino' ? (i === 28 || i === 31 ? 50 : 60 + 24 * k) : q === 'hotel' ? 22 : q === 'walkup' || q === 'brownstone' ? 13 + 5 * k : 0;
}
