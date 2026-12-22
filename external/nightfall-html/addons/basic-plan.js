// 小・中・大の家（純ロジック）。外壁・間仕切り・玄関・ガレージの位置は前と同じで、見た目と家具だけを本物の家らしくする。
// 奥に部屋（寝室・台所と食堂・書斎・浴室）、手前（南）に玄関と居間。
import { WALL_T, tierOf } from './home-tiers.js';
import { bag, frame, roomFrame } from './lux-frame.js';
import { outerWall } from './lux-shell.js';
import { furnishRoom } from './lux-furnish.js';
import { furnishZone } from './lux-areas.js';
import { garage, hedge, tree, deck, garden } from './lux-yard.js';
import { THEMES, sofa, tvWall, bookcase, desk, curtains, rug, art, pendant, spots, floorLamp, nook } from './lux-parts.js';
import { billiard, barCounter, wineWall } from './lux-parts2.js';

const FRONT = 4.5, GAP = 1.1;   // 手前の居間の奥行・玄関のすきまの半分
// 奥の部屋（西から）。境目は間仕切りの位置と同じ。[種類, 左, 右]（w に対する割合）
const BACK = {
  s: [['bedroom', -1 / 2, -1 / 6], ['kitchen', -1 / 6, 1 / 2]],
  m: [['bedroom', -1 / 2, -1 / 4], ['kitchen', -1 / 4, 1 / 4], ['bath', 1 / 4, 1 / 2]],
  l: [['bedroom', -1 / 2, -1 / 3], ['kitchen', -1 / 3, 0], ['study', 0, 1 / 3], ['bath', 1 / 3, 1 / 2]],
};
export const partitions = (id) => BACK[id].slice(1).map((r) => r[1] * tierOf(id).w);
const LOOK = { s: { ext: 'stucco', floor: 'oak', clad: 'plank' }, m: { ext: 'stucco', floor: 'oak', clad: 'walnut' }, l: { ext: 'stone', floor: 'herring', clad: 'walnut' } };
const windowIn = (kind, w) => (kind === 'bath' ? { w: w - 2.4, y0: 1.3, y1: 2.6, frost: true } : { w: w - (w > 6 ? 2.2 : 1.7), y0: kind === 'kitchen' ? 0.95 : 0.4, y1: 2.8 });

const basicMade = {};
export function basicPlan(id) {
  if (basicMade[id]) return basicMade[id];
  const t = tierOf(id), { w, d, h } = t, B = bag(), b = B.box, S = { ...LOOK[id], t: WALL_T }, zf = d / 2, zb = -d / 2, zi = zf - FRONT, H = h - 0.02, y = 0.04, T = WALL_T / 2;
  const hide = (x, yc, z, a, hh, c) => b(x, yc, z, a, hh, c, 'solid', true);
  // 当たり判定の壁（前と同じ場所。玄関のすきま 2.2 m）
  hide(0, h / 2, zb, w, h, WALL_T); hide(-w / 2, h / 2, 0, WALL_T, h, d); hide(w / 2, h / 2, 0, WALL_T, h, d); for (const s of [-1, 1]) hide(s * (w / 4 + GAP / 2), h / 2, zf, w / 2 - GAP, h, WALL_T);
  const rooms = BACK[id].map(([kind, a, c]) => ({ kind, x0: a * w, x1: c * w, z0: zb, z1: zi, inner: 's', floor: 0 }));
  // 見える外壁と窓
  const front = { w: w / 2 - 3.2, y0: 0.4, y1: 2.8 }, fc = (2.1 + w / 2 - 1.1) / 2;
  outerWall(frame(B, 0, 0, zb, 2), w, rooms.map((r) => { const v = windowIn(r.kind, r.x1 - r.x0); return { ...v, c: -(r.x0 + r.x1) / 2 }; }), S, H, h);
  outerWall(frame(B, 0, 0, zf, 0), w, [{ ...front, c: -fc }, { c: 0, w: 3.2, y0: 0, y1: 2.9, door: true, half: GAP }, { ...front, c: fc }], S, H, h);
  outerWall(frame(B, -w / 2, 0, 0, 3), d, [], S, H, h); outerWall(frame(B, w / 2, 0, 0, 1), d, [], S, H, h);
  for (const x of partitions(id)) { b(x, h / 2, (zb + zi) / 2, 0.16, h - 0.02, zi - zb, 'wallW', true); b(x, h / 2, zi + 0.02, 0.2, h - 0.03, 0.05, 'trim'); }
  // 床・天井・屋根
  for (const r of rooms) b((r.x0 + r.x1) / 2, 0.02, (zb + zi) / 2, r.x1 - r.x0, 0.04, zi - zb, r.kind === 'bath' ? 'marbleG' : S.floor); b(0, 0.02, (zi + zf) / 2, w, 0.04, FRONT, S.floor); b(0, h - 0.01, 0, w - 0.1, 0.02, d - 0.1, 'ceil');
  outside(B, id, t, S); garage(B, t); deck(B, t); if (t.yard) garden(B, t); else terrace(B, t);
  // 家具（家の近くにいるときだけ描く）
  B.floor = 0; const at = (r, l, rr, i) => { const F = roomFrame(B, r, y, i); F.l = l; F.r = rr; F.far = T; F.inset = T; return F; };
  rooms.forEach((r, i) => {
    const l = i ? 0.08 : T, rr = i < rooms.length - 1 ? 0.08 : T, W = r.x1 - r.x0, win = windowIn(r.kind, W);
    if (r.kind === 'kitchen') { const m = r.x0 + W * 0.53, K = at({ ...r, x1: m }, l, 0, i), D = at({ ...r, x0: m }, 0, rr, i + 20); K.inset = l; furnishZone('kitchen', { ...K, d: Math.min(8.9, K.d) }, H, i, -1); furnishZone('dining', { ...D, d: Math.min(8.9, D.d) }, H, i, 0); if (D.d > 9) { sofa(D.at(D.w / 2 - 0.1, 0, 9.4, 3), 2.4, THEMES[1]); art(D.at(D.w / 2 - 0.08, 0, 9.4, 3), 0, 1.35, 1.6, 1.0, 0); } return; }
    if (r.kind === 'study') { const F = at(r, l, rr, i); F.inset = l; curtains(F.at(0, 0, T), win.w, 3.2, 'curtain'); furnishZone('study', { ...F, d: 6.4 }, H, i, 1); billiard(F.at(-0.5, 0, 9.3)); pendant(F, -0.5, H, 9.3, 1); art(F.at(W / 2 - 0.08, 0, 9.3, 3), 0, 1.3, 2, 1.1, 1); return; }
    furnishRoom(r.kind, at(r, l, rr, i), H, win, i);
  });
  living(B, id, w, zf, H, y, T, front, fc); B.floor = null;
  return (basicMade[id] = { boxes: B.boxes, items: B.items, tags: B.tags });
}
// 手前の居間: 西にテレビとソファ、東に本棚や酒場。まん中は玄関
function living(B, id, w, zf, H, y, T, win, fc) {
  const F = frame(B, 0, y, zf - T, 2, 50), W = w / 2, t = THEMES[id === 'm' ? 3 : 1], z = 2.05;   // F: 原点 = 玄関の内側、+z が奥（北）、+x が西
  for (const s of [-1, 1]) curtains(F.at(s * fc, 0, 0), win.w, Math.min(3.2, H - 0.1), 'curtain');
  const K = F.at(W - T, 0, z, 3), sx = W - Math.min(4.3, W - 2.6); tvWall(K, 2.8, 'walnut', 1.1); sofa(F.at(sx, 0, z, 1), 2.6, t); rug(F, sx + 1.7, z, 2.6, 3.0, t.rug); F.put('coffeeR', sx + 1.65, 0, z, 0, 0.85).put('plantS', sx + 1.65, 0.36, z, 0, 0.9); floorLamp(F, sx + 0.2, 0.5); pendant(F, sx + 1.6, H, z); F.put('plant', W - 0.65, 0, 0.75);
  const E = F.at(-W + T, 0, z, 1);
  if (id === 'l') { wineWall(E, 3.4); barCounter(E.at(0, 0, 1.75), 2.9); nook(F, -W + 7.4, z - 0.2); rug(F, -W + 7.4, z, 3.2, 2.6, 'rugN'); pendant(F, -W + 7.4, H, z); for (const x of [-0.9, 0.9]) pendant(E, x, H, 1.8, 0.8); if (W > 13) { sofa(F.at(3.4, 0, 0.75), 2.2, THEMES[3]); } }
  else { bookcase(E, 3.0, 2.4, 'walnut', 4); nook(F, -W + 2.3, z - 0.2, 0.2); rug(F, -W + 2.3, z, 2.8, 2.4, 'rugT'); pendant(F, -W + 2.3, H, z); if (id === 'm') { desk(F.at(-3.4, 0, 0.55, 2), 1.5, 'oakv'); F.put('plant', -4.9, 0, 0.6, 1); } }
  F.box(0, 0, 0.75, 1.6, 0.015, 0.95, 'rugG'); spots(F, H, [[0, 1.2], [0, 3.2], [2.2, 3.6], [-2.2, 3.6]]);
}
// 外まわり: 平らな屋根と軒・木の外壁・玄関のひさし・植え込み
function outside(B, id, t, S) {
  const b = B.box, { w, d, h } = t, zf = d / 2, zb = -d / 2, F = frame(B, 0, 0, zf, 0, 60);
  b(0, h + 0.14, 0, w + 1.2, 0.26, d + 1.2, 'dark'); b(0, h + 0.3, 0, w + 0.8, 0.08, d + 0.8, 'concrete'); b(0, h - 0.0, 0, w + 1.1, 0.02, d + 1.1, 'plank'); b(-w / 4, h + 0.9, zb + 2, 0.9, 1.3, 0.9, S.ext); b(-w / 4, h + 1.6, zb + 2, 1.05, 0.1, 1.05, 'dark'); b(w / 5, h + 0.62, zb + 2.4, 1.1, 0.6, 0.8, 'steel');
  for (const s of [-1, 1]) { F.box(s * 1.85, 0, T0, 0.42, h - 0.05, 0.04, S.clad).box(s * 1.85, 1.75, T0 + 0.05, 0.12, 0.34, 0.12, 'lampW').box(s * 1.85, 1.71, T0 + 0.04, 0.16, 0.42, 0.05, 'black').box(s * 2.6, 0, 0.85, 0.7, 0.5, 0.7, 'stucco').put('hedge', s * 2.6, 0.42, 0.85, 0, 0.85); hedge(frame(B, s * (w / 4 + 1.6), 0, zf + 0.6, 0, 61), 0, 0, Math.floor((w / 2 - 3.6) / 0.92)); }
  F.box(0, 2.98, 1.0, 4.6, 0.16, 1.9, 'dark').box(0, 2.965, 1.0, 4.4, 0.012, 1.7, 'plank').box(0, 0, 1.3, 3.0, 0.03, 2.3, 'paver'); for (const x of [-1.4, 0, 1.4]) F.box(x, 2.945, 1.0, 0.14, 0.03, 0.14, 'lampW');
  const L = frame(B, -w / 2, 0, 0, 3, 62); L.box(0, 0.1, T0, d * 0.42, h - 0.2, 0.04, S.clad); for (let i = -9; i <= 9; i++) if (Math.abs(i * 0.24) < d * 0.2) L.box(i * 0.24, 0.1, T0 + 0.03, 0.012, h - 0.2, 0.02, 'black');
  if (id === 'l') { for (const x of [-w / 2, w / 2]) b(x, h + 0.75, 0, 0.04, 0.85, d, 'glass'); b(0, h + 0.75, zf, w, 0.85, 0.04, 'glass'); for (const x of [-w / 2, w / 2]) b(x, h + 1.2, 0, 0.07, 0.05, d, 'steel'); b(0, h + 1.2, zf, w, 0.05, 0.07, 'steel'); }   // 屋上のテラス
}
// 小・中の家の横のテラス（芝生・木・寝いす）
function terrace(B, t) {
  const F = frame(B, -t.w / 2 - 3.1, 0, 0, 0, 63), D = t.d; F.box(0, 0, 0, 3.6, 0.05, D, 'grass'); for (const s of [-1, 1]) F.box(s * 1.8, 0, 0, 0.1, 0.07, D, 'steel').box(0, 0, (s * D) / 2, 3.7, 0.07, 0.1, 'steel');
  tree(F, 0.6, -D / 2 + 1.2, 0.9); tree(F, -0.5, D / 2 - 1.1, 0.75); F.put('lounger', -0.3, 0.05, -0.9, 1.2).put('lounger', -0.3, 0.05, 1.0, 1.9).put('side', 0.1, 0.05, 0.05).put('fern', 0.9, 0.05, D / 2 - 1.6, 1, 0.6).put('planter', 1.2, 0.05, 0.4, Math.PI / 2, 0.9);
}
const T0 = WALL_T / 2 + 0.02;
