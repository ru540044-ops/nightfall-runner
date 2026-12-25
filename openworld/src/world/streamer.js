// 街の読み込み: 歩いた所の区画を Worker に頼み、できた物から画面に出し、離れた物は片づける
import { CHUNK_D, CHUNK_W } from './jp/grid.js';

const FAR = 4, TW = CHUNK_W * FAR, TD = CHUNK_D * FAR;
export function createStreamer({ scene, surface, leaves, scans, city = '', tier, onNear = () => {}, onDrop = () => {}, onFar = () => {}, onHorizon = () => {}, onMarks = () => {}, onMark = () => {}, onCover = () => {} }) {
  const count = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2)), workers = Array.from({ length: count }, () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })), near = new Map(), far = new Map(), asked = new Map(), idle = [...workers]; let land = '', queue = [], ex = 0, ez = 0;
  for (const w of workers) { w.postMessage({ scans, city }); w.onmessage = ({ data }) => { idle.push(w); asked.delete(data.job + data.key); if (data.error) { console.error('[街]', data.key, data.error); if (data.again && ONCE[data.job] && data.land === land) queue.push(ONCE[data.job]()); } else if (data.land === land) ({ near: addNear, far: addFar, horizon: onHorizon, marks: onMarks, mark: onMark })[data.job](data); pump(); }; w.onerror = (e) => console.error('[街] Worker', e.message); }
  /** 街ごとに 1 回だけの仕事: 地平線の景色・目印の遠くの形 */
  const ONCE = { horizon: () => ({ job: 'horizon', key: '', a: tier.sky, b: 0, d: 0 }), marks: () => ({ job: 'marks', key: '', a: 0, b: 0, d: 0 }) }, KEEP = new Set(['horizon', 'marks', 'mark']);
  const free = (m) => { if (m) { scene.remove(m); m.geometry.dispose(); } };
  /** 遠くと影では、小さい物を描かない */
  const trim = (m, g) => { const all = g.idx.length, main = g.main, big = g.big, x = g.wx, z = g.wz; { m.onBeforeRender = (r, s, cam) => { const e = cam.matrixWorld.elements; m.geometry.setDrawRange(0, Math.hypot(e[12] - x, e[14] - z) > 78 ? main : all); }; m.onBeforeShadow = () => m.geometry.setDrawRange(0, big); } return m; };
  function addNear(c) { const o = { ...c, solidMesh: null, leafMesh: null }; if (c.solid) scene.add((o.solidMesh = trim(surface.mesh(c.solid, c.solid.wx, c.solid.wz), c.solid))); if (c.leaf) scene.add((o.leafMesh = trim(leaves.mesh(c.leaf, c.leaf.wx, c.leaf.wz), c.leaf))); o.solid = o.leaf = null; near.set(c.key, o); onNear(o); hideFar(); }
  function addFar(f) { const o = { x: f.x, z: f.z, N: f.N, T: f.T, cuts: f.cuts, arts: f.arts, parts: [] }; if (f.solid) { const m = surface.mesh(f.solid, f.solid.wx, f.solid.wz); m.castShadow = false; scene.add(m); o.parts.push([m, 0]); } if (f.leaf) { const m = leaves.mesh(f.leaf, f.leaf.wx, f.leaf.wz); m.castShadow = false; scene.add(m); o.parts.push([m, 1]); } far.set(f.key, o); hideFar(); onFar(o); if (o.parts.length) onCover(o.N, o.T, true); }
  /** 近景がある区画を、遠景から消す */
  function hideFar() {
    for (const f of far.values()) {
      let any = false; const on = []; for (let i = 0; i < FAR; i++) for (let j = 0; j < FAR; j++) { const h = near.has(f.N * FAR + i + ',' + (f.T * FAR + j)); on.push(!h); any ||= h; }
      const k = on.join(''); if (f.k === k) continue; f.k = k;
      for (const [m, w] of f.parts) { const g = m.geometry, c = f.cuts[w]; g.clearGroups(); if (!any) { if (Array.isArray(m.material)) m.material = m.material[0]; continue; } if (!Array.isArray(m.material)) m.material = [m.material]; let s = -1, seen = 0; for (let i = 0; i <= 16; i++) { if (i < 16 && on[i]) { if (s < 0) s = i; } else if (s >= 0) { if (c[i] > c[s]) { g.addGroup(c[s], c[i] - c[s], 0); seen++; } s = -1; } } m.visible = seen > 0; }
    }
  }
  function pump() { while (idle.length && queue.length) { const q = queue.shift(), w = idle.pop(); asked.set(q.job + q.key, 1); w.postMessage({ land, job: q.job, a: q.a, b: q.b }); } }
  return {
    near, far,
    /** 遠くの区画の、大きな看板 */
    *signs() { for (const f of far.values()) for (const a of f.arts) if (!near.has(Math.floor(a[1] / CHUNK_W) + ',' + Math.floor(a[3] / CHUNK_D))) yield a; },
    get busy() { return queue.length + asked.size; },
    /** 目印の細かい形を頼む */
    mark(i) { const key = i + ',0'; if (asked.has('mark' + key) || queue.some((q) => q.job === 'mark' && q.key === key)) return; queue.unshift({ job: 'mark', key, a: i, b: 0, d: 0 }); pump(); },
    go(id, real = false) { land = id; for (const [k, o] of near) { free(o.solidMesh); free(o.leafMesh); onDrop(o); near.delete(k); } for (const [k, o] of far) { for (const [m] of o.parts) free(m); far.delete(k); } queue = id ? [ONCE.horizon(), ...(real ? [ONCE.marks()] : [])] : []; asked.clear(); },
    /** 目の位置に合わせて、作る区画と捨てる区画を決める */
    update(x, z) {
      ex = x; ez = z; const R = tier.near * CHUNK_W, want = []; const n0 = Math.floor(x / CHUNK_W), t0 = Math.floor(z / CHUNK_D), r = Math.ceil(tier.near) + 1;
      for (let i = n0 - r; i <= n0 + r; i++) for (let j = t0 - r; j <= t0 + r; j++) { const d = Math.hypot((i + 0.5) * CHUNK_W - x, (j + 0.5) * CHUNK_D - z), key = i + ',' + j; if (d < R && !near.has(key) && !asked.has('near' + key)) want.push({ job: 'near', key, a: i, b: j, d }); }
      const N0 = Math.floor(x / TW), T0 = Math.floor(z / TD), q = tier.far; for (let i = N0 - q; i <= N0 + q; i++) for (let j = T0 - q; j <= T0 + q; j++) { const key = i + ',' + j; if (!far.has(key) && !asked.has('far' + key)) want.push({ job: 'far', key, a: i, b: j, d: 60 + Math.hypot((i + 0.5) * TW - x, (j + 0.5) * TD - z) }); }
      queue = [...queue.filter((q) => KEEP.has(q.job)), ...want.sort((a, b) => a.d - b.d)]; pump();
      for (const [k, o] of near) if (Math.hypot(o.x - x, o.z - z) > R + 60) { free(o.solidMesh); free(o.leafMesh); near.delete(k); onDrop(o); hideFar(); }
      for (const [k, o] of far) if (Math.max(Math.abs(o.N - N0), Math.abs(o.T - T0)) > q + 1) { for (const [m] of o.parts) free(m); far.delete(k); onCover(o.N, o.T, false); }
    },
    dispose() { this.go(''); for (const w of workers) w.terminate(); },
  };
}
