// 信号の時計（純ロジック）。どの交差点も、時刻だけから今の色が決まる。g 青・y 黄・a 右折の矢印・r 赤
const PLAN = [['g', 15], ['y', 3], ['a', 5], ['r', 2]], HALF_CYCLE = PLAN.reduce((s, p) => s + p[1], 0), WALK_ALL = 16;
const hash = (a, b) => (((a * 73856093) ^ (b * 19349663)) >>> 0) % 997;
const side = (t) => { let q = t; for (const [k, n] of PLAN) { if (q < n) return [k, q, n]; q -= n; } return ['r', 0, 1]; };
/** 交差点 (a, b) の t 秒での色。v 南北の車・h 東西の車・pv 南北に歩く人・ph 東西に歩く人（g 渡れる・f 点めつ・r 止まれ） */
export function signalState(a, b, t, scramble = false) {
  const cycle = HALF_CYCLE * 2 + (scramble ? WALK_ALL : 0), q = (t + (hash(a, b) / 997) * cycle) % cycle, red = { v: 'r', h: 'r', pv: 'r', ph: 'r' };
  if (q >= HALF_CYCLE * 2) { const p = q - HALF_CYCLE * 2, s = p < WALK_ALL - 6 ? 'g' : p < WALK_ALL - 2 ? 'f' : 'r'; return { ...red, pv: s, ph: s, all: s }; }
  const first = q < HALF_CYCLE, [k, at] = side(first ? q : q - HALF_CYCLE), walk = scramble ? 'r' : k === 'g' ? (at < 9.5 ? 'g' : at < 14 ? 'f' : 'r') : 'r'; return first ? { ...red, v: k, pv: walk } : { ...red, h: k, ph: walk };
}
export const CYCLE = HALF_CYCLE * 2;
