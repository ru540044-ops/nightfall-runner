// 攻撃アニメの選び方と、位相ごとの動きの重み（純ロジック。ゲーム本体は触らない）
import { ANIMS } from './anim-data.js';
const ss = (x, a, b) => { if (x <= a) return 0; if (x >= b) return 1; const t = (x - a) / (b - a); return t * t * (3 - 2 * t); };   // three の smoothstep と同じ
// 元の武器の動きと同じ区切り: 構え 0〜.105 / 振り .105〜.24 / 戻し .265〜.51。.51 以降（待機）はゼロ
export function envelope(c) {
  const y = ss(c, 0, 0.105), d = ss(c, 0.105, 0.24), r = ss(c, 0.265, 0.51);
  return { wind: y * (1 - d), hit: d * (1 - r) };
}
export function offsetAt(a, c) {
  const e = envelope(c), pos = [0, 0, 0], rot = [0, 0, 0];
  for (let i = 0; i < 3; i++) { pos[i] = a.wind[i] * e.wind + a.hit[i] * e.hit + 0; rot[i] = a.wind[3 + i] * e.wind + a.hit[3 + i] * e.hit + 0; }
  return { pos, rot, cam: e.hit };
}
const at = (n, r) => Math.min(n - 1, Math.floor(r() * n));
const BASE = { overhead: 0, side: 15, thrust: 30, spin: 45, combo: 60, heavy: 75, rapid: 90, special: 105 };
const RECOIL = new Set(['gun', 'spray', 'saw', 'rocket']);
export const RAPID_COOL = 0.38, HEAVY_COOL = 0.9;
// o = { kind, combo(0〜3: 連続技の段), cool(武器の間隔・秒) } → 0〜119
export function pickAnim(o, r = Math.random) {
  const { kind = 'melee', combo = 0, cool = 0.6 } = o || {};
  if (RECOIL.has(kind)) return BASE.special + at(5, r);
  if (kind === 'throw') return BASE.special + 5 + at(5, r);
  if (kind === 'bow') return BASE.special + 10 + at(5, r);
  if (kind === 'sweep') return BASE.spin + at(15, r);
  if (cool <= RAPID_COOL) return BASE.rapid + at(15, r);
  if (cool >= HEAVY_COOL) return BASE.heavy + at(15, r);
  if (combo > 0) return BASE.combo + (Math.min(3, combo) - 1) * 5 + at(5, r);
  return at(45, r);
}
// 連続技の数え方: 前の振りから 1.1 秒以内なら段が進む。3 段のあとは最初に戻る
export function nextCombo(s, now, gap = 1.1) {
  const n = now - s.t <= gap ? (s.n >= 3 ? 0 : s.n + 1) : 0;
  return { n, t: now };
}
// 条件を変えて、たどり着ける動きの番号を数える（120 種すべてに届くことの確認用）
export function reachableIndexes() {
  const seen = new Set();
  for (const kind of ['melee', 'sweep', 'gun', 'throw', 'bow']) for (const combo of [0, 1, 2, 3]) for (const cool of [0.3, 0.6, 1.1]) for (let k = 0; k < 60; k++) seen.add(pickAnim({ kind, combo, cool }, () => k / 60));
  return seen;
}
export const animAt = (i) => ANIMS[Math.max(0, Math.min(ANIMS.length - 1, i | 0))];
