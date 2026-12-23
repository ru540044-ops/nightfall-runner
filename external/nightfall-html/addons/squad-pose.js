// 兵隊の構え（three に依存しない純ロジック）。手を置きたい場所から、肩とひじの曲げ方を逆算する。
// 体の座標: +z = 前、+y = 上、右手 = -x。角度は limb-shader.js の ACTOR_RIG と同じ向き（x 回転のマイナス = 前へ上げる）。
const clamp1 = (v) => Math.max(-1, Math.min(1, v)), cut = (v, a, b) => Math.max(a, Math.min(b, v));
const rotX = ([x, y, z], a) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const rotY = ([x, y, z], a) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** 腕 arm = { S: 肩, E: ひじ, H: 手のひら }（何も曲げていない時）を、手が T に来るように曲げる → [肩 x, ひじ, 肩 y] */
export function solveArm(arm, T) {
  const a = minus(arm.E, arm.S), b = minus(arm.H, arm.E), t = minus(T, arm.S), la = Math.hypot(...a), lb = Math.hypot(...b), d = Math.min(Math.hypot(...t), (la + lb) * 0.995);
  const p = a[1] * b[1] + a[2] * b[2], q = a[2] * b[1] - a[1] * b[2], m = (d * d - la * la - lb * lb) / 2 - a[0] * b[0], e = Math.atan2(q, p) - Math.acos(clamp1(m / Math.hypot(p, q)));
  const h = plus(a, rotX(b, e)), r = Math.hypot(h[1], h[2]), k = d / (Math.hypot(...t) || 1), x = Math.acos(clamp1((t[1] * k) / r)) - Math.atan2(h[2], h[1]), g = rotX(h, x);
  return [x, e, Math.atan2(t[0], t[2]) - Math.atan2(g[0], g[2])];
}
/** solveArm の答えで曲げた時の、点 P（腕に固定された物）の位置 */
export function bendArm(arm, [x, e, y], P = arm.H) { return plus(arm.S, rotY(rotX(plus(rotX(minus(P, arm.E), e), minus(arm.E, arm.S)), x), y)); }
/** 右手に持った武器の、手から d だけ先の点。th = 武器の傾き（0 = 真上、π/2 = 前） */
export const alongWeapon = (hand, th, yaw, d) => plus(hand, rotY([0, Math.cos(th) * d, Math.sin(th) * d], yaw));

// 構えの表。R / L = 肩から見た手の場所、th = 武器の傾き、on = 左手が武器を持つ場所（手からの距離）、lean = 前かがみ、draw = 弓を引く長さ、yaw = 武器を左へ向ける角度
const P = (R, th, L, o = {}) => ({ R, th, L, on: 0, lean: 0, draw: 0, yaw: 0, ...o });
export const POSES = {
  sword: { idle: P([-0.05, -0.27, 0.29], -0.3, [0.04, -0.3, 0.33]), walk: P([-0.07, -0.36, 0.24], 0.55, [0.02, -0.28, 0.35], { lean: 0.08 }), ready: P([-0.06, -0.12, 0.36], 0.1, [-0.1, -0.2, 0.42], { lean: 0.06 }), wind: P([-0.06, 0.22, 0.14], -0.95, [-0.08, -0.18, 0.4], { lean: -0.05 }), hit: P([0.14, -0.24, 0.44], 2.1, [0.05, -0.28, 0.32], { lean: 0.24 }) },
  spear: { idle: P([-0.1, -0.14, 0.32], 0.02, [0.03, -0.5, 0.14]), walk: P([-0.08, -0.26, 0.28], 0.3, [0.02, -0.46, 0.2], { lean: 0.08 }), ready: P([-0.02, -0.32, 0.02], 1.5, null, { on: 0.38, lean: 0.1, yaw: 0.14 }), wind: P([-0.02, -0.28, -0.05], 1.52, null, { on: 0.42, lean: 0, yaw: 0.14 }), hit: P([0.04, -0.2, 0.3], 1.54, null, { on: 0.15, lean: 0.26, yaw: 0.06 }) },
  bow: { idle: P([-0.03, -0.5, 0.14], 0.5, [0.06, -0.4, 0.24]), walk: P([-0.03, -0.42, 0.22], 0.7, [0.05, -0.36, 0.26], { lean: 0.08 }), ready: P(null, 0, [-0.29, 0.0, 0.5], { draw: 0.04 }), wind: P(null, 0, [-0.29, 0.05, 0.5], { draw: 0.34, lean: -0.03 }), hit: P([-0.1, 0.06, 0.05], 0, [-0.29, 0.05, 0.5]) },
  gun: { idle: P([0.02, -0.36, 0.2], 0.7, null, { on: 0.36 }), walk: P([0.02, -0.34, 0.2], 0.55, null, { on: 0.36, lean: 0.1 }), ready: P([0.05, -0.05, 0.23], 1.55, null, { on: 0.33, lean: 0.05 }), wind: P([0.05, -0.03, 0.23], 1.57, null, { on: 0.33, lean: 0.06 }), hit: P([0.05, 0.0, 0.14], 1.38, null, { on: 0.36, lean: -0.1 }) },
};
export const STRING = 0.17;   // 弓: 握りから弦まで
/** 今の構えの名前。v = ゲームの兵（swing = 攻撃の残り秒、cool = 次の攻撃まで、moving）、fought = 最後に攻撃してからの秒 */
export function stanceOf(v, fought = 99) {
  if (v.swing > 0) { const t = 1 - v.swing / 0.34; return v.kind === 'sword' ? (t < 0.75 ? 'hit' : 'ready') : v.kind === 'spear' ? (t < 0.6 ? 'hit' : 'ready') : t < 0.5 ? 'hit' : 'ready'; }
  if (fought < 2.6 && v.cool > -0.9) return v.cool < (v.kind === 'bow' ? 0.8 : v.kind === 'gun' ? 0.6 : 0.2) ? 'wind' : v.moving && v.kind !== 'gun' ? 'walk' : 'ready';
  return v.moving ? 'walk' : 'idle';
}
/** 動きの速さ（1 秒あたり）。打つ時は速く、戻る時はゆっくり */
export const paceOf = (name) => ({ hit: 34, wind: 12, ready: 11, walk: 9, idle: 6 })[name];

/** 構え pose と腕 arms = { R, L } から、描く時に渡す値を作る。sway = 歩きのゆれ（-1〜1）。grip = 武器の場所、th / yaw = 武器の向き */
export function limbs(kind, pose, arms, sway = 0) {
  const swing = sway * 0.035, at = (arm, p, s) => plus(arm.S, [p[0], p[1] + Math.abs(s) * 0.4, p[2] + s]), lean = pose.lean;
  if (kind === 'bow') {   // 左手で弓、右手は弦
    const L = solveArm(arms.L, at(arms.L, pose.L, pose.draw ? 0 : swing)), grip = bendArm(arms.L, L), R = solveArm(arms.R, pose.free ? plus(grip, [0, 0, -(STRING + pose.draw)]) : at(arms.R, pose.R, -swing)); return { R, L, grip, th: pose.th, yaw: 0, lean };
  }
  const R = solveArm(arms.R, at(arms.R, pose.R, -swing)), grip = bendArm(arms.R, R), yaw = kind === 'sword' ? R[2] : pose.yaw;
  return { R, L: solveArm(arms.L, pose.on ? alongWeapon(grip, pose.th, yaw, pose.on) : at(arms.L, pose.L, swing)), grip, th: pose.th, yaw, lean };
}
/** bendArm の逆。曲げた後の点 P が、曲げる前はどこかを返す（盾を「構えた時に立つ」ように作る） */
export function unbendArm(arm, [x, e, y], P) { return plus(arm.E, rotX(minus(rotX(rotY(minus(P, arm.S), -y), -x), minus(arm.E, arm.S)), -e)); }
/** 今の姿勢 cur を、目標 goal へ k（0〜1）だけ近づける。cur が無ければ goal のコピー */
export function blendPose(cur, goal, k, arms) {
  const g = { R: goal.R || cur?.R || [-0.1, 0, 0.2], L: goal.L || (cur && cur.L) || [0, -0.3, 0.3], th: goal.th, on: goal.on, lean: goal.lean, draw: goal.draw, yaw: goal.yaw, free: goal.R ? 0 : 1 };
  if (!cur) return { ...g, R: [...g.R], L: [...g.L] }; for (const n of ['R', 'L']) for (let i = 0; i < 3; i++) cur[n][i] += (g[n][i] - cur[n][i]) * k; for (const n of ['th', 'lean', 'draw', 'yaw']) cur[n] += (g[n] - cur[n]) * k; cur.on = goal.on ? (cur.on ? cur.on + (goal.on - cur.on) * k : goal.on) : 0; cur.free = g.free; return cur;
}
export const facing = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const limitYaw = (a) => cut(facing(a), -0.9, 0.9);
