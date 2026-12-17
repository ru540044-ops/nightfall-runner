// カスタムマップの JSON 定義・検証（エディタとゲームで共有する純ロジック）
export const VERSION = 1;
export const LIMITS = { blocks: 400, uv: 24, spawns: 40, items: 60, extent: 1000 };
export const SPAWN_TYPES = ['walker', 'runner', 'crawler', 'armored', 'bloater', 'shadow'];
export const ITEM_TYPES = ['screw', 'bandage', 'medkit', 'uvcell'];
export const BLOCK_KINDS = ['roof', 'obstacle'];
export const STREET = -18;

export const emptyMap = () => ({ version: VERSION, name: '', blocks: [], uv: [], spawns: [], items: [] });

const num = (v, d, lo, hi) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n * 10) / 10)) : d; };
const E = LIMITS.extent;

// 検証＋正規化。壊れた要素は捨てて warnings に残す。ok=false は読めない JSON のとき
export function validate(input) {
  const warnings = [];
  let d = input;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return { ok: false, error: 'JSON として読めません', map: null, warnings }; } }
  if (!d || typeof d !== 'object' || Array.isArray(d)) return { ok: false, error: 'マップはオブジェクトである必要があります', map: null, warnings };
  const m = emptyMap(); m.name = typeof d.name === 'string' ? d.name.slice(0, 40) : '';
  const take = (key, max, fn) => {
    const src = Array.isArray(d[key]) ? d[key] : [];
    if (d[key] !== undefined && !Array.isArray(d[key])) warnings.push(`${key} は配列ではないので無視`);
    if (src.length > max) warnings.push(`${key} は ${max} 件まで（${src.length - max} 件を捨てました）`);
    for (const r of src.slice(0, max)) { const v = r && typeof r === 'object' ? fn(r) : null; v ? m[key].push(v) : warnings.push(`${key} の不正な要素を捨てました`); }
  };
  take('blocks', LIMITS.blocks, (r) => {
    if (!BLOCK_KINDS.includes(r.kind)) return null;
    const o = { kind: r.kind, x: num(r.x, 0, -E, E), z: num(r.z, 0, -E, E), w: num(r.w, 2, 0.5, 60), d: num(r.d, 2, 0.5, 60), top: num(r.top, 0, -40, 120) };
    if (r.kind === 'obstacle') o.h = num(r.h, 1.2, 0.3, 10);
    return o;
  });
  take('uv', LIMITS.uv, (r) => ({ x: num(r.x, 0, -E, E), z: num(r.z, 0, -E, E), y: num(r.y, 0, -40, 120), r: num(r.r, 6, 1.5, 30) }));
  take('spawns', LIMITS.spawns, (r) => (SPAWN_TYPES.includes(r.type) ? { type: r.type, x: num(r.x, 0, -E, E), z: num(r.z, 0, -E, E), y: num(r.y, 0, -40, 120) } : null));
  take('items', LIMITS.items, (r) => (ITEM_TYPES.includes(r.type) ? { type: r.type, x: num(r.x, 0, -E, E), z: num(r.z, 0, -E, E), y: num(r.y, 0, -40, 120) } : null));
  return { ok: true, map: m, warnings };
}

// 小さなサンプル（スタート屋上の先に足場・障害物・UV・湧き・アイテム）
export const SAMPLE = {
  version: VERSION, name: 'sample',
  blocks: [
    { kind: 'roof', x: 0, z: -4, w: 6, d: 6, top: 0 }, { kind: 'roof', x: 0, z: -14, w: 6, d: 6, top: 2 },
    { kind: 'roof', x: 0, z: -24, w: 8, d: 8, top: 4 }, { kind: 'obstacle', x: 1, z: -13, w: 1.6, d: 1.6, top: 3.2, h: 1.2 },
  ],
  uv: [{ x: 0, z: -24, y: 4, r: 5 }],
  spawns: [{ type: 'walker', x: -2, z: -14, y: 2 }, { type: 'runner', x: 1, z: -24, y: 4 }],
  items: [{ type: 'bandage', x: 0, z: -8, y: 0 }, { type: 'screw', x: 2, z: -24, y: 4 }, { type: 'medkit', x: -2, z: -24, y: 4 }],
};
