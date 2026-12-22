// 敵の動き。種類ごとの「くせ」の表（GAIT）と、1 体ずつの値、頂点を曲げるシェーダー。
// 歩く速さ・前のめり・腕の振りは元のゲームの動き（pose）に合わせてある。骨は使わない（limb-shader.js と同じやり方）。
const BASE = {
  pace: 6.4, leg: 0.27, knee: 0.55, bob: 0.05, drop: 0,          // 脚: 振り・膝・上下・体を下げる量
  armX: -0.5, swing: 0.36, armAtk: -0.95, asym: -0.3,            // 腕: 前へ出す・振り・攻撃・左右の差
  armZ: 0.08, armZAtk: 0.1, fore: 0.25, foreAtk: 0.35,           // 腕: 横へ開く・ひじ
  lean: 0.2, leanAtk: 0.14, twist: 0.1, leanBob: 0.03,           // 体: 前のめり・ねじり
  head: -0.08, headAtk: -0.18, headTw: 0.35, headYaw: 0.16,      // 頭
  jaw: -0.04, jawAtk: 0.3, chatter: 0.05, breath: 0.006,         // あご・息
  pulse: 0, pulseHz: 5, pulseY: 1.1, pulseR: 0.25,               // 脈打つふくらみ
  sway: 0.05, swipe: 0.55, tilt: 0.12, jerk: 0.05,               // ぶら下がる物・引っかき・首のかしげ・けいれん
};
const FAST = { pace: 11, leg: 0.62, knee: 1.05, bob: 0.09, armX: 0.45, swing: 0.7, armAtk: -2.1, asym: 0, armZ: 0.42, armZAtk: -0.2, fore: 0.5, lean: 0.56, leanAtk: 0.1, twist: 0.16, head: -0.42, jaw: 0.02, chatter: 0.1 };
export const GAIT = {
  walker: {}, runner: { ...FAST },
  bloater: { pace: 4.5, leg: 0.2, knee: 0.3, armX: -0.25, armZ: 0.35, lean: 0.02, twist: 0.2, breath: 0.012, pulse: 0.018, pulseHz: 2.6, pulseY: 1.12, pulseR: 0.3 },
  ripper: { armX: -0.75, armZ: 0.16, lean: 0.26, jaw: 0, jawAtk: 0.8, chatter: 0.22, sway: 0.09, headTw: 0.6 },
  crawler: { pace: 8, leg: 0, knee: 0, bob: 0.03, drop: -0.58, armX: -2.5, swing: 0.55, armAtk: -0.4, asym: 0, armZ: 0.22, fore: 0.5, foreAtk: -0.2, lean: 1.36, leanAtk: -0.1, twist: 0.14, head: -1.05, headAtk: -0.15, sway: 0.08 },
  screamer: { armX: -0.3, swing: 0.2, armZ: 0.45, armZAtk: 0.5, armAtk: -0.8, lean: 0.06, head: -0.35, jaw: 0.15, jawAtk: 0.35, chatter: 0.16, sway: 0.1, tilt: 0.25 },
  exploder: { pulse: 0.03, pulseHz: 9, pulseY: 1.12, pulseR: 0.24, armZ: 0.3, jerk: 0.14, breath: 0.01 },
  armored: { pace: 5, leg: 0.24, armX: -0.3, armZ: 0.16, lean: 0.14 },
  spitter: { pulse: 0.022, pulseHz: 4, pulseY: 1.47, pulseR: 0.07, lean: 0.24, head: -0.22, jawAtk: 0.55, armX: -0.25 },
  leaper: { pace: 9, leg: 0.5, knee: 0.9, drop: -0.1, armX: -1.05, swing: 0.4, armAtk: -0.9, asym: 0, armZ: 0.35, fore: 0.7, lean: 0.78, leanAtk: 0.2, head: -0.62 },
  shadow: { ...FAST, pace: 9, pulse: 0.004, sway: 0.08, jerk: 0.16 },
  giant: { pace: 3.8, leg: 0.22, knee: 0.35, bob: 0.03, armX: -0.2, swing: 0.32, armAtk: -1.5, asym: 0, armZ: 0.22, lean: 0.16, breath: 0.012 },
  hunter: { ...FAST, lean: 0.6, armX: 0.3, fore: 0.7, head: -0.5, jawAtk: 0.6, sway: 0.07 },
  king: { pace: 3.6, leg: 0.2, knee: 0.3, bob: 0.025, armX: -0.2, swing: 0.3, armAtk: -1.5, asym: 0, armZ: 0.26, lean: 0.12, breath: 0.012, sway: 0.08 },
};
const ORDER = ['leg', 'knee', 'bob', 'drop', 'armX', 'swing', 'armAtk', 'asym', 'armZ', 'armZAtk', 'fore', 'foreAtk', 'lean', 'leanAtk', 'twist', 'leanBob', 'head', 'headAtk', 'headTw', 'headYaw', 'jaw', 'jawAtk', 'chatter', 'breath', 'pulse', 'pulseHz', 'pulseY', 'pulseR', 'sway', 'swipe', 'tilt', 'jerk'];
export const gaitOf = (kind) => ({ ...BASE, ...(GAIT[kind] || {}) });
/** シェーダーに渡す 8 × vec4 */
export const gaitArray = (kind) => { const g = gaitOf(kind); return new Float32Array(ORDER.map((k) => g[k])); };
/** 時刻 M のときの [歩きの振れ, 次の振れ, 攻撃, けいれん]。元のゲームと同じ式 */
export function beat(pace, M, V) { const a = M * pace + 0.7; return [Math.sin(a), Math.cos(a), V, Math.sin(M * 0.9) ** 12 * Math.sin(M * 41)]; }

// aW = 脚(±左右) すね 腕(±左右) 前腕 / aK = 頭 あご ぶら下がり 部位÷10
// iA = beat() / iB = 時計 隠す部位(2 進の足し算) 見せる部位(1〜6。0 = 全部、負 = 倒れていく度合い) 歩く強さ
export const ZOMBIE_RIG = {
  attrs: 'attribute vec4 aW; attribute vec4 aK; attribute vec4 iA; attribute vec4 iB; uniform vec3 uHip; uniform vec3 uKnee; uniform vec3 uSh; uniform vec3 uEl; uniform vec3 uNeck; uniform vec3 uJaw; uniform vec4 uR[8]; varying float vGore;',
  pose: `vec3 nrJoint(float g){ return g < .5 ? vec3(0., uSh.y - .2, uSh.z) : g < 1.5 ? uNeck : g < 2.5 ? uSh * vec3(-1., 1., 1.) : g < 3.5 ? uHip * vec3(-1., 1., 1.) : g < 4.5 ? uSh : uHip; }
  void nrPose(inout vec3 p, inout vec3 n){
    float P = iA.x, C = iA.y, V = iA.z, Z = iA.w, T = iB.x, mv = iB.w, dead = clamp(-iB.z, 0., 1.), live = 1. - dead, only = iB.z;
    float ls = aW.x < 0. ? -1. : 1., lw = abs(aW.x), as = aW.z < 0. ? -1. : 1., aw = abs(aW.z), up = 1. - lw, g = floor(aK.w * 10. + .5);
    vGore = 0.; if (mod(floor(iB.y / exp2(g) + .01), 2.) > .5) { p = nrJoint(only > .5 ? only - 1. : g); vGore = 1.; }
    float chest = smoothstep(uHip.y, uSh.y, p.y) * (1. - smoothstep(uSh.y, uNeck.y + .02, p.y)) * (1. - aw);
    p += n * (chest * sin(T * 2.1) * uR[5].w + uR[6].x * exp(-pow((p.y - uR[6].z) / uR[6].w, 2.)) * (.5 + .5 * sin(T * uR[6].y - p.y * 9.)) * (1. - aw) * up) * live;
    p.xz += aK.z * uR[7].x * vec2(sin(T * 2.3 + p.y * 7.) + P * mv, cos(T * 1.9 + p.y * 5.) + C * mv * .6);
    nrRx(p, n, uJaw, aK.y * (uR[5].x + (V * uR[5].y * (.55 + .45 * sin(T * 13.)) + uR[5].z * sin(T * 6.)) * live + dead * .15));
    nrRx(p, n, uNeck, aK.x * (uR[4].x * live + V * uR[4].y + Z * uR[4].z * .6)); nrRy(p, n, uNeck, aK.x * (uR[4].w * sin(T * .7) * live + Z * uR[4].z)); nrRz(p, n, uNeck, aK.x * (uR[7].z * sin(T * .43 + 1.) + dead * .5));
    nrRx(p, n, uKnee * vec3(ls, 1., 1.), aW.y * uR[0].y * max(.12, -C * ls) * mix(.25, 1., mv) * live); nrRx(p, n, uHip * vec3(ls, 1., 1.), lw * uR[0].x * P * ls * mv * live);
    float sw = V * uR[7].y * sin(T * 8.5 + as * 1.4);
    nrRx(p, n, uEl * vec3(as, 1., 1.), -aW.w * (uR[2].z + V * uR[2].w + max(0., sw) * .6) * mix(1., .3, dead));
    nrRz(p, n, uSh * vec3(as, 1., 1.), aw * as * (uR[2].x + V * uR[2].y + dead * .55)); nrRx(p, n, uSh * vec3(as, 1., 1.), aw * ((uR[1].x + P * as * uR[1].y * max(.3, mv) + V * uR[1].z + as * uR[1].w + sw) * live + Z * .3));
    float ln = (uR[3].x + V * uR[3].y + cos(asin(clamp(P, -1., 1.)) * 2.) * uR[3].w * mv) * live + Z * uR[7].w; nrRx(p, n, vec3(0., uHip.y, uHip.z), up * ln); nrRy(p, n, vec3(0.), up * P * uR[3].z * mv * live);
    p.x += up * (sin(T * .9) * .015 + P * .02 * mv) * live; p.y += uR[0].w + uR[0].z * mv * (abs(C) - .6) * live;
  }`,
};
