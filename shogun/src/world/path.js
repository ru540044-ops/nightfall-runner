// 本陣までの道のり（ダイクストラ）。壁や建物は「こわして通る」重いマス
import { SIZE, CENTER, FOREST, ROCK, RIVER } from './map.js';
const TERRAIN = { [FOREST]: 2, [ROCK]: 4, [RIVER]: 5 };
let cache = null;
export function flowField(s) {
  if (cache && cache.s === s && cache.v === s.version && cache.m === s.map.version) return cache;
  const n = SIZE * SIZE, cost = new Float64Array(n).fill(Infinity), next = new Int16Array(n).fill(-1), step = new Float64Array(n);
  for (let i = 0; i < n; i++) step[i] = TERRAIN[s.map.tiles[i]] || 1;
  for (const b of s.buildings) {
    if (b.type === 'honjin') continue;
    step[b.z * SIZE + b.x] += b.type === 'moat' ? 8 : b.type === 'farm' ? 1 : b.hp / 20;
  }
  const heap = [];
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
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const i = (CENTER + dz) * SIZE + CENTER + dx; cost[i] = 0; push(0, i); }
  while (heap.length) {
    const [c, i] = pop();
    if (c > cost[i]) continue;
    const x = i % SIZE;
    for (const j of [x > 0 ? i - 1 : -1, x < SIZE - 1 ? i + 1 : -1, i - SIZE, i + SIZE]) {
      if (j < 0 || j >= n) continue;
      const nc = c + step[i];
      if (nc < cost[j]) { cost[j] = nc; next[j] = i; push(nc, j); }
    }
  }
  cache = { s, v: s.version, m: s.map.version, cost, next };
  return cache;
}
