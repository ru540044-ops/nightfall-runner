// 集落の拡大レイアウト生成（純ロジック。添付 HTML の V0 / ro と同じ形式で返す）
// 座標は集落中心からの相対 (dx, dz)。家 = [type, dx, dz, rot]、露店 = [role, dx, dz]
import { NEW_SITES } from './site-list.js';
export const CELL_X = 24, CELL_Z = 26;

// 新しいセル範囲と人口。camp は変更しない
export const SITES = [
  { id: 'camp', name: 'かまどの野営地', kind: '野営地', pop: 10, i0: 2, i1: 2, j0: 0, j1: 0, size: 'S' },
  { id: 'hamlet', name: 'ふたば集落', kind: '集落', pop: 70, i0: -5, i1: -3, j0: 2, j1: 4, size: 'M' },
  { id: 'village', name: 'みなと村', kind: '村', pop: 110, i0: 6, i1: 9, j0: -10, j1: -7, size: 'L' },
  { id: 'fort', name: 'くろがね拠点', kind: '拠点', pop: 110, i0: -12, i1: -9, j0: -11, j1: -8, size: 'L' },
  { id: 'citadel', name: 'あかつき大拠点', kind: '大拠点', pop: 200, i0: 4, i1: 9, j0: 6, j1: 11, size: 'XL' },
  ...NEW_SITES,   // 外側の街の分（site-list.js）
];
const WALL = { T: 1.5, M: 2.4, L: 3.0, XL: 4 };

// 家の占有（m）。[type] -> [rot が 0/2 のときの幅(x), 奥行(z)]
const FOOT = { 0: [3, 6], 1: [6, 6], 2: [9, 12], 3: [6, 6], 4: [3, 9] };
export const footprint = (type, rot) => {
  const [w, d] = FOOT[type];
  return rot % 2 ? [d, w] : [w, d];
};

export function siteBox(s) {
  const x0 = s.i0 * CELL_X - 12, x1 = s.i1 * CELL_X + 12;
  const z0 = s.j0 * CELL_Z - 13, z1 = s.j1 * CELL_Z + 13;
  return { x0, x1, z0, z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2 };
}

// 食料品店の矩形（集落中心基準）。正面（ドア）は広場側
export const STORE = { M: { w: 15, d: 9 }, L: { w: 18, d: 10 }, XL: { w: 26, d: 12 } };
const PLAZA = { T: 9.4, M: 11, L: 13, XL: 16 };

const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const overlap = (a, b, gap = 1.2) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap && Math.abs(a.z - b.z) < (a.d + b.d) / 2 + gap;

export function generateLayout(s) {
  const b = siteBox(s), rand = rng(hash(s.id));
  const o = s.opt || {}, sz = s.size, plaza = PLAZA[sz], margin = 4, laneH = 4.6;
  const ux = b.hw - margin, uz = b.hd - margin;
  const placed = []; // {x,z,w,d,kind}
  const inPlaza = (r) => Math.abs(r.x) - r.w / 2 < plaza && Math.abs(r.z) - r.d / 2 < plaza;
  const fits = (r) => Math.abs(r.x) + r.w / 2 <= ux && Math.abs(r.z) + r.d / 2 <= uz
    && !(Math.abs(r.x) - r.w / 2 < laneH) && !(Math.abs(r.z) - r.d / 2 < laneH)
    && (r.kind === 'stall' || !inPlaza(r))
    && !placed.some((p) => overlap(r, p));
  const put = (r) => (fits(r) ? (placed.push(r), true) : false);

  // 食料品店: 北側（z<0）の広場縁。ドアは南向き（広場側）。レーン外に寄せる
  const st = STORE[sz];
  const store = st && !o.noStore && { x: -(laneH + st.w / 2 + 3), z: -(plaza + st.d / 2 + 2), w: st.w, d: st.d, kind: 'store' };
  if (store) placed.push(store);
  const keep = (o.keep || []).map(([x, z, w, d, h]) => ({ x, z, w, d, h })); for (const k of keep) placed.push({ ...k, kind: 'keep' });
  const area = (o.area || []).map(([x, z, w, d]) => ({ x, z, w, d })); for (const k of area) placed.push({ ...k, kind: 'keep' });

  const homes = [], stalls = [], tents = [], farms = [];
  const stallRoles = o.roles || (sz === 'T' ? ['merchant', 'cook'] : ['merchant', 'doctor', 'smith', 'cook']);
  const stallPos = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  const extra = sz === 'XL' ? 3 : sz === 'L' ? 2 : 1;
  stallRoles.forEach((role, i) => {
    for (let k = 0; k < (role === 'merchant' && !o.roles ? extra : 1); k++) {
      const [sx, sy] = stallPos[(i + k) % 4], far = k * 5 + (i >> 2) * 6.5;   // 5 軒目からは外側の列
      const r = { x: sx * (plaza - 2 + far), z: sy * (plaza - 3 + (k % 2) * 4), w: 4.2, d: 3.4, kind: 'stall' };
      if (put(r)) stalls.push([role, r.x, r.z]);
    }
  });

  // 家: 格子。奥の外周から内側へ。ドアは中心向き（支配軸で rot を決める）
  const pitchX = sz === 'M' || sz === 'T' ? 11 : 12, pitchZ = pitchX;
  const types = sz === 'XL' ? [1, 1, 3, 3, 0, 4, 2] : sz === 'L' ? [1, 1, 3, 0, 0, 4] : [0, 0, 1, 1, 3];
  const cells = [];
  for (let gx = -Math.floor(ux / pitchX); gx <= Math.floor(ux / pitchX); gx++)
    for (let gz = -Math.floor(uz / pitchZ); gz <= Math.floor(uz / pitchZ); gz++) cells.push([gx * pitchX, gz * pitchZ]);
  cells.sort((p, q) => (Math.hypot(q[0], q[1] * 0.9) - Math.hypot(p[0], p[1] * 0.9)) + (rand() - 0.5) * 6);
  const limit = o.homes ?? Math.round(s.pop / 5.5);
  let towers = 0;
  for (const [cx, cz] of cells) {
    if (homes.length >= limit) break;
    const corner = Math.abs(cx) > ux * 0.7 && Math.abs(cz) > uz * 0.7;
    let type = types[Math.floor(rand() * types.length)];
    if (type === 4 && !(corner && towers < 4)) type = 1;
    if (type === 2 && !(sz === 'XL' && !homes.some((h) => h[0] === 2) && Math.abs(cx) < 14)) type = 3;
    const rot = Math.abs(cx) / b.hw > Math.abs(cz) / b.hd ? (cx > 0 ? 3 : 1) : (cz > 0 ? 2 : 0);
    const [w, d] = footprint(type, rot);
    const r = { x: cx, z: cz, w, d, kind: 'home' };
    if (put(r)) { homes.push([type, cx, cz, rot]); if (type === 4) towers++; }
  }
  for (let tries = 0; s.opt && tries < 400 && homes.length < limit; tries++) {   // 飾りで格子が埋まった分は、空きを探して建てる
    const cx = Math.round((rand() * 2 - 1) * ux), cz = Math.round((rand() * 2 - 1) * uz), type = types[Math.floor(rand() * types.length)] % 3 === 0 ? 0 : 1;
    const rot = Math.abs(cx) / b.hw > Math.abs(cz) / b.hd ? (cx > 0 ? 3 : 1) : (cz > 0 ? 2 : 0), [w, d] = footprint(type, rot);
    if (put({ x: cx, z: cz, w, d, kind: 'home' })) homes.push([type, cx, cz, rot]);
  }
  // テントと畑（空きに）
  for (let tries = 0; tries < 80 && tents.length < (o.tents ?? Math.round(s.pop / 12)); tries++) {
    const r = { x: (rand() * 2 - 1) * ux, z: (rand() * 2 - 1) * uz, w: 3.2, d: 3.6, kind: 'tent' };
    if (put(r)) tents.push([r.x, r.z]);
  }
  for (let tries = 0; tries < (o.farms ? 900 : 120) && farms.length < (o.farms ?? Math.round(s.pop / 22)); tries++) {
    const r = { x: (rand() * 2 - 1) * ux, z: (rand() * 2 - 1) * uz, w: 6.4, d: 5.6, kind: 'farm' };
    if (put(r)) farms.push([r.x, r.z]);
  }
  return { wall: o.wall ?? WALL[sz], homes, tents, stalls, farms, store: store ? { x: store.x, z: store.z, w: store.w, d: store.d } : null, keep, area, posts: o.posts || [], extra: o.extra || [], placed };
}

// 元の野営地（変更しない）
export const CAMP = { wall: 1.5, homes: [[0, -7, -7, 0], [0, 7, -7, 0]], tents: [[-7, 7], [0, -8]], stalls: [['merchant', 7, 6]], farms: [] };
// V0 互換の配置表（camp は元のまま、他は生成）
export function layouts() {
  const out = { camp: CAMP };
  for (const s of SITES) {
    if (s.id === 'camp') continue;
    const { placed, ...rest } = generateLayout(s); out[s.id] = rest;
  }
  return out;
}

// 食料品店の窓口の位置（ミニマップの印と案内用）
export function storePositions() {
  return SITES.filter((x) => STORE[x.size] && !(x.opt && x.opt.noStore)).map((x) => {
    const b = siteBox(x), st = generateLayout(x).store;
    return { id: x.id, name: x.name, x: b.x + st.x + st.w / 4, z: b.z + st.z + st.d / 2 };
  });
}

// ro 互換のサイト一覧（x0..z1, x, z 付き）
export const toSites = () => SITES.map((n) => ({ ...n, ...siteBox(n) }));
