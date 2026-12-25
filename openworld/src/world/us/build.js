// アメリカの街を、街区（96 × 104 m = 2 × 2 区画）ごとに組み立てる（純ロジック）。いつ作っても同じ形になる
import { buildCharge, chargeAt } from '../charge.js';
import { jpKit } from '../jp/bits.js';
import { byChunk, seeded } from '../jp/city-parts.js';
import { CX, CZ } from '../jp/grid.js';
import { splitBig } from '../jp/marks.js';
import { lunaLot } from '../fun/outside.js';
import { museumUs } from '../raid/outside.js';
import { aquariumUs } from '../fun/aqua-us.js';
import { roofLanterns } from './china.js';
import { brownstoneBlock, court, walkupBlock } from './brick.js';
import { casino, casinoGate } from './casino.js';
import { beach, bungalows, hotel, sea, surfRow, warehouse } from './coast.js';
import { mesa, route, sand, slope, trailers, wind } from './desert.js';
import { estate } from './estate.js';
import { docks, lighthouse, marina } from './harbor.js';
import { artist, faceOf, plot } from './kit.js';
import { airport, freeway, hills, lunaPark, pier, port, school, stadium } from './marks.js';
import { BACK, BD, BW, RURAL, blockSeed, inUs, kindOf, lotOf, marinaAt, quarter, streetV } from './plan.js';
import { barn, cattle, crops, ghost, mainst, orchard, pivot, townhall } from './ranch.js';
import { roads } from './road.js';
import { STRIP } from './strip.js';
import { siteAt } from '../shop/brands.js';
import { quarters } from '../shop/lots.js';
import { flagship } from '../shop/house.js';
import { church, homes, playground } from './suburb.js';
import { camp, canyonView, lakeBlock, lakeSide, pines, redrock, spire } from './wild.js';
import { HARBOR, VIEW, inCore } from './wide.js';
import { cityHall, decoTower, garage, glassTower, midrise, plaza, screenBlock, skyscraper } from './tower.js';

function downtown(P, kind, i, j, rect, r) {
  const art = artist(r), [x0, x1, z0, z1] = rect, near = quarter(i, j) === 'harbor' ? Math.max(0, 0.8 - Math.hypot(i - (HARBOR[0] + HARBOR[1]) / 2, j - (HARBOR[2] + HARBOR[3]) / 2) / 5) : Math.max(0, 1 - Math.hypot(i + 0.5, j + 0.5) / 5); P.box(0x9a978e, (x0 + x1) / 2, 0.07, (z0 + z1) / 2, x1 - x0, 0.14, z1 - z0, { m: 'paver', s: 1 });
  if (kind === 'cityhall') { const q = plot(P, rect, 1); P.box(0x7f9a4c, (x0 + x1) / 2 + 14, 0.15, (z0 + z1) / 2, 34, 0.06, z1 - z0 - 6, { m: 'lawn' }); return void cityHall(q.T, r); } if (kind === 'plaza') { const q = plot(P, rect, 0); return void plaza(q.T, q.W - 4, q.D - 4, r); }
  const shops = siteAt('us', i, j); if (kind === 'towers' && !shops && r() < 0.42) { const q = plot(P, rect, [0, 1, 2, 3][Math.floor(r() * 4)]), n = 30 + Math.floor(r() * 14 + near * 26), w = Math.min(q.W - 10, 52), d = Math.min(q.D - 18, 50); if (r() < 0.5) decoTower(q.T, w, d, n, r, art); else glassTower(q.T, w, d, n, r, art); for (const s of [-1, 1]) for (const e of [-1, 1]) for (let k = 0; k < 3; k++) q.T.tree('leaf', s * (q.W / 2 - 4 - k * 5), e * (q.D / 2 - 4), 6 + r() * 2, 1 + Math.floor(r() * 9e5)); return; }
  quarters(rect).forEach(([q, dir], k) => {
    const { T, W, D } = plot(P, q, dir); if (shops?.[k]) return void flagship(T, W, D, shops[k]); if (kind === 'garage' && k === 1) return void garage(T, W - 0.6, D - 0.6, r, art); const corner = kind === 'square' && (i < 0 ? k % 2 : !(k % 2)) && (j < 0 ? k > 1 : k < 2); if (corner) return void screenBlock(T, W - 1, D - 1, 12 + Math.floor(r() * 8), r, art, k + (i + 1) * 2);
    const tall = kind === 'towers' ? 0.7 : kind === 'square' ? 0.5 : 0.24; if (r() < tall) skyscraper(T, W - 1, D - 1, 14 + Math.floor(r() * 14 + near * 22), r, art); else midrise(T, W - 0.8, D - 0.8, 6 + Math.floor(r() * 8 + near * 5), r, art);
  });
  for (let k = 0; k < 4; k++) { const x = (x0 + x1) / 2 + (k % 2 ? 1.9 : -1.9), z = z0 + 10 + k * 20; P.box(0x2f5a3a, x, 0.85, z, 1.4, 1.3, 2.4, { m: 'metal', s: 1 }).box(0x1a1c1e, x, 1.55, z, 1.46, 0.1, 2.46, {}); }
}
const LOTS = {
  walkup: (P, rect, r, i) => walkupBlock(P, rect, r, Math.abs(i) < 6), brownstone: brownstoneBlock, chinatown: (P, rect, r) => { walkupBlock(P, rect, r, 1); roofLanterns(P, rect, r); }, homes, bungalow: bungalows, surf: surfRow, hotel, warehouse, church, playground, trailers, wind, route, barn, cattle, crops, orchard, pivot, mainst, townhall, ghost, casino, camp, luna: lunaLot, museum: museumUs, aquarium: aquariumUs, pines: (P, rect, r) => pines(P, rect, r),
  rocks: (P, rect, r) => { sand(P, rect, r, 0.7); const [a, b, c, d] = rect, x = (a + b) / 2, z = (c + d) / 2; if (r() < 0.5) mesa(P, x + (r() - 0.5) * 16, z + (r() - 0.5) * 16, 26 + r() * 22, 24 + r() * 20, 16 + r() * 26, r); else for (let k = 0; k < 3; k++) spire(P, a + 16 + r() * (b - a - 32), c + 16 + r() * (d - c - 32), r); },
  court: (P, rect, r) => { const [a, b, c, d] = rect; P.box(0x7f9a4c, (a + b) / 2, 0.07, (c + d) / 2, b - a, 0.14, d - c, { m: 'lawn', s: 1 }); for (const s of [-1, 1]) court(P, (a + b) / 2 + s * 12, (c + d) / 2 - 18, r); const q = plot(P, [a, b, (c + d) / 2 + 2, d], 0); plaza(q.T, q.W - 4, q.D - 2, r); for (let k = 0; k < 14; k++) P.tree('leaf', a + 3 + (k * (b - a - 6)) / 13, c + 2.4, 7 + r() * 3, 1 + Math.floor(r() * 9e5), 0.1); },
};
/** 湖のまわりの道: 岸の形と重ならないよう、道の帯だけ敷く */
function lakeRoad(P, i, j, l, r) {
  const x0 = i * BW, x1 = x0 + BW, z0 = j * BD, z1 = z0 + BD, put = (a, b, c, d) => P.box(0x6a655e, (a + b) / 2, -0.24, (c + d) / 2, b - a, 0.6, d - c, { m: 'street' }), o = 0.06; void o; if (l.w) put(x0, x0 + BACK[l.w], z0, z1); if (l.e) put(x1 - BACK[l.e], x1, z0, z1); if (l.n) put(x0, x1, z0, z0 + BACK[l.n]); if (l.s) put(x0, x1, z1 - BACK[l.s], z1); roads(P, i, j, r);
}
/** 街区 1 つ分の部品 */
export function block(P, i, j) {
  if (!inUs(i, j)) return; const kind = kindOf(i, j), q = quarter(i, j), r = seeded(blockSeed(i, j)), cx = (i + 0.5) * BW, cz = (j + 0.5) * BD; if (q === 'sea') { sea(P, i, j); if (i === HARBOR[0] - 4 && marinaAt(cz)) docks(P, i, j, r); return; } if (q === 'beach' && marinaAt(cz)) { P.box(0x4e4e52, cx + BW / 2 - 4.4, -0.3, cz, 8.8, 0.6, BD, { m: 'street' }); marina(P, i, j, r); roads(P, i, j, r); return; } if (q === 'beach' && j >= 8 && j <= 12) { P.box(0x4e4e52, cx + BW / 2 - 4.4, -0.3, cz, 8.8, 0.6, BD, { m: 'street' }).box(0x9a9a94, cx - 7, -1.4, cz, BW - 14, 3, BD, { m: 'concrete', s: 1 }); roads(P, i, j, r); return; } if (q === 'beach') { P.box(...(streetV(i * 4 + 4, j * 4) ? [0x4e4e52, cx + BW / 2 - 4.4, -0.3, cz, 8.8, 0.6, BD, { m: 'street' }] : [0xdcc89c, cx + BW / 2 - 4.4, -0.3, cz, 8.8, 0.6, BD, { m: 'sand' }])); beach(P, i, j, r); roads(P, i, j, r); return; }
  const l = lotOf(i, j), any = l.w || l.e || l.n || l.s, full = [i * BW, (i + 1) * BW, j * BD, (j + 1) * BD]; if (kind === 'lake') { if (any) lakeRoad(P, i, j, l, r); return void lakeBlock(P, i, j, r); } if (q === 'edge' || !any) { if (i > 46 || (q === 'edge' && i > 34)) return void redrock(P, full, r, false, i === VIEW[1] + 1 && j === VIEW[2]); if (q === 'pines' || q === 'edge') return void pines(P, full, r); if (kind === 'sand') return void sand(P, full, r); }
  P.box(RURAL.has(q) ? 0x6a655e : 0x56565a, cx, -0.3, cz, BW, 0.6, BD, { m: 'street' }); roads(P, i, j, r); const c = chargeAt('us', i, j); if (c) { const t = plot(P, l.r, c.dir); return void buildCharge('us', i, j, [t.T, t.W, t.D], r); } if (q === 'mesa' && kind !== 'route') return void redrock(P, l.r, r, true, i === VIEW[1] + 1 && j === VIEW[2]); if (kind === 'hills') return void slope(P, i, j, r); if (q === 'freeway') return void freeway(P, j, r); if (q === 'zone' || q === 'view') return;
  if (q === 'downtown' || (q === 'harbor' && kind !== 'walkup')) return void downtown(P, kind, i, j, l.r, r); if (kind === 'estate') return void estate(P, l.r, r, l); if (q === 'desert' && kind === 'sand') return void sand(P, l.r, r); if (STRIP[kind]) { const f = q === 'strip' ? (j === 4 ? 0 : 2) : inCore(i, j) ? Math.floor(r() * 4) : faceOf(l), t = plot(P, l.r, f); return void STRIP[kind](t.T, t.W, t.D, r); } LOTS[kind]?.(P, l.r, r, i, j);
}
const MARKS = [lunaPark, hills, airport, port, stadium, school, pier, lakeSide, canyonView, casinoGate, lighthouse];
export function createUsBuild() {
  let marks = null; const cache = new Map(), group = (P) => { const by = byChunk(splitBig(P.out.list), CX, CZ), arts = new Map(); for (const s of P.arts) { const k = Math.floor(s[1] / (2 * CX)) + ',' + Math.floor(s[3] / (2 * CZ)); if (!arts.has(k)) arts.set(k, []); arts.get(k).push(s); } return { by, arts }; };
  const landmarks = () => { if (!marks) { const P = jpKit(); for (const f of MARKS) f(P); marks = group(P); } return marks; };
  const blockOf = (i, j) => { const k = i + ',' + j; let b = cache.get(k); if (b) { cache.delete(k); cache.set(k, b); return b; } const P = jpKit(); block(P, i, j); b = group(P); cache.set(k, b); if (cache.size > 28) cache.delete(cache.keys().next().value); return b; };
  return {
    landmarks,
    /** 区画 (n, t) の部品と看板。となりの街区へはみ出した物（木の枝・高速の坂）は、はみ出した先の区画でも拾う */
    chunk(n, t) { const k = n + ',' + t, i = Math.floor(n / 2), j = Math.floor(t / 2), list = [], arts = [], take = (g) => { const a = g.by.get(k), b = g.arts.get(k); if (a) list.push(...a); if (b) arts.push(...b); }; take(blockOf(i, j)); if (quarter(i, j) === 'freeway') for (const s of [-1, 1]) take(blockOf(i, j + s)); take(landmarks()); return { list, arts }; },
  };
}
