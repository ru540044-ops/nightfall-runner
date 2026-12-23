// 太鼓ゲームの譜面と採点（純ロジック）。kind: 0 = どん（まん中・赤）、1 = かっ（ふち・青）
import { rng } from '../audio/tunes.js';

export const LEVELS = [{ id: 'easy', name: 'やさしい', step: 4, fill: 0.72, bars: 10 }, { id: 'norm', name: 'ふつう', step: 2, fill: 0.62, bars: 12 }, { id: 'hard', name: 'むずかしい', step: 2, fill: 0.9, bars: 14, fast: 1 }];
/** 譜面 [{ t 秒, kind }]。bpm の拍にぴったり合う */
export function chartOf(level, bpm, seed) { const L = LEVELS.find((q) => q.id === level), r = rng(seed * 31 + 5), s = 60 / bpm / 4, out = []; for (let b = 1; b < L.bars; b++) { const p = []; for (let i = 0; i < 16; i += L.step) if (i % 8 === 0 || r() < L.fill * (i % 4 === 0 ? 1 : 0.62)) p.push([i, i % 8 === 4 ? 1 : r() < 0.28 ? 1 : 0]); if (L.fast && b % 4 === 3) for (const i of [13, 15]) p.push([i, 0]); p.sort((x, y) => x[0] - y[0]); for (const [i, k] of p) out.push({ t: (b * 16 + i) * s, kind: k }); } return out; }
/** 採点。ずれ 0.055 秒まで「良」、0.12 秒まで「可」 */
export function createJudge(notes) {
  const S = { i: 0, combo: 0, best: 0, good: 0, ok: 0, miss: 0, last: '', notes: notes.map((n) => ({ ...n, hit: 0 })), get done() { return S.i >= S.notes.length; }, get score() { return Math.round(((S.good + S.ok * 0.5) / Math.max(1, S.notes.length)) * 100); },
    step(t) { let n = 0; while (S.i < S.notes.length && (S.notes[S.i].hit || t > S.notes[S.i].t + 0.12)) { if (!S.notes[S.i].hit) { S.miss++; S.combo = 0; S.last = '不可'; n++; } S.i++; } return n; },
    tap(t, kind) { for (let i = S.i; i < S.notes.length; i++) { const q = S.notes[i], d = Math.abs(q.t - t); if (q.t - t > 0.12) break; if (q.hit || q.kind !== kind || d > 0.12) continue; q.hit = 1; S.combo++; S.best = Math.max(S.best, S.combo); if (d <= 0.055) { S.good++; return (S.last = '良'); } S.ok++; return (S.last = '可'); } return ''; } };
  return S;
}
export const rankOf = (s) => (s >= 95 ? 'S' : s >= 80 ? 'A' : s >= 60 ? 'B' : 'C');
