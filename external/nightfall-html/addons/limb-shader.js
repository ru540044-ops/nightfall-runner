// 手足のある物（住人・犬）を、骨なしで動かすシェーダーの部品。頂点ごとの重みで、関節を中心に曲げる。
// 1 種類 = 1 回の描画で何人でも動かせる（姿勢は 1 人ずつの値 iA で渡す）。影も同じ動きをする。
import { safeNormals } from './home-surface.js';

const ROT = `
  void nrRx(inout vec3 p, inout vec3 n, vec3 c, float a){ float s=sin(a), k=cos(a); vec2 q=p.yz-c.yz; p.yz=c.yz+vec2(q.x*k-q.y*s, q.x*s+q.y*k); n.yz=vec2(n.y*k-n.z*s, n.y*s+n.z*k); }
  void nrRy(inout vec3 p, inout vec3 n, vec3 c, float a){ float s=sin(a), k=cos(a); vec2 q=p.xz-c.xz; p.xz=c.xz+vec2(q.x*k+q.y*s, -q.x*s+q.y*k); n.xz=vec2(n.x*k+n.z*s, -n.x*s+n.z*k); }
  void nrRz(inout vec3 p, inout vec3 n, vec3 c, float a){ float s=sin(a), k=cos(a); vec2 q=p.xy-c.xy; p.xy=c.xy+vec2(q.x*k-q.y*s, q.x*s+q.y*k); n.xy=vec2(n.x*k-n.y*s, n.x*s+n.y*k); }
`;
// 人: aW = 脚(±左右) すね 腕(±左右) 前腕 / aK = 頭 種類 / iA = 歩きの位相 歩く強さ(ラジアン) 首の向き 身ぶり
export const PERSON_RIG = {
  attrs: 'attribute vec4 aW; attribute vec2 aK; attribute vec4 iA; uniform vec3 uHip; uniform vec3 uKnee; uniform vec3 uSh; uniform vec3 uEl; uniform vec3 uNeck; uniform float uClock;',
  pose: `void nrPose(inout vec3 p, inout vec3 n){
    float ls = aW.x < 0. ? -1. : 1., lw = abs(aW.x), as = aW.z < 0. ? -1. : 1., aw = abs(aW.z), S = sin(iA.x), C = cos(iA.x), mv = iA.y, go = min(1., mv * 4.), t = uClock + iA.x * .37 + instanceMatrix[3].x;
    vec3 sx = vec3(ls, 1., 1.), ax = vec3(as, 1., 1.);
    nrRy(p, n, uNeck, iA.z * aK.x); nrRx(p, n, uNeck, (sin(t * .7) * .03 + iA.w * sin(t * 5.) * .035) * aK.x);
    nrRx(p, n, uKnee * sx, aW.y * mv * (.25 + 1.7 * max(0., C * ls)));
    nrRx(p, n, uHip * sx, -lw * mv * S * ls);
    float g = iA.w * (as > 0. ? 1. : .45);
    nrRx(p, n, uEl * ax, -aW.w * (go * .35 + g * (1.15 + .25 * sin(t * 4. + as))));
    nrRz(p, n, uSh * ax, aw * as * (.02 + .1 * g)); nrRx(p, n, uSh * ax, aw * (mv * .95 * S * as - .25 * g + sin(t * 1.3) * .015));
    float up = smoothstep(uHip.y - .1, uSh.y, p.y); p.y += mv * .06 * (abs(C) - .6); p.z += up * (sin(t * 1.6) * .006 + mv * .06); p.x += up * sin(t * .5) * .012 * (1. - go);
  }`,
};
// 兵隊: 住人と同じ重み。iA = 歩きの位相 歩く強さ 首の向き 武器の横向き / iP = 右肩 右ひじ 左肩 左ひじ / iQ = 右肩の横 左肩の横 うなずき 前かがみ（角度は squad-pose.js が決める）
// gear = 装備の時だけ足す所。aK.y: 1 = 武器 2 = 弦 3 = 矢 → 腕ではなく、手の場所 iG.xyz と傾き iG.w に付ける。iC.w の 1 桁目 = 弓を引く長さ
const soldier = (attrs, gear) => ({
  attrs: 'attribute vec4 aW; attribute vec4 iA; attribute vec4 iP; attribute vec4 iQ; uniform vec3 uHip; uniform vec3 uKnee; uniform vec3 uSh; uniform vec3 uEl; uniform vec3 uNeck;' + attrs,
  pose: `void nrPose(inout vec3 p, inout vec3 n){ float up = smoothstep(uHip.y - .1, uHip.y + .22, p.y); ${gear} {
    float ls = aW.x < 0. ? -1. : 1., lw = abs(aW.x), as = aW.z < 0. ? -1. : 1., aw = abs(aW.z), S = sin(iA.x), C = cos(iA.x), mv = iA.y; vec3 sx = vec3(ls, 1., 1.), ax = vec3(as, 1., 1.);
    nrRx(p, n, uNeck, iQ.z * aK.x); nrRy(p, n, uNeck, iA.z * aK.x);
    nrRx(p, n, uKnee * sx, aW.y * mv * (.25 + 1.7 * max(0., C * ls))); nrRx(p, n, uHip * sx, -lw * mv * S * ls);
    nrRx(p, n, uEl * ax, aW.w * (as < 0. ? iP.y : iP.w)); nrRx(p, n, uSh * ax, aw * (as < 0. ? iP.x : iP.z)); nrRy(p, n, uSh * ax, aw * (as < 0. ? iQ.x : iQ.y)); }
    nrRx(p, n, vec3(0., uHip.y, 0.), iQ.w * up); }`,
});
// 体だけ: 長い髪は、かぶとや頭巾から後ろへはみ出さないように寄せる
export const SOLDIER_RIG = soldier('attribute vec2 aK;', 'if (aK.y > .118 && aK.y < .353) { p.z = max(p.z, uNeck.z - .07); p.x *= .94; }');
export const GEAR_RIG = soldier('attribute vec4 aK; attribute vec4 iG; attribute vec4 iC;', `if (aK.y > .5) { up = 1.; if (aK.y > 1.5) { float dr = mod(iC.w, 10.); p.z -= dr; if (aK.y > 2.5 && dr < .06) p *= 0.; } nrRx(p, n, vec3(0.), iG.w); nrRy(p, n, vec3(0.), iA.w); p += iG.xyz; } else`);
// 犬: aW = 前脚(±左右) 後ろ脚(±左右) 膝 しっぽ / aK = 頭 濃い毛 薄い毛 つや / iA = 位相 歩く強さ 首の上下 しっぽの速さ
export const DOG_RIG = {
  attrs: 'attribute vec4 aW; attribute vec4 aK; attribute vec4 iA; uniform vec3 uFront; uniform vec3 uBack; uniform vec3 uTail; uniform vec3 uNeck; uniform float uClock;',
  pose: `void nrPose(inout vec3 p, inout vec3 n){
    float mv = iA.y, t = uClock + iA.x * .1 + instanceMatrix[3].x, go = min(1., mv * 3.);
    float fs = aW.x < 0. ? -1. : 1., bs = aW.y < 0. ? -1. : 1., S = sin(iA.x), C = cos(iA.x);
    nrRx(p, n, uNeck, aK.x * (iA.z + sin(t * 1.4) * .04)); nrRy(p, n, uNeck, aK.x * sin(t * .6) * .22 * (1. - go));
    nrRx(p, n, vec3(0., .4, uFront.z), aW.z * abs(aW.x) * mv * max(0., C * fs) * 2.); nrRx(p, n, vec3(0., .46, uBack.z), aW.z * abs(aW.y) * mv * max(0., -C * bs) * 1.4);
    nrRx(p, n, uFront, -abs(aW.x) * mv * S * fs); nrRx(p, n, uBack, abs(aW.y) * mv * S * bs);
    nrRy(p, n, uTail, aW.w * sin(t * iA.w) * .5);
    float up = smoothstep(.3, .7, p.y); p.y += up * (mv * .06 * abs(C) + sin(t * 2.4) * .006); n = normalize(n + vec3(0., 1e-5, 0.));
  }`,
};

/** 標準の材質に、姿勢（kind.pose）と色の処理（frag）を足す */
export function patchLimbs(mat, kind, U, { vary = '', varyMain = '', fragHead = '', frag = '', key = 'limb', swaps = [] } = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = kind.attrs + vary + ROT + s.vertexShader.replace('void main() {', kind.pose + '\nvoid main() {\n vec3 nrP = position, nrN = normal; nrPose(nrP, nrN);\n' + varyMain)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = nrN;').replace('#include <begin_vertex>', 'vec3 transformed = nrP;');
    s.fragmentShader = vary + fragHead + safeNormals(s.fragmentShader).replace('#include <map_fragment>', '#include <map_fragment>\n' + frag);
    for (const [a, b] of swaps) s.fragmentShader = s.fragmentShader.replace(a, b);
  };
  mat.customProgramCacheKey = () => 'nr-' + key;
}
/** 影も同じ姿勢にする材質（奥行きだけを書く） */
export function depthMaterial(kit, kind, U, key) {
  const m = new kit.Basic({});
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = kind.attrs + ROT + s.vertexShader.replace('void main() {', kind.pose + '\nvoid main() {\n vec3 nrP = position, nrN = vec3(0., 1., 0.); nrPose(nrP, nrN);\n').replace('#include <begin_vertex>', 'vec3 transformed = nrP;');
    s.fragmentShader = '#include <packing>\nvoid main(){ gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }';
  };
  m.customProgramCacheKey = () => 'nr-depth-' + key; return m;
}
