// 区画 1 つ分の「部品の一覧」を、描くための頂点・当たり判定・灯りの表に変える（純ロジック。Worker の中で動く）
import { FLOOD, layerOf } from './jp/layers.js';
import { BEND } from './bend.js';
import { bendPack } from './bend-mesh.js';
import { createMesher } from './jp/mesh.js';
import { card } from './jp/trees.js';
import { CHUNK_D, CHUNK_W, chunkCenter } from './jp/grid.js';

const L = Object.fromEntries(['mikage', 'ishidatami', 'kusa', 'jari', 'road', 'roadold', 'concrete', 'stain', 'paint', 'pave', 'paver', 'metal', 'tile', 'granite', 'shikkui', 'gloss', 'glow', 'flat', 'window', 'lamp', 'neon', 'water', 'shop', 'boutique', 'clothes'].map((k) => [k, layerOf(k)]));
const lum = (c) => ((c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255, hash = (p) => Math.abs(Math.floor(p.x * 0.31 + p.z * 0.17 + p.c * 0.001)) % 7;
/** 箱の材質の名前と大きさ → 質感の番号 */
export function layerFor(p) {
  const m = p.m, s = [p.w, p.h, p.d].sort((a, b) => b - a);
  switch (m) {
    case 'plain': return s[1] < 0.9 || s[0] < 1.6 ? L.flat : p.h < 0.35 ? (lum(p.c) > 0.75 ? L.paint : L.concrete) : L.paint;
    case 'concrete': return p.h < 0.35 && p.y < 1 ? (p.h < 0.1 ? L.paver : L.concrete) : s[1] < 0.5 ? L.flat : hash(p) < 1 ? L.stain : L.concrete;
    case 'shikkui': return p.h > 7 ? [L.tile, L.tile, L.paint, L.shikkui, L.tile, L.paint, L.concrete][hash(p)] : L.shikkui;
    case 'metal': return s[1] > 1.1 ? L.metal : L.gloss;
    case 'street': return L.road; case 'glass': return L.window; case 'lit': return p.y < 4.2 ? L.shop : L.window; case 'boutique': return p.y < 4.2 ? L.boutique : L.window; case 'clothes': return p.y < 4.2 ? L.clothes : L.window; case 'beacon': return L.lamp; case 'neon': return L.neon; case 'red': return L.neon; case 'water': return L.water; case 'stone': return p.h < 0.3 ? L.ishidatami : L.mikage;
    default: { const k = layerOf(m); return k < 0 ? L.flat : k; }
  }
}
const FARKIND = new Set(['roof', 'gable', 'thatch', 'torii', 'slope', 'corner', 'tokyo', 'ugable', 'uhip', 'dome', 'jet', 'tank', 'bun', 'terra', 'rocky', 'bank', 'disc', 'yacht', 'column', 'bridge']), SMALL = new Set(['koma', 'glow', 'rope', 'bike', 'vend', 'hydrant', 'meter', 'mailbox', 'basket']), PLANT = new Set(['tree', 'bush', 'weed', 'hill']), GROUND = new Set(['jari', 'kusa', 'ishidatami']);
/** 遠くでは描かない、小さい物か */
const isSmall = (p) => p.t === 'weed' || (p.t === 'mesh' && (SMALL.has(p.kind) || (p.kind === 'scan' && p.o.id !== 'lampA'))) || (p.t === 'pipe' && p.r < 0.05) || (p.t === 'box' && Math.max(p.w, p.h, p.d) < 0.75);
const THIN = new Set(['glass', 'lit', 'boutique', 'clothes']);
/** 影を落とす大きさの物か（薄い板・細い線・壁に貼った窓は、影に出ても見えない） */
const castsShadow = (p) => { if (p.t === 'bush') return false; if (p.t === 'pipe') return p.r > 0.045; if (p.t !== 'box') return true; if (THIN.has(p.m) && Math.min(p.w, p.d) < 0.3) return false; const s = [p.w, p.h, p.d].sort((a, b) => b - a); return s[1] > 0.34 && s[2] > 0.05 && !(p.h < 0.16 && p.y < 0.3); };
const rankOf = (p) => (isSmall(p) ? 2 : castsShadow(p) ? 0 : 1);
/** 見えない面: 地面に敷いた板の横、壁に貼った窓のふち */
function skipOf(p) { if (p.r) return 0; if (p.h < 0.1 && p.y < 0.3) return 0b111011; if (!THIN.has(p.m)) return 0; return p.w <= 0.16 ? 0b111100 : p.d <= 0.16 ? 0b001111 : 0; }

/** list = 部品、shapes = 形の表、lit(p) = 夜にライトアップするか */
export function meshChunk(list, shapes, cx, cz, lit = null) {
  const M = createMesher(cx, cz), F = createMesher(cx, cz), put = (kind, x, y, z, o, yaw = 0) => { F.at(x, y, z, yaw); shapes[kind](M.at(x, y, z, yaw), o, F); }; let main = [0, 0], big = [0, 0];   // 並び順: 影を落とす物 → 影の要らない物 → 小さい物
  for (const rank of [0, 1, 2]) {
    if (rank === 1) big = [M.tris * 3, F.tris * 3]; if (rank === 2) main = [M.tris * 3, F.tris * 3];
    for (const p of list) {
      if (p.low || p.t === 'solid' || p.t === 'ladder' || p.kind === 'car' || p.kind === 'light' || rankOf(p) !== rank) continue; const up = p.t === 'tree' ? p.kind === 'sakura' : !!lit && !PLANT.has(p.t) && !(p.t === 'box' && (GROUND.has(p.m) || p.h < 0.3)); M.flood(up && p.t !== 'tree'); F.flood(up);
      if (p.t === 'mesh') put(p.kind, p.x, p.y, p.z, p.o, p.yaw || 0);
      else if (p.t === 'tree') { put('tree', p.x, p.y0 || 0, p.z, p); }
      else if (p.t === 'bush') put('bush', p.x, 0, p.z, p); else if (p.t === 'weed') put('weed', p.x, 0, p.z, p);
      else if (p.t === 'hill') put('hill', p.x, p.y, p.z, { ...p, seed: (p.x * 0.37 + p.z * 0.19) % 6.28 }, p.r ? p.r[1] : 0);
      else if (p.t === 'box' && p.m === 'stone' && p.r && p.w < 3) { const s = Math.abs(p.x * 1.7 + p.z * 0.9); put('rock', p.x, p.y - p.h * 0.55, p.z, { w: p.w * 1.1, h: p.h, d: p.d * 1.1, seed: s, c: p.c }, s % 6.28); }
      else if (p.t === 'box') M.at(p.x, p.y - p.h / 2, p.z).box(0, p.h / 2, 0, p.w, p.h, p.d, p.c, layerFor(p), p.r, p.k || null, skipOf(p));
      else if (p.t === 'pipe') M.at(p.x, 0, p.z).tube([p.a, p.b].map((q) => [q[0] - p.x, q[1], q[2] - p.z]), p.r, p.r > 0.5 ? 14 : p.r > 0.08 ? 8 : 5, p.c, p.m && p.m !== 'plain' ? layerFor({ ...p, w: p.r * 2, h: 2, d: p.r * 2, y: 1 }) : L.flat, { cap: p.r > 0.08 ? [1, 1] : [0, 0] });
    }
  }
  return { solid: pack(M, main[0], big[0]), leaf: pack(F, main[1], big[1]) };
}
/** 遠景用: 大きな箱と屋根と木の形だけ */
export function meshFar(list, shapes, cx, cz, M = createMesher(cx, cz), F = createMesher(cx, cz)) {
  for (const p of list) {
    if (p.low) continue;
    if (p.t === 'box') { const a = [p.w, p.h, p.d].sort((x, y) => y - x); if (a[0] * a[1] < (THIN.has(p.m) ? 3.5 : 16) || (p.h < 0.1 && p.m !== 'street' && a[1] < 5)) continue; M.at(p.x, p.y - p.h / 2, p.z).box(0, p.h / 2, 0, p.w, p.h, p.d, p.c, layerFor(p), p.r, null, skipOf(p)); }
    else if (p.t === 'mesh') { if (FARKIND.has(p.kind) || (p.kind === 'rock' && p.o.h > 7)) { F.at(p.x, p.y, p.z, p.yaw || 0); shapes[p.kind](M.at(p.x, p.y, p.z, p.yaw || 0), p.o, F); } }
    else if (p.t === 'hill') shapes.hill(M.at(p.x, p.y, p.z, p.r ? p.r[1] : 0), { ...p, seed: (p.x * 0.37 + p.z * 0.19) % 6.28 });
    else if (p.t === 'pipe') { if (p.r > 0.4) M.at(p.x, 0, p.z).tube([p.a, p.b].map((q) => [q[0] - p.x, q[1], q[2] - p.z]), p.r, 8, p.c, L.paint); }
    else if (p.t === 'tree') { const cell = { sakura: 1, maple: 2, ginkgo: 3, pine: 5, palm: 9 }[p.kind] ?? 0, h = p.h; F.at(p.x, p.y0 || 0, p.z); for (const a of [0.3, 1.87]) card(F, cell, [0, cell === 9 ? h * 0.52 : h * 0.62, 0], cell === 9 ? h * 0.7 : h * 0.95, cell === 9 ? h * 1.06 : h * 0.85, a + p.seed, 0, 0, [0, h * 0.3, 0], 0.8); }
  }
  return [M, F];
}
/** 頂点の束 → 渡せる形。ball = 全体を囲む球 */
export function pack(M, main = null, big = null) {
  if (!M.verts) return null; const g = M.done(), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < g.pos.length; i += 3) for (let k = 0; k < 3; k++) { const v = g.pos[i + k]; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; }
  g.ball = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2]; g.main = main ?? g.idx.length; g.big = big ?? g.main; return g;
}
const rgb = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
/** 地面を照らす灯り [x, z, r, g, b, 半径]… */
export function lightsOf(list, arts) {
  const out = [], add = (x, z, c, k, r) => out.push(x, z, c[0] * k, c[1] * k, c[2] * k, r), WARM = [1, 0.85, 0.62], COOL = [0.85, 0.95, 1];
  for (const p of list) {
    if (p.low) continue;
    if (p.t === 'mesh') { const C = Math.cos(p.yaw || 0), S = Math.sin(p.yaw || 0); if (p.kind === 'lamp') add(p.x + C * 1.4, p.z - S * 1.4, WARM, 1.1, p.o.h > 6.5 ? 19 : 12); else if (p.kind === 'scan' && p.o.id === 'lampA') add(p.x, p.z, WARM, 0.7, 7); else if (p.kind === 'vend') add(p.x + S * 0.9, p.z + C * 0.9, COOL, 0.6, 3.6); else if (p.kind === 'light') add(p.x, p.z, rgb(p.o.c), p.o.k, p.o.r); /* 形の無い灯り: 地面だけを照らす */ else if (p.kind === 'toro') add(p.x, p.z, WARM, 0.5, 3.4); }
    else if (p.t === 'box' && p.y < 9) { const big = Math.max(p.w, p.d); if (THIN.has(p.m) && p.m !== 'glass' && p.y < 3.4 && big > 1.2) add(p.x, p.z, rgb(p.c), 0.6, 3.6 + big * 0.55); else if (p.m === 'neon' || p.m === 'red') add(p.x, p.z, rgb(p.c), 0.5, 4 + big * 0.5); else if (p.m === 'beacon') add(p.x, p.z, WARM, 0.6, 6); }
  }
  for (const s of arts) if (s[2] < 11 && !s[7]) { const id = s[0], S = Math.sin(s[6]), C = Math.cos(s[6]); if (id === 'stop' || id === 'speed' || id === 'park' || id === 'menu' || id[0] === 's' && id[1] === 't') continue; const h = (id.charCodeAt(1) * 7 + (id.charCodeAt(2) || 3) * 5) % 5, c = [[1, 0.35, 0.3], [0.4, 0.75, 1], [1, 0.75, 0.4], [1, 0.45, 0.8], [0.6, 1, 0.8]][h], big = Math.max(s[4], s[5]); add(s[1] + S * 1.5, s[3] + C * 1.5, c, id.startsWith('screen') ? 0.8 : 0.42, 3 + big * 0.9); }
  return Float32Array.from(out);
}
export const solidsOf = (list) => { const s = list.filter((p) => p.t === 'solid'), o = new Float32Array(s.length * 6); s.forEach((p, i) => o.set([p.x, p.y, p.z, p.w, p.h, p.d], i * 6)); return o; };
/** 近景 1 区画。src = { chunk(n, t) → { list, arts }, shapes, lit(x, z) } */
export function nearChunk(src, n, t) { BEND.use(src.id); const c = src.chunk(n, t), [x, z] = chunkCenter(n, t), g = meshChunk(c.list, src.shapes, x, z, src.lit(x, z)); for (const k of ['solid', 'leaf']) if (g[k]) g[k] = bendPack(g[k], x, z, [g[k].big, g[k].main]); return { n, t, x, z, ...g, arts: c.arts, solids: solidsOf(c.list), lights: lightsOf(c.list, c.arts), marks: c.list.filter((p) => p.t === 'ladder' || (p.t === 'mesh' && (p.kind === 'vend' || p.kind === 'car' || p.kind === 'hoop'))).map((p) => ({ t: p.t, kind: p.kind, x: p.x, y: p.y || 0, z: p.z, yaw: p.yaw || 0, o: p.o, nx: p.nx, nz: p.nz, top: p.top })) }; }
/** 遠景 1 枚（4 × 4 区画） */
export const FAR = 4;
export function farTile(src, N, T) {
  BEND.use(src.id);
  const x = (N + 0.5) * FAR * CHUNK_W, z = (T + 0.5) * FAR * CHUNK_D, cuts = [[0], [0]]; const arts = []; let M, F;   // cuts = 区画ごとの番号の切れ目（近景に替わった区画だけ消せるように）
  for (let i = 0; i < FAR; i++) for (let j = 0; j < FAR; j++) { const c = src.chunk(N * FAR + i, T * FAR + j); for (const a of c.arts) if (a[4] * a[5] > 12) arts.push(a); [M, F] = meshFar(c.list, src.shapes, x, z, M, F); cuts[0].push(M.tris * 3); cuts[1].push(F.tris * 3); }
  const solid = bendPack(pack(M), x, z, cuts[0], true), leaf = bendPack(pack(F), x, z, cuts[1], true); return { N, T, x, z, solid, leaf, cuts: [solid?.cuts || cuts[0], leaf?.cuts || cuts[1]], arts };
}
export { FLOOD };
