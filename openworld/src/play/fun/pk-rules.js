// PK の決まり（純ロジック）: 向き → 高さ の順に止めて、ける。球の飛び方・キーパーの飛ぶ所・入ったかどうか
export const SHOTS = 5, FAR = 11, HALF = 3.66, BAR = 2.44, BALL = 0.11, SWING = 0.26;   // SWING = ふり始めてから、球に当たるまで
/** ねらい: 行ったり来たりする印。横 -4.3..4.3 m */
export const aimAt = (t, shot = 0) => Math.sin(t * (2.1 + shot * 0.28)) * 4.3;
/** 強さ（高さ）: 0..1。0.92 をこえると、上へ外れる */
export const powerAt = (t, shot = 0) => { const u = (t * (0.95 + shot * 0.1)) % 2; return u > 1 ? 2 - u : u; };
/** ける。x = ねらった横、k = 強さ → { x, y ゴールの線での高さ, T 着くまでの秒, v } */
export function kick(x, k) { const v = 17 + k * 10, T = FAR / v; return { x, y: k > 0.92 ? BAR + 0.15 + (k - 0.92) * 9 : BALL + Math.max(0, k - 0.18) * 3.0, T, v }; }
/** 球の場所（ける所から）。t 秒後 [横, 高さ, 前] */
export function ballAt(q, t, out) { const u = t / q.T, g = 4.9; out[0] = q.x * u; out[1] = Math.max(BALL, BALL + ((q.y - BALL) / q.T + g * q.T) * t - g * t * t); out[2] = FAR * u; return out; }
/** キーパーの飛ぶ所（横 m）。shot が進むほど、読まれやすい。たまに、まん中に残る */
export function guess(q, shot, rnd = Math.random) { const read = 0.28 + shot * 0.045, r = rnd(); if (r < read) return Math.max(-2.7, Math.min(2.7, q.x + (rnd() - 0.5) * 1.0)); if (r > 0.9) return 0; return (rnd() < 0.5 ? -1 : 1) * (1.3 + rnd() * 1.3); }
/** 着いた時の結果: 'goal' | 'save' | 'post' | 'wide' | 'over' */
export function judge(q, gx) {
  const a = Math.abs(q.x); if (Math.abs(a - HALF) < 0.15 && q.y < BAR + 0.1) return 'post'; if (a > HALF) return 'wide'; if (Math.abs(q.y - BAR) < 0.1) return 'post'; if (q.y > BAR) return 'over';
  const d = Math.abs(q.x - gx), hi = q.y > 1.75 ? 0.45 : q.y < 0.35 ? 0.15 : 0; return d < 0.82 - hi && q.v < 30 ? 'save' : 'goal';
}
export const SAY = { goal: 'ゴール！！', save: 'キーパーが止めた！', post: 'ポスト…！', wide: '外れた…', over: '上へ外れた…' };
/** けった後の、球の動き（1 こま）。B = { x, y, z, vx, vy, vz }、北向き = -z */
export function after(B, r, dt) { B.vy -= 9.8 * dt; B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt; if (B.y < BALL) { B.y = BALL; B.vy = Math.abs(B.vy) > 0.8 ? -B.vy * 0.45 : 0; B.vx *= 0.9; B.vz *= 0.9; } if (r === 'goal' && B.z < -FAR - 1.7) { B.z = -FAR - 1.7; B.vz *= -0.08; B.vx *= 0.3; } return B; }
