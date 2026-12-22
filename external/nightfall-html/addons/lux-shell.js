// 豪華な家の「建物」（純ロジック）: 窓の穴を開けた外壁・床・天井・部屋の壁・戸口・幅木・廊下の飾り。
// 見た目の箱と、当たり判定の箱（材質 solid）を分ける。当たり判定は、外壁は窓も含めてふさぐ（落ちない）。
import { layoutOf, roomsOf, windowOf } from './lux-layout.js';
import { frame } from './lux-frame.js';
import { art, spots } from './lux-parts.js';

export const DOOR = 1.6, DOOR_H = 2.6, PART = 0.2;
// 外壁の見た目と厚み。band = 階のあいだの帯、frameM = 窓枠
export const STYLE = {
  tower: { ext: 'stone', t: 0.4, roof: 'concrete', band: 'stucco', bandOut: 0.45, floor: 'herring', hall: 'marble' },
  secure: { ext: 'stucco', t: 0.4, roof: 'dark', band: 'dark', bandOut: 0.3, floor: 'oak', hall: 'marble' },
  shelter: { ext: 'concrete', t: 0.8, roof: 'concrete', band: 'concrete', bandOut: 0, floor: 'oak', hall: 'marble' },
};
const FLOOR = { bath: 'marbleG', changing: 'marbleG', power: 'epoxy', food: 'epoxy', sauna: 'marbleG', hall: 'marble' };

/** 1 面の外壁。F = 壁の中心線の中央の床が原点で、+z が「外」。len = 長さ、holes = [{ c, w, y0, y1, frost, door, half }]（c = 中心、half = 玄関のすきまの半分）、H = 部屋の天井、fh = 階の高さ */
export function outerWall(F, len, holes, S, H, fh, lining = 'wallW') {
  const T = S.t, a = 0.07, hs = [...holes].sort((p, q) => p.c - q.c); let x = -len / 2;
  const solid = (x0, x1, y0, y1) => { if (x1 - x0 < 0.02 || y1 - y0 < 0.02) return; const c = (x0 + x1) / 2, w = x1 - x0; F.box(c, y0, a / 2, w, y1 - y0, T - a, S.ext); if (y0 < H) F.box(c, y0, -T / 2 + a / 2, w, Math.min(y1, H) - y0, a, lining); };
  for (const h of hs) {
    const x0 = h.c - h.w / 2, x1 = h.c + h.w / 2; solid(x, x0, 0, fh); solid(x0, x1, 0, h.y0); solid(x0, x1, h.y1, fh); if (x0 - x > 0.3) F.box((x + x0) / 2, 0, -T / 2 - 0.01, x0 - x, 0.12, 0.022, 'trim');
    const W = h.w, hh = h.y1 - h.y0, y = h.y0, n = Math.max(1, Math.round(W / 1.55)), f = 0.055, door = h.door ? h.half || 1.3 : 0;
    for (const s of [-1, 1]) F.box(h.c + s * (W / 2 - f / 2), y, 0, f, hh, 0.12, 'black'); F.box(h.c, h.y1 - f, 0, W, f, 0.12, 'black'); if (!door) F.box(h.c, y, 0, W, f, 0.12, 'black');
    for (let i = 1; i < n; i++) { const m = h.c - W / 2 + (i * W) / n; if (Math.abs(m - h.c) > door + 0.05) F.box(m, y, 0, 0.04, hh, 0.1, 'black'); }
    if (door) {   // 玄関: 中央はあけておき、左右と上だけガラス
      const g = Math.min(h.y1, DOOR_H); for (const s of [-1, 1]) { F.box(h.c + s * (door + 0.03), 0, 0, 0.07, hh, 0.14, 'black'); if (W / 2 - door > 0.2) F.box(h.c + s * ((W / 2 + door) / 2), y + f, 0, W / 2 - door - 0.06, hh - f * 2, 0.02, 'glass'); } if (h.y1 > g + 0.1) F.box(h.c, g, 0, door * 2 + 0.1, 0.07, 0.14, 'black').box(h.c, g + 0.07, 0, door * 2, h.y1 - g - 0.12, 0.02, 'glass');
    } else F.box(h.c, y + f, 0, W - f * 2, hh - f * 2, 0.02, h.frost ? 'sky' : 'glass');
    if (h.y0 > 0.3) F.box(h.c, h.y0 - 0.03, -T / 2 - 0.02, W + 0.1, 0.035, 0.16, 'marble');
    x = x1;
  }
  solid(x, len / 2, 0, fh); if (len / 2 - x > 0.3) F.box((x + len / 2) / 2, 0, -T / 2 - 0.01, len / 2 - x, 0.12, 0.022, 'trim');
}
/** 戸口の枠と、内側へ開いた 2 枚の戸。F = 戸口の中央の床、+z が廊下 */
function doorway(F, g, mat) {
  for (const s of [-1, 1]) F.box(s * (g / 2 + 0.035), 0, 0, 0.09, DOOR_H + 0.04, PART + 0.05, 'trim').box(s * (g / 2 + 0.02), 0, -0.47, 0.045, DOOR_H - 0.03, 0.72, mat).box(s * (g / 2 - 0.015), 0.98, -0.74, 0.03, 0.03, 0.12, 'brass');
  F.box(0, DOOR_H, 0, g + 0.16, 0.09, PART + 0.05, 'trim').box(0, 0.0, 0, g, 0.006, PART + 0.02, 'brass');
}
/** 建物ぜんぶ（家具以外）。T = home-tiers の段階 */
export function shell(B, t) {
  const id = t.id, L = layoutOf(id), S = STYLE[id], { w, d, fh, floors } = t, H = fh - 0.3, zb = -d / 2, zf = d / 2, total = floors * fh, b = B.box, rooms = roomsOf(id);
  const hide = (x, y, z, a, h, c) => b(x, y, z, a, h, c, 'solid', true);
  // 当たり判定: 外壁（玄関のすきま 2.6 m だけ空ける）
  hide(0, total / 2, zb, w, total, S.t); hide(-w / 2, total / 2, 0, S.t, total, d); hide(w / 2, total / 2, 0, S.t, total, d);
  for (const s of [-1, 1]) hide(s * (w / 4 + 0.65), total / 2, zf, w / 2 - 1.3, total, S.t); hide(0, (DOOR_H + total) / 2, zf, 2.6, total - DOOR_H, S.t);
  b(0, total + 0.15, 0, w + 1, 0.3, d + 1, S.roof);
  for (let f = 0; f < floors; f++) {
    const y0 = f * fh, rs = rooms.filter((r) => r.floor === f), hole = (r) => { const v = windowOf(id, r); return v && { ...v, c: (r.x0 + r.x1) / 2 }; };
    if (f) { hide(0, y0 - 0.15, 0, w, 0.3, d); b(0, y0 - 0.16, 0, w + S.bandOut * 2, 0.27, d + S.bandOut * 2, S.band); }
    // 外壁 4 面（北・南・西・東）。南北は部屋の窓、東西は廊下の突き当たりの窓
    const N = rs.filter((r) => r.inner === 's').map(hole).filter(Boolean), Z = rs.filter((r) => r.inner === 'n').map(hole).filter(Boolean), end = id === 'shelter' ? [] : [{ c: 0, w: 2.2, y0: 0.08, y1: 3.1 }];
    outerWall(frame(B, 0, y0, zb, 2), w, N.map((h) => ({ ...h, c: -h.c })), S, H, fh); outerWall(frame(B, 0, y0, zf, 0), w, Z, S, H, fh);
    outerWall(frame(B, -w / 2, y0, 0, 3), d, end, S, H, fh); outerWall(frame(B, w / 2, y0, 0, 1), d, f ? end : [], S, H, fh);
    // 床と天井: 部屋ごと + 廊下。壁のない広場は、廊下とつながった 1 枚の床
    const slab = (x0, x1, z0, z1, mat, up = 0) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0; b(cx, y0 + 0.012 + up, cz, W, 0.024, D, mat); b(cx, y0 + H - 0.01, cz, W, 0.02, D, 'ceil'); };
    const area = rs.find((r) => r.open && r.kind === 'lounge');
    slab(-w / 2, w / 2, -1.5, area ? zf : 1.5, area ? S.floor : id === 'shelter' ? 'epoxy' : S.hall);
    for (const r of rs) if (r !== area) slab(r.x0, r.x1, r.z0, r.z1, FLOOR[r.kind] || S.floor);
    // 部屋の壁と戸口
    L.floors[f].strips.forEach((s) => {
      const zi = s.inner === 's' ? s.z1 : s.z0, zc = (s.z0 + s.z1) / 2, D = s.z1 - s.z0, q = s.inner === 's' ? 0 : 2; let x = -w / 2;
      s.items.forEach(([kind, wd, o], i) => {
        const xa = x, xb = x + wd, c = (xa + xb) / 2, open = !!(o && o.open), g = open ? Math.max(DOOR, wd - 1.2) : DOOR; x = xb;
        if (i) { b(xa, y0 + H / 2, zc, PART, H, D, 'wallW', true); B.floor = f; for (const e of [-1, 1]) b(xa + e * (PART / 2 + 0.01), y0 + 0.06, zc, 0.022, 0.12, D - 0.3, 'trim'); B.floor = null; }
        for (const [p, k] of [[xa, c - g / 2], [c + g / 2, xb]]) if (k - p > 0.05) { b((p + k) / 2, y0 + H / 2, zi, k - p, H, PART, 'wallW', true); B.floor = f; for (const e of [-1, 1]) b((p + k) / 2, y0 + 0.06, zi + e * (PART / 2 + 0.01), k - p, 0.12, 0.022, 'trim'); B.floor = null; }
        b(c, y0 + (DOOR_H + H) / 2, zi, g, H - DOOR_H, PART, 'wallW', true); B.floor = f; if (!open) doorway(frame(B, c, y0, zi, q), g, kind === 'power' ? 'iron' : kind === 'sauna' ? 'plank' : 'walnut'); else b(c, y0 + 0.03, zi, g, 0.012, 0.05, 'brass'); B.floor = null;
      });
    });
    B.floor = f; corridor(B, id, t, f, y0, H, L, area); B.floor = null;
  }
}
function corridor(B, id, t, f, y0, H, L, area) {
  const F = frame(B, 0, y0, 0, 0, -1 - f), w = t.w; for (let x = -w / 2 + 1.6; x < w / 2 - 1; x += 3.1) F.box(x, H - 0.012, 0, 0.15, 0.02, 0.15, 'strip');
  if (!area) F.box(0, 0.024, 0, w - 2.4, 0.012, 1.5, id === 'shelter' ? 'rugG' : 'rugN');
  const N = L.floors[f].strips.find((s) => s.inner === 's'), W = frame(B, 0, y0, -1.5 + PART / 2, 0, -1 - f); let x = -w / 2;
  N.items.slice(0, -1).forEach(([, wd], i) => { x += wd; if (L.lift && Math.abs(x - L.lift.x) < 1.8) return; art(W, x, 1.35, 1.1, 0.8, i % 4 === 0 ? 0 : i % 4); if (i % 2 === 0) W.box(x, 2.35, 0.05, 0.5, 0.04, 0.09, 'brass').box(x, 2.335, 0.06, 0.44, 0.012, 0.05, 'strip'); });
  if (id === 'shelter') for (const s of [-1, 1]) F.put('plant', s * (w / 2 - 1.0), 0, 0); else F.put('plant', -w / 2 + 0.75, 0, -1.0, 0, 0.85);
  // エレベーター: 光る床・4 本の柱・天井のわく（ガラスの筒）
  if (L.lift) { const K = frame(B, L.lift.x, y0, L.lift.z, 0, -1 - f); K.box(0, 0.01, 0, 1.9, 0.08, 1.9, 'term').box(0, 0.03, 0, 1.66, 0.075, 1.66, 'steel').box(0, 2.62, 0, 2.0, 0.12, 2.0, 'steel').box(0, 2.6, 0, 1.6, 0.02, 1.6, 'ledW'); for (const s of [-1, 1]) for (const e of [-1, 1]) K.box(s * 0.95, 0, e * 0.95, 0.07, 2.64, 0.07, 'steel'); K.box(1.02, 1.05, 0.95, 0.03, 0.3, 0.14, 'black').box(1.038, 1.15, 0.95, 0.006, 0.1, 0.08, 'term'); }
}
