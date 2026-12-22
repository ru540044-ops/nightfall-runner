// 広げた街の範囲・高速道路・新しい場所の「どのマスか」を決める計算（純ロジック）。
// 1 マス = 24 × 26 m。マス (i, j) は x: i*24±12、z: j*26±13。もとの街は |i|≤41・|j|≤38 で、その中は 1 マスも変えない。
import { newSiteCell } from './site-list.js';
export const CX = 24, CZ = 26, GY = -18;
export const OLD = { i: 41, j: 38 }, NEW = { i: 83, j: 76 };
export const BOUNDS = { x0: -(NEW.i * CX + 12), x1: NEW.i * CX + 12, z0: -(NEW.j * CZ + 13), z1: NEW.j * CZ + 13 };

// 新しい場所。i0..i1・j0..j1 のマスには、ふつうの建物を置かない
export const PLACES = [
  { id: 'airport', name: '封鎖空港', en: 'AIRPORT', i0: 48, i1: 77, j0: -20, j1: -2, map: '#6f7681', pad: [1236, -92] },
  { id: 'port', name: '第4コンテナ港', en: 'CONTAINER PORT', i0: 2, i1: 26, j0: 46, j1: 64, map: '#3f6f86', pad: [66, 1212] },
  { id: 'factory', name: '鉄錆工場地帯', en: 'IRONWORKS', i0: -76, i1: -50, j0: 1, j1: 17, map: '#8a5a3a', pad: [-1230, 40] },
  { id: 'hospital', name: '中央病院・封鎖線', en: 'QUARANTINE LINE', i0: -17, i1: -1, j0: -62, j1: -46, map: '#a9b7b9', pad: [-60, -1240] },
  { id: 'forest', name: '見晴らしの森', en: 'LOOKOUT WOODS', i0: -79, i1: -52, j0: 46, j1: 72, map: '#3c6a38', pad: [-1290, 1230] },
  // ここから下は後で足した分。UV 拠点の番号は並び順で保存しているので、足す時は必ず最後に足す
  { id: 'amuse', name: '夢の跡ランド', en: 'DREAMLAND', i0: -14, i1: -1, j0: 50, j1: 61, map: '#8c5a86', pad: [-40, 1430] },
  { id: 'mall', name: 'ヒカリ・モール', en: 'HIKARI MALL', i0: 2, i1: 9, j0: -52, j1: -46, map: '#a08a6a', pad: [60, -1340] },
  { id: 'school', name: '第4中央学園', en: 'CENTRAL SCHOOL', i0: 26, i1: 32, j0: -46, j1: -41, map: '#b08f5e', pad: [630, -1196] },
  { id: 'stadium', name: '第4スタジアム', en: 'STADIUM', i0: -52, i1: -44, j0: -30, j1: -22, map: '#5a7f5a', pad: [-1070, -770] },
  { id: 'prison', name: '北西刑務所', en: 'PRISON', i0: -79, i1: -71, j0: -60, j1: -53, map: '#6d6f73', pad: [-1725, -1385] },
  { id: 'base', name: '第4防衛基地', en: 'MILITARY BASE', i0: 66, i1: 79, j0: -50, j1: -39, map: '#5d6b4a', pad: [1885, -1030] },
  { id: 'station', name: '北東駅・操車場', en: 'RAIL YARD', i0: 44, i1: 49, j0: -46, j1: -31, map: '#7a6a5a', pad: [1064, -1190] },
  { id: 'power', name: '第4発電所', en: 'POWER PLANT', i0: 56, i1: 65, j0: 1, j1: 10, map: '#7f8a93', pad: [1350, 32] },
  { id: 'lab', name: '感染症研究所', en: 'BIO LAB', i0: 14, i1: 20, j0: -72, j1: -67, map: '#93a7a4', pad: [476, -1868] },
  { id: 'grave', name: '丘の墓地', en: 'HILL CEMETERY', i0: -38, i1: -32, j0: -47, j1: -41, map: '#5b6b58', pad: [-774, -1072] },
  { id: 'depart', name: 'スカイ百貨店', en: 'SKY DEPARTMENT', i0: 70, i1: 75, j0: 40, j1: 45, map: '#a8565a', pad: [1764, 1136] },
  { id: 'outlet', name: '青空アウトレット', en: 'BLUE SKY OUTLET', i0: 60, i1: 68, j0: 58, j1: 64, map: '#c08a5a', pad: [1514, 1650] },
  { id: 'arcade', name: 'ひまわり商店街', en: 'SUNFLOWER ARCADE', i0: -51, i1: -47, j0: 21, j1: 29, map: '#c4a03a', pad: [-1206, 640] },
  { id: 'aqua', name: 'しおさい水族館', en: 'SHIOSAI AQUARIUM', i0: 28, i1: 34, j0: 46, j1: 51, map: '#3a86a8', pad: [706, 1290] },
  { id: 'hotel', name: 'ホテル・グランドスター', en: 'GRAND STAR HOTEL', i0: 34, i1: 40, j0: -60, j1: -54, map: '#a88a4a', pad: [888, -1408] },
  { id: 'cinema', name: 'シネマ・ギャラクシー', en: 'CINEMA GALAXY', i0: -30, i1: -25, j0: -56, j1: -52, map: '#6a5a9a', pad: [-679, -1362] },
  { id: 'zoo', name: 'どうぶつの丘', en: 'ANIMAL HILL ZOO', i0: -75, i1: -67, j0: -22, j1: -13, map: '#5f8a4a', pad: [-1668, -405] },
  { id: 'onsen', name: '月見温泉街', en: 'TSUKIMI HOT SPRINGS', i0: -66, i1: -60, j0: -67, j1: -62, map: '#8a5a4a', pad: [-1537, -1607] },
].map((p) => { const x0 = p.i0 * CX - 12, x1 = p.i1 * CX + 12, z0 = p.j0 * CZ - 13, z1 = p.j1 * CZ + 13; return { ...p, x0, x1, z0, z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2 }; });

const inA = (v, a, b) => v >= a && v <= b;
/** 高速道路のマス。v = 南北（z 方向）に走る / h = 東西（x 方向）に走る。両方 = 交差点。どれも 2 マス幅（48 m、車道 30 m） */
export function roadAt(i, j) {
  const a = Math.abs(i), b = Math.abs(j);
  const v = (inA(a, 42, 43) && b <= 40) || (inA(a, 80, 81) && b <= 74) || (inA(i, 0, 1) && inA(b, 39, 74));
  const h = (inA(b, 39, 40) && a <= 43) || (inA(b, 73, 74) && a <= 81) || (inA(j, -1, 0) && inA(a, 42, 81));
  return v || h ? { v, h } : null;
}
export const placeCell = (i, j) => PLACES.find((p) => i >= p.i0 && i <= p.i1 && j >= p.j0 && j <= p.j1) || null;
export const placeAt = (x, z, pad = 0) => PLACES.find((p) => x > p.x0 - pad && x < p.x1 + pad && z > p.z0 - pad && z < p.z1 + pad) || null;
const outer = (i, j) => Math.abs(i) > OLD.i || Math.abs(j) > OLD.j;
/** 小道も置かないマスか（高速道路と、新しい場所） */
export const noStreet = (i, j) => outer(i, j) && !!(roadAt(i, j) || placeCell(i, j));
/** ふつうの建物を置かないマスか（上に加えて、道ばたの見どころ） */
export const open = (i, j) => noStreet(i, j) || !!spotAt(i, j);

// 道ばたの見どころ 60 か所。'road' = 高速道路のすぐ隣だけ。UV 拠点が入りうるマスには置かない
export const SPOTS = [['gas', 10, 1], ['shop', 10, 1], ['bus', 8, 1], ['crash', 9, 0], ['heli', 6, 0], ['tower', 8, 0], ['camp', 9, 0]];
const mod = (a, n) => ((a % n) + n) % n, padCell = (i, j) => mod(i - 2, 9) < 5 && mod(j - 2, 8) < 4;
const mix = (i, j) => { let h = (Math.imul(i + 911, 0x9e3779b1) ^ Math.imul(j + 733, 0x85ebca6b)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
let spots = null;
/** 見どころを最初に決めた時の「置けないマス」（場所 15・集落 17 まで） */
const noStreet0 = (i, j) => { const p = PLACES.indexOf(placeCell(i, j)), s = newSiteCell(i, j, 1); return roadAt(i, j) || (p >= 0 && p < 15) || !!(s && !s.cls); };
export function spotCells() {
  if (spots) return spots; const all = [], got = []; spots = new Map();
  for (let i = -NEW.i + 1; i < NEW.i; i++) for (let j = -NEW.j + 1; j < NEW.j; j++) if (outer(i, j) && !(Math.abs(i) <= OLD.i + 1 && Math.abs(j) <= OLD.j + 1) && !noStreet0(i, j) && !padCell(i, j)) all.push([i, j]);
  all.sort((a, b) => mix(...a) - mix(...b));
  const road = ([i, j]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].findIndex(([a, b]) => roadAt(i + a, j + b));
  for (const [type, n, near] of SPOTS) for (let k = 0, m = 0; k < all.length && m < n; k++) {
    const c = all[k], side = road(c); if ((near ? side < 0 : side >= 0) || got.some((g) => Math.abs(g[0] - c[0]) < 5 && Math.abs(g[1] - c[1]) < 5)) continue;
    got.push(c); m++; spots.set(c.join(), { type, i: c[0], j: c[1], side: Math.max(0, side), seed: mix(c[1], c[0]) });   // side = 道のある向き（東・西・南・北）
  }
  // あとからできた街や場所と重なった分だけ、同じ種類のまま別のマスへ移す（ほかは最初に公開した時のまま）
  const busy = (i, j) => noStreet(i, j) || !!newSiteCell(i, j, 1);
  for (const [key, s] of [...spots]) {
    if (!busy(s.i, s.j)) continue; const by = SPOTS.find((q) => q[0] === s.type)[2], at = got.findIndex((g) => g[0] === s.i && g[1] === s.j); spots.delete(key); got.splice(at, 1);
    const c = all.find((q) => !busy(...q) && (by ? road(q) >= 0 : road(q) < 0) && !got.some((g) => Math.abs(g[0] - q[0]) < 5 && Math.abs(g[1] - q[1]) < 5)); got.push(c); spots.set(c.join(), { type: s.type, i: c[0], j: c[1], side: Math.max(0, road(c)), seed: mix(c[1], c[0]) });
  }
  return spots;
}
export const spotAt = (i, j) => (outer(i, j) ? spotCells().get(i + ',' + j) || null : null);
/** 車道の中心線。i / j はその道の小さい方のマス番号 */
export const roadCenter = (lead, size) => lead * size + size / 2;
export const cellOf = (x, z) => [Math.round(x / CX), Math.round(z / CZ)];

/** 地図・ミニマップに描く道の帯 [x, z, w, d]（車道の幅だけ） */
export const ROADS = (() => {
  const W = 30, out = [], v = (x, z0, z1) => out.push([x - W / 2, z0, W, z1 - z0]), h = (z, x0, x1) => out.push([x0, z - W / 2, x1 - x0, W]);
  for (const s of [-1, 1]) {
    v(s * 1020, -1042, 1042); h(s * 1027, -1035, 1035); v(s * 1932, -1926, 1926); h(s * 1911, -1947, 1947);
    if (s > 0) { h(-13, 1005, 1947); v(12, 1012, 1926); } else { h(-13, -1947, -1005); v(12, -1926, -1012); }
  }
  return out;
})();

const FIRST = 5;   // 最初に公開した時の、新しい場所の数
/** 外側に足す UV 拠点のマス。rr = 本体の乱数（番号から決まる）、taken = もう拠点のマスか、keep = 残す割合。もとの街の中は 1 つも足さない。
 *  つけた拠点は番号で保存しているので、数と順番は最初に公開した時のまま。あとから集落や場所ができたマスの分だけ、近くのマスへ移す */
export function outerPads(rr, taken, keep = 0.36) {
  const out = [], before = (i, j) => roadAt(i, j) || PLACES.indexOf(placeCell(i, j)) >= 0 && PLACES.indexOf(placeCell(i, j)) < FIRST;
  for (let n = -10; n <= 9; n++) for (let t = -10; t <= 9; t++) {
    const e = rr(n, t, 7), i = n * 9 + 2 + Math.floor(e() * 5), j = t * 8 + 2 + Math.floor(e() * 4), kind = e(), k = e();
    if ((Math.abs(i) <= OLD.i + 2 && Math.abs(j) <= OLD.j + 2) || Math.abs(i) > NEW.i - 1 || Math.abs(j) > NEW.j - 1 || k > keep || before(i, j) || taken(i, j)) continue;
    out.push([i, j, kind < 0.55 ? 'roof' : kind < 0.85 ? 'street' : 'tall']);
  }
  const used = new Set(out.map((p) => p[0] + ',' + p[1])), busy = (i, j) => open(i, j) || !!newSiteCell(i, j);
  const free = (i, j) => outer(i, j) && !(Math.abs(i) <= OLD.i + 2 && Math.abs(j) <= OLD.j + 2) && Math.abs(i) < NEW.i && Math.abs(j) < NEW.j && !open(i, j) && !newSiteCell(i, j, 1) && !used.has(i + ',' + j) && !taken(i, j);
  for (const p of out) {
    if (!busy(p[0], p[1])) continue;
    let best = null, bd = 1e9; for (let a = -16; a <= 16; a++) for (let b = -16; b <= 16; b++) { const d = a * a + b * b + (a < 0 ? 0.2 : 0) + (b < 0 ? 0.1 : 0); if (d < bd && free(p[0] + a, p[1] + b)) { bd = d; best = [p[0] + a, p[1] + b]; } }
    [p[0], p[1]] = best; used.add(best.join());
  }
  return out;
}
