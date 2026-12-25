// ブランドの店の建物（純ロジック）。T = 正面が手前（+z）の道具、W = 間口、D = 奥行き。看板の絵は art.js の q◯
import { FUN } from '../fun/sites.js';
import { funHouse } from '../fun/house.js';
import { CIVIC } from '../civic/sites.js';
import { civicHouse } from '../civic/house.js';
import { BRANDS } from './brands.js';

export const LOOK = {
  orca: { wall: 0xe9ebec, m: 'plain', trim: 0xc4c9cd, floors: 2, h: 5.2, lit: 0xf4f8ff, glass: 1 },
  aurelle: { wall: 0xd8c4a0, m: 'marble', trim: 0xc99a4a, floors: 4, h: 5, lit: 0xffdca8, awn: 0x3d2415 },
  helvion: { wall: 0xc9ccd0, m: 'granite', trim: 0xd8bf86, floors: 4, h: 4.8, lit: 0xffe6bc, awn: 0x14284a },
  celiane: { wall: 0x17171a, m: 'granite', trim: 0xf0eee8, floors: 4, h: 5, lit: 0xfff2dc },
  serra: { wall: 0xb99a7c, m: 'marble', trim: 0x5a1626, floors: 3, h: 4.8, lit: 0xffdcae, awn: 0x5a1626 },
  kinari: { wall: 0xece6d8, m: 'tile', trim: 0x2f4a7a, floors: 3, h: 4.2, lit: 0xfff4e0, glass: 0.6 },
  patto: { wall: 0xf2c417, m: 'plain', trim: 0x23272b, floors: 2, h: 4.2, lit: 0xf4f8ff, glass: 0.6 },
};
/** 1 階: 飾り窓と入口。w = 幅、f = 壁の面の z */
export function shopRow(T, id, w, f) {
  const L = LOOK[id], n = BRANDS[id].n, bays = Math.max(3, Math.round(w / 3.4) | 1), q = w / bays;
  for (let i = 0; i < bays; i++) {
    const x = -w / 2 + q * (i + 0.5), mid = i === (bays - 1) / 2; if (mid) { T.box(L.lit, x, 1.55, f + 0.03, q - 0.5, 3.1, 0.06, { m: BRANDS[id].wear ? 'clothes' : 'boutique' }); for (const s of [-1, 1]) T.box(L.trim, x + s * (q / 2 - 0.22), 1.6, f + 0.1, 0.16, 3.2, 0.24, {}).box(0xd8dcde, x + s * 0.14, 1.15, f + 0.14, 0.04, 0.9, 0.06, { m: 'chrome' }); T.box(L.trim, x, 3.18, f + 0.1, q - 0.3, 0.14, 0.24, {}).box(0x2a2c2e, x, 0.03, f + 0.9, q - 0.4, 0.05, 1.5, {}); continue; }
    T.box(L.lit, x, L.glass ? L.h / 2 : 1.95, f + 0.03, q - (L.glass ? 0.12 : 0.6), L.glass ? L.h - 0.7 : 2.9, 0.06, { m: BRANDS[id].wear ? 'clothes' : 'boutique' }); if (!L.glass) T.box(L.trim, x, 0.42, f + 0.08, q - 0.4, 0.14, 0.2, {}).box(L.trim, x, 3.46, f + 0.08, q - 0.4, 0.12, 0.2, {}); T.art('qp' + ((n + 0) % 7), x, 1.72, f + 0.09, 1.2, 1.6, 0);
    if (L.awn) T.box(L.awn, x, 3.55, f + 0.55, q - 0.35, 0.06, 1.05, { r: [0.42, 0, 0] }).box(L.awn, x, 3.2, f + 1.02, q - 0.35, 0.24, 0.03, {});
  }
}
export function flagship(T, W, D, id) {
  if (FUN[id]) return funHouse(T, W, D, id); if (CIVIC[id]) return civicHouse(T, W, D, id);
  const L = LOOK[id], n = BRANDS[id].n, w = W - 0.8, d = D - 1.8, f = d / 2 + 0.1, H = L.h + (L.floors - 1) * 3.7, lux = BRANDS[id].rank === 'lux', bays = Math.max(3, Math.round(w / 3.4) | 1), q = w / bays;
  T.block(L.wall, 0, 0, -0.2, w, H, d, { m: L.m }).box(L.trim, 0, H + 0.12, -0.2, w + 0.5, 0.24, d + 0.5, { m: lux ? 'mikage' : 'plain' }).box(0x4c4a47, 0, H + 0.26, -0.2, w - 0.4, 0.06, d - 0.4, { m: 'roadold' }).box(L.trim, 0, L.h - 0.2, f + 0.04, w + 0.1, 0.3, 0.3, {});
  shopRow(T, id, w, f);
  // 上の階の窓
  for (let k = 1; k < L.floors; k++) { const y = L.h + (k - 1) * 3.7; if (L.glass === 1) T.box(0xb8ccd4, 0, y + 1.85, f + 0.03, w - 0.3, 3.4, 0.06, { m: 'glass' }); else for (let i = 0; i < bays; i++) { const x = -w / 2 + q * (i + 0.5); T.box(0x33454f, x, y + 1.9, f + 0.02, q * 0.62, 2.5, 0.08, { m: 'glass' }).box(L.trim, x, y + 0.56, f + 0.08, q * 0.7, 0.1, 0.22, {}); if (lux) T.box(L.trim, x, y + 3.24, f + 0.06, q * 0.7, 0.14, 0.18, {}); } if (lux) for (let i = 0; i <= bays; i++) T.box(L.wall, -w / 2 + q * i, y + 1.85, f + 0.06, 0.4, 3.7, 0.24, { m: L.m }); }
  const sw = Math.min(w * 0.86, 8.4); if (L.glass === 1) T.art('qe' + n, 0, L.h + 1.9, f + 0.12, 2.5, 2.5, 0); T.art('qn' + n, 0, lux ? 4.28 : L.h - 0.55 + (L.glass === 1 ? -0.3 : 1.3), f + 0.24, lux ? Math.min(sw, 5.6) : sw * 0.66, (lux ? Math.min(sw, 5.6) : sw * 0.66) / 5, 0);
  T.box(L.trim, w / 2 - 0.3, L.h + 1.6, f + 0.72, 0.12, 1.5, 1.2, {}); for (const e of [-1, 1]) T.art('qe' + n, w / 2 - 0.3 + e * 0.075, L.h + 1.6, f + 0.72, 1.1, 1.1, (e * Math.PI) / 2);
  if (lux) for (const s of [-1, 1]) T.drum(0x2a2320, s * (q * 0.5 + 0.35), 0, f + 0.65, 0.3, 0.55, { m: 'plain' }).bushes(s * (q * 0.5 + 0.35), f + 0.65, 0.1, 0.1, 2, () => 0.55);
}
