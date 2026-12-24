// アメリカの道ばたに足す物（配置だけ。純ロジック）: ホットドッグの屋台・新聞の箱・マンホール・バス停・屋上の給水塔
import { createRoads } from '../../life/roads.js';
import { shelters } from '../bus-line.js';
import { busStop, hotdog, manhole, papers } from '../civic/street.js';
import { spotRnd, usCurb } from '../civic/places.js';
import { US_ROADS } from './land.js';
import { BD, BW } from './plan.js';

let stops = null;
export function curbs(P, i, j) {
  stops ||= shelters('us', createRoads(US_ROADS)); const x = i * BW, z = j * BD; for (const c of usCurb(i, j)) { if (c.kind === 'dog') hotdog(P, c.x, c.z); else papers(P, c.x, c.z); }
  for (let k = 0; k < 2; k++) if (spotRnd(i, j, 20 + k) < 0.5) manhole(P, k ? x + 24 + spotRnd(i, j, 22) * 44 : x + 1.9, k ? z - 1.9 : z + 24 + spotRnd(i, j, 23) * 50); for (const q of stops) if (q.px >= x && q.px < x + BW && q.pz >= z && q.pz < z + BD) busStop(P, q.px, q.pz, q.yaw, true);
}
