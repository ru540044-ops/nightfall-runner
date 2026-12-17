// マップエディタの状態とロジック（DOM 非依存・Node でテスト可能）。座標は m。x=右 / z=下（-z がゲームの前方）
import { validate, emptyMap, LIMITS, STREET } from '../addons/map-schema.js';

export const TOOLS = ['roof', 'obstacle', 'uv', 'spawn', 'item', 'erase'];
const snap = (v, c) => Math.round(v / c) * c;
const r1 = (v) => Math.round(v * 10) / 10;
const inRect = (b, x, z) => Math.abs(x - b.x) <= b.w / 2 && Math.abs(z - b.z) <= b.d / 2;
const near = (a, x, z, d) => Math.hypot(a.x - x, a.z - z) <= d;

export function createModel({ cell = 1, hist = 60 } = {}) {
  let map = emptyMap();
  const undoS = [], redoS = [];
  const snapshot = () => JSON.stringify(map);
  const restore = (s) => { map = JSON.parse(s); };
  // 変更を 1 操作として履歴に積む
  function commit(fn) {
    const before = snapshot(); const r = fn();
    if (snapshot() !== before) { undoS.push(before); if (undoS.length > hist) undoS.shift(); redoS.length = 0; }
    return r;
  }
  // その地点で立てる一番高い面（無ければ路地）
  function surfaceAt(x, z) {
    let y = STREET;
    for (const b of map.blocks) if (inRect(b, x, z) && b.top > y) y = b.top;
    return y;
  }
  function place(tool, rx, rz, p = {}) {
    const x = r1(snap(rx, cell)), z = r1(snap(rz, cell));
    return commit(() => {
      if (tool === 'roof' || tool === 'obstacle') {
        const w = p.w ?? 6, d = p.d ?? 6;
        const o = { kind: tool, x, z, w, d, top: p.top ?? 0 };
        if (tool === 'obstacle') o.h = p.h ?? 1.2;
        const i = map.blocks.findIndex((b) => b.kind === tool && b.x === x && b.z === z);
        if (i < 0 && map.blocks.length >= LIMITS.blocks) return { ok: false, reason: `ブロックは ${LIMITS.blocks} 件まで` };
        i >= 0 ? (map.blocks[i] = o) : map.blocks.push(o); return { ok: true };
      }
      const y = Number.isFinite(p.y) ? p.y : surfaceAt(x, z);
      if (tool === 'uv') {
        const i = map.uv.findIndex((u) => near(u, x, z, 0.5));
        const o = { x, z, y, r: p.r ?? 6 };
        if (i < 0 && map.uv.length >= LIMITS.uv) return { ok: false, reason: `UV ゾーンは ${LIMITS.uv} 件まで` };
        i >= 0 ? (map.uv[i] = o) : map.uv.push(o); return { ok: true };
      }
      const key = tool === 'spawn' ? 'spawns' : tool === 'item' ? 'items' : null;
      if (!key) return { ok: false, reason: '未知のツール' };
      const o = { type: p.type, x, z, y };
      const i = map[key].findIndex((a) => near(a, x, z, 0.5));
      if (i < 0 && map[key].length >= LIMITS[key]) return { ok: false, reason: `${key === 'spawns' ? '湧き位置' : 'アイテム'}は ${LIMITS[key]} 件まで` };
      i >= 0 ? (map[key][i] = o) : map[key].push(o); return { ok: true };
    });
  }
  // タップ地点にある一番手前の物を消す（アイテム→湧き→UV→障害物→屋上）
  function erase(rx, rz) {
    return commit(() => {
      const x = rx, z = rz;
      for (const [key, test] of [['items', (a) => near(a, x, z, 0.9)], ['spawns', (a) => near(a, x, z, 0.9)], ['uv', (a) => near(a, x, z, a.r)]]) {
        const i = map[key].findIndex(test); if (i >= 0) { map[key].splice(i, 1); return key; }
      }
      for (const kind of ['obstacle', 'roof']) {
        let best = -1;
        map.blocks.forEach((b, i) => { if (b.kind === kind && inRect(b, x, z) && (best < 0 || b.w * b.d < map.blocks[best].w * map.blocks[best].d)) best = i; });
        if (best >= 0) { map.blocks.splice(best, 1); return kind; }
      }
      return null;
    });
  }
  const clearAll = () => commit(() => { const n = map.name; map = emptyMap(); map.name = n; });
  function load(input) {
    const r = validate(input);
    if (!r.ok) return r;
    commit(() => { map = r.map; });
    return r;
  }
  const undo = () => { if (!undoS.length) return false; redoS.push(snapshot()); restore(undoS.pop()); return true; };
  const redo = () => { if (!redoS.length) return false; undoS.push(snapshot()); restore(redoS.pop()); return true; };
  return {
    place, erase, clearAll, load, undo, redo, surfaceAt,
    get map() { return map; },
    setName: (n) => { map.name = String(n).slice(0, 40); },
    counts: () => ({ blocks: map.blocks.length, uv: map.uv.length, spawns: map.spawns.length, items: map.items.length }),
    toJSON: (pretty = true) => JSON.stringify(map, null, pretty ? 1 : 0),
    canUndo: () => undoS.length > 0, canRedo: () => redoS.length > 0,
  };
}
