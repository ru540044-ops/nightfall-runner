// 本物の街の、詰めたデータを読む（純ロジック）。書く方は tools/city/pack.py（並びを変える時は両方直す）
// 1 ファイル = 10 × 10 区画（480 × 520 m）。数は短い書き方、点は前の点との差（1/8 m きざみ）
export const CELL = 10, Q = 8;
export const GROUND = ['', 'water', 'road', 'walk', 'rail', 'court', 'grass', 'wood', 'plaza', 'gravel', 'sand', 'lot'];
export const PAINT = ['', 'solid', 'dash', 'double', 'edge', 'stop', 'zebra'];
export const DECK = ['', 'road', 'rail', 'foot'];
export const THING = ['', 'tree', 'lamp', 'signal', 'vend', 'busstop', 'bench', 'hydrant', 'post', 'pole', 'bin', 'bike', 'bollard', 'wood', 'subway'];

/** bytes（伸ばした後）→ 100 区画の配列。ox, oz = マスの北西の角 [m]
 *  区画 = { g: [[種類, 輪…]], b: [建物], p: [[種類, 幅, 点]], d: [[種類, 幅, 高架の格, 点, 高さ]], t: [[種類, x, z, 向き, 大]] }。輪 = [x, z, x, z …] */
export function readCell(b, ox, oz) {
  let i = 0, x = 0, z = 0; const u = () => { let v = 0, s = 1, c; do { c = b[i++]; v += (c & 127) * s; s *= 128; } while (c > 127); return v; }, sg = () => { const v = u(); return v & 1 ? -(v + 1) / 2 : v / 2; };
  const pt = (o) => { x += sg(); z += sg(); o.push(ox + x / Q, oz + z / Q); return o; }, ring = () => { const n = u(), o = []; for (let k = 0; k < n; k++) pt(o); return o; }, many = (f) => { const n = u(), o = []; for (let k = 0; k < n; k++) o.push(f()); return o; };
  const house = () => {
    const f = u(), h = { use: f & 15, piece: !!(f & 64), low: u() / 4, h: u() / 4, y0: 0, front: 0, near: 0, rings: null, parts: null }; if (f & 32) h.y0 = u() / 4; const q = u(); h.front = (q >> 2) - 1; h.near = q & 3; h.rings = many(ring);
    if (f & 16) h.parts = many(() => { const v = u(), top = v >> 1, r = ring(); if (v & 1) return { r, h: top / 4 }; const hs = [top / 4]; let a = top; for (let k = 1; k < r.length / 2; k++) hs.push((a += sg()) / 4); return { r, h: Math.max(...hs), hs }; });
    return h;
  };
  const chunk = () => ({ g: many(() => { const k = u(); return [GROUND[k], ...many(ring)]; }), b: many(house), p: many(() => { const k = u(), w = u() / 20; return [PAINT[k], w, ring()]; }), d: many(() => { const k = u(), w = u() / 10, r = ring(); let v = 0; const hs = []; for (let n = 0; n < r.length / 2; n++) hs.push((v += sg()) / 10); return [DECK[k & 3], w, k >> 2, r, hs]; }), t: many(() => { const k = u(), p = pt([]); return [THING[k >> 1], p[0], p[1], (u() / 64) * 6.283185, k & 1]; }) });
  const out = []; for (let k = 0; k < CELL * CELL; k++) out.push(chunk()); out.end = i; return out;
}
