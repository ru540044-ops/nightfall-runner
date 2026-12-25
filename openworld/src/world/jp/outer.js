// 外側の街を、マスと街区ごとに組み立てる（純ロジック）
import { bayLot, bayside, expo } from './bay.js';
import { farms, golf, paddies, solar, tea } from './country.js';
import { hwyRow } from './express.js';
import { depot, factory, power, quay, tanks } from './industry.js';
import { bigpark, danchi, mall, school } from './newtown.js';
import { aquaLot, fairLot } from '../fun/outside.js';
import { stadiumLot } from '../fun/stadium.js';
import { museumJp } from '../raid/outside.js';
import { villaLot } from './villa.js';
import { onsenLot } from './onsen.js';
import { BACK, streetH } from './plan.js';
import { seeded } from './city-parts.js';
import { beachJp } from './wild.js';
import { localLot, onLocal } from './local.js';
import { HWY, blockRnd, blockType, lotsOf } from './wide.js';

/** 土地の下地 [色, 質感] */
export const GROUND = { bay: [0xb7b2a6, 'granite'], onsen: [0x9a9486, 'ishidatami'], field: [0x6b7a42, 'kusa'], farm: [0x74803f, 'kusa'], tea: [0x5f7038, 'kusa'], solar: [0x8f8c7c, 'jari'], golf: [0x5f7a3e, 'kusa'], mall: [0x5a5d60, 'road'], school: [0xcab68a, 'sand'], danchi: [0x74805a, 'kusa'], bigpark: [0x7f9a4c, 'lawn'], station: [0xb3a78f, 'paver'], factory: [0x7d7c75, 'concrete'], tanks: [0x86847b, 'concrete'], depot: [0x66686a, 'roadold'], power: [0x7d7c75, 'concrete'], beach: [0xdccb9c, 'sand'], bayside: [0x86a052, 'lawn'], quay: [0x77766f, 'concrete'], expo: [0xbdb7a8, 'granite'], fair: [0xc9b49a, 'paver'], aqua: [0xcfd4d4, 'granite'], museum: [0xc9c6ba, 'granite'], stadium: [0xbab6aa, 'granite'], villa: [0x7f9a4c, 'lawn'] };
const LOTS = {
  field: paddies, farm: farms, tea, solar, golf, danchi, mall, school, bigpark, tanks, power, station: () => {},
  factory, depot, quay, onsen: (P, R, r, l, art, I, J) => onsenLot(P, R, r, l, art, I === -21 && J === -20 && l.a === -126 && l.b === -115),
  bay: (P, R, r, l, art, I, J) => bayLot(P, R, r, l, Math.max(0, 1 - Math.hypot(I - 18, J - 5) / 6), art), expo: (P, R, r, l, art, I) => expo(P, R, r, I === 17, art), fair: fairLot, aqua: aquaLot, museum: museumJp, stadium: stadiumLot, villa: villaLot, beach: (P, R, r, l, art, I) => beachJp(P, R, r, I), bayside: (P, R, r, l, art, I) => bayside(P, R, r, I),
};
/** 街区 (I, J) に建てる物 */
export function blockParts(P, I, J, art) { const f = LOTS[blockType(I, J)]; if (!f) return; lotsOf(I, J, BACK).forEach((l, k) => { const r = seeded(1 + Math.floor(blockRnd(I * 7 + k, J, 31) * 2e9)), put = (q) => f(P, q, r, l, art(r), I, J); if (onLocal(I, J)) localLot(P, l.r, r, I, put); else put(l.r); }); }
/** 都市高速のマス（2 列まとめて、西の列で作る） */
export function hwyCell(P, a, b, r, water = false) { if (a === HWY.a) hwyRow(P, b, r, water ? 2 : streetH(b, a) || streetH(b + 1, a)); }
