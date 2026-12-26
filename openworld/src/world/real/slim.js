// 足もとがとても小さいのに背の高い建物を、本物らしい形に直す（純ロジック）。場所と足もとの形は変えない
//   9 m² 未満 = 電気の箱や物置（2.8 m まで）。25 m² 未満 = 細いビル（横幅の 3.4 倍まで）
import { TOWER } from './pylon.js';
import { area } from './poly.js';

/** 輪の、いちばん細い向きの幅（およそ） */
export function widthOf(r) { let l = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; l = Math.max(l, Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1])); } return Math.abs(area(r)) / Math.max(l, 0.1); }
export function slim(b) {
  if (b.parts || b.y0 > 1 || b.use === TOWER || b.legs || b.rings.length > 1) return b; const a = Math.abs(area(b.rings[0])); if (a >= 25 || b.h <= (a < 9 ? 3 : 7)) return b;
  const h = a < 9 ? 2.8 : Math.min(b.h, Math.max(5.4, widthOf(b.rings[0]) * 3.4)); return { ...b, h, low: Math.min(b.low, h), slim: a < 9 ? 1 : 2 };
}
