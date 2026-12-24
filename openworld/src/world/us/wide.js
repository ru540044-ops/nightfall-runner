// アメリカの外側（約 9.2 × 10 km）の設計（純ロジック）: 地区・建てる物・道の網。街区 (i, j) は 96 × 104 m。
// 北西 = 豪邸の丘、北 = 住宅街、北東 = 湖と松の森、東 = 砂漠の一本道 → カジノの街 → 西部の町 → 赤い岩の谷、南 = 二つ目の都心と住宅街、南東 = 農場。
export const WI0 = -15, WI1 = 81, WJ0 = -48, WJ1 = 47;        // 街区の範囲
export const CORE = { i0: -15, i1: 13, j0: -13, j1: 12 };     // 前からある街（ここの中は plan.js が決める）
const SHORE = -12, ROAD9 = 5;
export const inCore = (i, j) => i >= CORE.i0 && i <= CORE.i1 && j >= CORE.j0 && j <= CORE.j1;
export const inWide = (i, j) => i >= WI0 && i <= WI1 && j >= WJ0 && j <= WJ1;
const mix = (a, b, k = 0) => { let h = (Math.imul(a + 2203, 0x9e3779b1) ^ Math.imul(b + 1511, 0x85ebca6b) ^ Math.imul(k + 29, 0xc2b2ae35)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
export const pick = mix;
const box = (i, j, a, b, c, d) => i >= a && i <= b && j >= c && j <= d;
/** 湖の岸からの近さ: 1 = 岸、1 より小さいと水の中（決まりの座標） */
export const lakeR = (x, z) => { const u = (x - 2208) / 372, v = (z + 2912) / 412, a = Math.atan2(v, u); return Math.hypot(u, v) / (0.86 + 0.1 * Math.sin(a * 3 + 0.7) + 0.06 * Math.sin(a * 5 + 2)); };
export const LAKE_TOP = -0.62;
/** 湖の底と岸の高さ */
export function lakeY(x, z) { if (x < 1740 || x > 2680 || z < -3420 || z > -2400) return 0; const t = Math.max(0, Math.min(1, (1.06 - lakeR(x, z)) / 0.17)); return 0 - 2.7 * t * t * (3 - 2 * t); }
/** 湖に落ちた時に、もどる岸 [x, 高さ, z, 言葉] */
export const lakeOut = (x, z) => { const u = x - 2208 || 1, v = z + 2912 || 1, k = 1.1 / lakeR(2208 + u, -2912 + v); return [2208 + u * k, 0.3, -2912 + v * k, '湖に入りすぎました。岸へもどります。']; };
/** 場所の範囲 [i0, i1, j0, j1] */
export const LAKE = [18, 27, -33, -24], CASINO = [28, 31, -4, 3], VEGAS = [24, 36, -9, 8], HARBOR = [-9, -3, 20, 26], TOWN = [26, 29, 24, 27], GHOST = [41, 42, -1, 0], VIEW = [73, 74, -1, -1];
/** 外側の街区の雰囲気 */
export function outer(i, j) {
  if (i < SHORE) return 'sea'; if (i === SHORE) return 'beach'; if (i === WI1 || j === WJ0 || j === WJ1) return 'edge'; if (i === ROAD9) return 'freeway';
  if (j >= 43 || j <= -44) return i > 34 ? 'mesa' : 'pines';
  if (i <= 4) { if (j <= -34) return 'pines'; if (j < 0) return i <= -10 && j > -18 ? 'coast' : 'estate'; if (i <= -10) return 'coast'; return box(i, j, ...HARBOR) ? 'harbor' : 'suburb'; }
  if (i <= 13) return j <= -34 ? 'pines' : box(i, j, 6, 13, 13, 19) ? 'industry' : 'suburb';
  if (j <= -18 && i <= 34) return j < -36 ? 'pines' : i <= 16 && j >= -34 ? 'suburb' : 'pines';
  if (box(i, j, ...CASINO)) return 'casino'; if (box(i, j, ...VEGAS)) return 'vegas'; if (box(i, j, ...GHOST)) return 'ghost'; if (box(i, j, ...VIEW)) return 'view';
  if (j >= 11 && i <= 36) return box(i, j, ...TOWN) ? 'town' : 'farm';
  if (i <= 46) return 'desert'; return 'mesa';
}
/** 街区に建てる物 */
export function outerKind(i, j) {
  const q = outer(i, j), k = mix(i, j, 1), n = ((i * 3 + j * 5) % 8 + 8) % 8;
  if (q === 'suburb') return k < 0.035 ? 'church' : k < 0.09 ? 'playground' : k < 0.115 ? 'gas' : k < 0.135 ? 'mall' : k < 0.15 ? 'burger' : 'homes';
  if (q === 'coast') return k < 0.5 ? 'bungalow' : k < 0.78 ? 'surf' : 'hotel'; if (q === 'harbor') return k < 0.18 ? 'towers' : k < 0.66 ? 'highrise' : k < 0.76 ? 'garage' : k < 0.86 ? 'plaza' : 'walkup';
  if (q === 'industry') return k < 0.75 ? 'warehouse' : 'cars'; if (i === 33 && j === 0) return 'luna'; if (q === 'vegas') return Math.abs(j) < 2 && (i < 28 || i > 31) ? ['motel', 'gas', 'diner', 'mall', 'motel', 'burger', 'cars', 'motel'][n] : k < 0.08 ? 'mall' : k < 0.16 ? 'motel' : k < 0.2 ? 'playground' : 'homes';
  if (q === 'town') return i === 27 && j === 25 ? 'townhall' : i === 28 && j === 25 ? 'church' : ['diner', 'homes', 'gas', 'mainst', 'homes', 'mainst', 'homes', 'mainst'][n];
  if (q === 'desert') return i >= 16 && i <= 22 && j >= -9 && j <= -4 ? 'wind' : j === -1 && i % 9 === 0 ? 'route' : k < 0.05 ? 'trailers' : k < 0.12 ? 'rocks' : 'sand';
  if (q === 'farm') return k < 0.13 ? 'barn' : k < 0.3 ? 'orchard' : k < 0.5 ? 'pivot' : k < 0.6 ? 'cattle' : 'crops'; if (q === 'pines') return i >= 14 && j >= -36 && k < 0.07 ? 'camp' : 'pines'; return q === 'mesa' && i === 72 && j === -1 ? 'route' : q;
}
/** 道の幅を決める種類 */
const TOWNY = new Set(['suburb', 'estate', 'coast', 'vegas', 'town', 'harbor', 'casino', 'industry', 'freeway']), BIG = new Set(['harbor', 'casino', 'industry']), VOID = new Set(['sea', 'beach', 'edge']);
const AVE_V = new Set([-11, -6, 0, 3, 10, 30, 26]), AVE_H = new Set([-26, -18, -10, -4, 0, 5, 13, 23, 34]);
/** 田舎の一本道 [向き 1 = 南北・0 = 東西, 線, から, まで, 幅] */
const LONG = [[0, 0, 14, 72, 3], [1, 18, -33, 42, 2], [1, 36, -9, 42, 1], [0, -1, 72, 72, 1], [1, 72, -1, -1, 1], [1, 73, -1, -1, 1], [0, -33, 14, 27, 1], [0, -23, 14, 27, 1], [1, 28, -33, -10, 1], [0, 11, 14, 36, 2], [0, -14, 14, 28, 1], [1, 14, 0, 10, 1]];
const NI = WI1 - WI0 + 2, NJ = WJ1 - WJ0 + 2, at = (i, j) => (j - WJ0) * NI + i - WI0; let NET = null;
const level = (p, q, ave) => (VOID.has(p) || VOID.has(q) ? 0 : TOWNY.has(p) && TOWNY.has(q) ? (ave ? 3 : BIG.has(p) || BIG.has(q) || p === 'freeway' || q === 'freeway' ? 2 : 1) : p === 'farm' || q === 'farm' ? -1 : 0);
/** 道の網 { V, H }（街区の単位）。core = plan.js の { q(i, j) 雰囲気, zone(i, j), v(k, j), h(k, i) } */
export function buildNet(core) {
  if (NET) return NET; const V = new Uint8Array(NI * NJ), H = new Uint8Array(NI * NJ), q = (i, j) => (inCore(i, j) ? core.q(i, j) : core.zone(i, j) ? 'zone' : outer(i, j)), town = (t) => (t === 'zone' || t === 'downtown' || t === 'brick' || t === 'strip' ? 'suburb' : t); NET = { V, H };
  for (let j = WJ0 + 1; j < WJ1; j++) for (let i = WI0 + 1; i <= WI1; i++) {
    const p = q(i - 1, j), t = q(i, j), n = q(i, j - 1), same = (a, b, c, d) => { const z = core.zone(a, b); return z && z === core.zone(c, d); };
    if (inCore(i - 1, j) && inCore(i, j)) V[at(i, j)] = core.v(i, j); else if (p === 'beach') V[at(i, j)] = t === 'pines' ? 0 : 3; else if (!same(i - 1, j, i, j)) { const w = level(town(p), town(t), AVE_V.has(i)); V[at(i, j)] = w < 0 ? (i % 6 === 0 ? 1 : 0) : w; }
    if (inCore(i, j - 1) && inCore(i, j)) H[at(i, j)] = core.h(j, i); else if (!same(i, j - 1, i, j)) { const w = level(town(n), town(t), AVE_H.has(j)); H[at(i, j)] = w < 0 ? (j % 6 === 5 ? 1 : 0) : w; }
  }
  for (const [v, k, a, b, w] of LONG) for (let c = a; c <= b; c++) { const i = v ? k : c, j = v ? c : k, z = v ? core.zone(i - 1, j) && core.zone(i - 1, j) === core.zone(i, j) : core.zone(i, j - 1) && core.zone(i, j - 1) === core.zone(i, j); if (inCore(i, j) || z) continue; const e = v ? V : H; e[at(i, j)] = Math.max(e[at(i, j)], w); }
  // 高速の下: 両側に道がある所だけ、くぐれる
  for (let j = WJ0 + 1; j < WJ1; j++) if (!inCore(ROAD9, j) || !inCore(ROAD9, j - 1)) H[at(ROAD9, j)] = H[at(ROAD9 - 1, j)] && H[at(ROAD9 + 1, j)] ? Math.max(2, H[at(ROAD9 - 1, j)]) : 0;
  const inner = (i, j) => i > CORE.i0 && i < CORE.i1 && j > CORE.j0 && j <= CORE.j1, edges = (i, j) => [[V, at(i, j - 1), i, j - 1], [V, at(i, j), i, j + 1], [H, at(i - 1, j), i - 1, j], [H, at(i, j), i + 1, j]].filter(([e, k]) => e[k]);
  const trim = (i, j) => { while (!inner(i, j)) { const e = edges(i, j); if (e.length !== 1) return; const [t, k, x, y] = e[0]; t[k] = 0; i = x; j = y; } }; for (let j = WJ0 + 1; j <= WJ1; j++) for (let i = WI0 + 1; i <= WI1; i++) if (!inner(i, j)) trim(i, j);
  const seen = new Uint8Array(NI * NJ), todo = [0, 0]; seen[at(0, 0)] = 1; while (todo.length) { const j = todo.pop(), i = todo.pop(); for (const [, , x, y] of edges(i, j)) { const k = at(x, y); if (!seen[k]) { seen[k] = 1; todo.push(x, y); } } } NET.seen = seen;
  for (let j = WJ0 + 1; j <= WJ1; j++) for (let i = WI0 + 1; i <= WI1; i++) if (!inner(i, j) && !seen[at(i, j)]) V[at(i, j)] = H[at(i, j)] = 0; return NET;
}
/** 南北の道（街区 i の西側の線の、行 j）・東西の道（街区 j の北側の線の、列 i） */
export const netV = (i, j) => (NET && inWide(i, j) ? NET.V[at(i, j)] : 0), netH = (j, i) => (NET && inWide(i, j) ? NET.H[at(i, j)] : 0);
