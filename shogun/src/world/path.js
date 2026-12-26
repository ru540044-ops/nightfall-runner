// 道さがし（ダイクストラ）。敵 = 本陣まで、壁や建物は「こわして通る」重いマス / 味方 = 行き先まで、門を通る
import { SIZE, CENTER, FOREST, ROCK, RIVER, inMap } from './map.js';
const TERRAIN = { [FOREST]: 2, [ROCK]: 4, [RIVER]: 5 }, N = SIZE * SIZE;
function spread(step, goals) {
  const cost = new Float64Array(N).fill(Infinity), next = new Int16Array(N).fill(-1), heap = [];
  const push = (c, i) => {
    let k = heap.push([c, i]) - 1;
    while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= c) break; [heap[k], heap[p]] = [heap[p], heap[k]]; k = p; }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let k = 0; ;) {
        let m = k; const l = 2 * k + 1;
        for (const c of [l, l + 1]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c;
        if (m === k) break;
        [heap[k], heap[m]] = [heap[m], heap[k]]; k = m;
      }
    }
    return top;
  };
  for (const i of goals) { cost[i] = 0; push(0, i); }
  while (heap.length) {
    const [c, i] = pop();
    if (c > cost[i]) continue;
    const x = i % SIZE;
    for (const j of [x > 0 ? i - 1 : -1, x < SIZE - 1 ? i + 1 : -1, i - SIZE, i + SIZE]) {
      if (j < 0 || j >= N) continue;
      const nc = c + step[i];
      if (nc < cost[j]) { cost[j] = nc; next[j] = i; push(nc, j); }
    }
  }
  return { cost, next };
}
const base = (s) => Float64Array.from(s.map.tiles, (t) => TERRAIN[t] || 1);
let foeCache = null;
/** 敵が本陣へ向かう道 */
export function flowField(s) {
  if (foeCache?.s === s && foeCache.v === s.version && foeCache.m === s.map.version) return foeCache;
  const step = base(s), goals = [];
  for (const b of s.buildings) if (b.type !== 'honjin') step[b.z * SIZE + b.x] += b.type === 'moat' ? 8 : b.type === 'farm' ? 1 : b.hp / 30;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) goals.push((CENTER + dz) * SIZE + CENTER + dx);
  foeCache = { s, v: s.version, m: s.map.version, ...spread(step, goals) };
  return foeCache;
}
const PASS = { gate: 0, farm: 1, moat: 60 };
let own = { s: null, v: -1, m: -1, step: null, fields: new Map() };
function ownGrid(s) {
  if (own.s !== s || own.v !== s.version || own.m !== s.map.version) {
    const step = base(s);
    for (const b of s.buildings) {
      const r = b.type === 'honjin' ? 1 : 0;
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) step[(b.z + dz) * SIZE + b.x + dx] += PASS[b.type] ?? 60;
    }
    own = { s, v: s.version, m: s.map.version, step, fields: new Map() };
  }
  return own;
}
/** 味方が (gx, gz) へ向かう道。囲まれていても、乗りこえて動ける（重いだけ） */
export function fieldTo(s, gx, gz) {
  const g = ownGrid(s), key = gz * SIZE + gx;
  let f = g.fields.get(key);
  if (!f) {
    if (g.fields.size > 40) g.fields.clear();
    f = spread(g.step, [key]);
    g.fields.set(key, f);
  }
  return f;
}
const clear = (step, x0, z0, x1, z1) => {
  const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.3);
  for (let k = 1; k < n; k++) if (step[Math.round(z0 + ((z1 - z0) * k) / n) * SIZE + Math.round(x0 + ((x1 - x0) * k) / n)] > 30) return false;
  return true;
};
/** 目的地へ進む。着いたら true */
export function walk(o, x, z, step) {
  const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz);
  if (d <= step) { o.x = x; o.z = z; return true; }
  o.x += (dx / d) * step; o.z += (dz / d) * step;
  return false;
}
/** 味方が、建物をよけて進む */
export function advance(s, o, x, z, step) {
  const g = ownGrid(s), cx = Math.round(o.x), cz = Math.round(o.z);
  if (!inMap(cx, cz) || clear(g.step, o.x, o.z, x, z)) return walk(o, x, z, step);
  const gx = Math.min(SIZE - 1, Math.max(0, Math.round(x))), gz = Math.min(SIZE - 1, Math.max(0, Math.round(z)));
  const j = fieldTo(s, gx, gz).next[cz * SIZE + cx];
  if (j < 0) return walk(o, x, z, step);
  walk(o, j % SIZE, Math.floor(j / SIZE), step);
  return false;
}
