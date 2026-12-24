// ダーツの決まり（純ロジック）: 当たった所 → 点、301 の数え方、相手のねらい
import { DART, RINGS } from '../../world/fun/art.js';

export const BOARD = 0.226;   // 絵のはしまでの半径 m
/** (u, v) = 的のまん中から、右へ・上へ何 m か。戻り値 { n 点, base 数字, mul 倍, name } */
export function hitAt(u, v) {
  const r = Math.hypot(u, v) / BOARD; if (r < RINGS.bull) return { n: 50, base: 25, mul: 2, name: 'ブル！' }; if (r < RINGS.bull2) return { n: 25, base: 25, mul: 1, name: 'シングルブル' }; if (r > RINGS.d1) return { n: 0, base: 0, mul: 0, name: '外れ' };
  const a = Math.atan2(u, v), i = ((Math.round(a / (Math.PI / 10)) % 20) + 20) % 20, base = DART[i], mul = r > RINGS.t0 && r < RINGS.t1 ? 3 : r > RINGS.d0 ? 2 : 1; return { n: base * mul, base, mul, name: `${['', '', 'ダブル ', 'トリプル '][mul]}${base}` };
}
/** 数字 n の、輪 mul（1・2・3）のまん中の (u, v) */
export function spotOf(n, mul = 3) { if (n === 25) return [0, 0]; const a = (DART.indexOf(n) * Math.PI) / 10, r = (mul === 3 ? (RINGS.t0 + RINGS.t1) / 2 : mul === 2 ? (RINGS.d0 + RINGS.d1) / 2 : 0.6) * BOARD; return [Math.sin(a) * r, Math.cos(a) * r]; }
/** 301: 残り left から n 引く。1 投分。戻り値 { left, bust バースト, win } */
export function take301(left, h) { const q = left - h.n; return q === 0 ? { left: 0, win: true } : q < 0 ? { left, bust: true } : { left: q }; }
/** 相手がねらう所（301 は、残りに合わせる） */
export function aimFor(mode, left) { if (mode === 'up' || left > 60) return spotOf(20, 3); if (left === 50) return [0, 0]; if (left <= 20) return spotOf(left, 1); if (left % 3 === 0 && left / 3 <= 20) return spotOf(left / 3, 3); if (left % 2 === 0 && left / 2 <= 20) return spotOf(left / 2, 2); return spotOf(Math.min(20, left - 20 > 0 ? left - 20 : left), 1); }
export const spread = (skill, rnd = Math.random) => { const s = 0.012 + (1 - skill) * 0.04, a = rnd() * 6.2832, r = s * Math.sqrt(-2 * Math.log(1 - rnd() * 0.98)); return [Math.cos(a) * r, Math.sin(a) * r]; };
