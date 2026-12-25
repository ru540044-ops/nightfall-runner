// 本物の街の壁: 板 1 枚の上に、窓・部屋の中・窓わく・ベランダ・石の縁・店の表を描く（シェーダー）。表は world/real/styles.js
// 貼り方 = [間口の番号, 階の番号（0 = 2 階の床、マイナス = 1 階）]、壁の情報 = [階の数, 乱数, 1 階の種類, 1 階の高さ ÷ 階の高さ × 32]
import { FACADE, STYLES, STYLE_NAMES } from '../world/real/styles.js';
import { LAYERS, layerOf } from '../world/jp/layers.js';

const T = STYLE_NAMES.map((n) => STYLES[n]), N = T.length, f = (v) => (Number.isInteger(v) ? v + '.' : String(v)), vec4s = (g) => `vec4[${N}](${T.map((t) => `vec4(${g(t).map(f).join(',')})`).join(',')})`;
export const FACADE_FROM = FACADE - 0.5, FACADE_TO = FACADE + N - 0.5;
export const FACADE_VERT = 'attribute vec4 aExt; flat varying vec4 vEx;';
export const FACADE_PARS = `flat varying vec4 vEx;
const vec4 FWIN[${N}] = ${vec4s((t) => t[3])};
const vec4 FDIM[${N}] = ${vec4s((t) => [t[0], t[1], t[5], t[7]])};   // 間口・階の高さ・くぼみ・種類
const vec4 FPAN[${N}] = ${vec4s((t) => [t[4][0], t[4][1], layerOf(t[6]), t[8]])};   // 窓の割り・壁の写真・窓の無い割合
const vec2 FSIZ[${N}] = vec2[${N}](${T.map((t) => `vec2(${LAYERS[t[6]].size.map(f).join(',')})`).join(',')});
float bx(float v, float a, float b, float w) { return smoothstep(a - w, a + w, v) * (1. - smoothstep(b - w, b + w, v)); }
/** 壁 1 点の色。p = 貼り方、wp = 場所、n = 壁の向き、v = 目からの向き */
void facade(int s, vec2 p, vec3 wp, vec3 n, vec3 v, float dist, vec3 tint, out vec3 col, out vec3 em, out float rough, out float metal, out vec2 bump) {
  vec4 R = FWIN[s], D = FDIM[s], P = FPAN[s]; float floors = floor(vEx.x + .5), seed = vEx.y, door = floor(vEx.z + .5), G = vEx.w / 32. * D.y; vec2 fw = max(fwidth(p), vec2(1e-4)), aa = min(fw * .7, vec2(.2)); float fine = 1. - smoothstep(.28, .85, max(fw.x, fw.y)); vec3 t = normalize(cross(vec3(0., 1., 0.), n)); if (dot(dFdx(wp), t) * dFdx(p.x) + dot(dFdy(wp), t) * dFdy(p.x) < 0.) t = -t;
  vec2 cell = floor(p), q = p - cell; float along = dot(wp, t), gy = p.y * D.y + G, up = max(-dot(v, n), .12); vec2 slide = vec2(dot(v, t) / D.x, v.y / D.y) / up;
  // 壁の写真
  int pi = int(P.z + .5); vec2 wu = vec2(along, -wp.y) / FSIZ[s]; vec3 ph = min(texture(uPh, vec3(wu, P.z)).rgb * uPg[pi], vec3(2.6)); vec4 pm = texture(uPn, vec3(wu, P.z)); vec3 wall = tint * mix(vec3(1.), ph, .82); bump = (pm.xy * 2. - 1.) * PBUMP[pi] * (1. - smoothstep(30., 90., dist)); rough = clamp(pm.z * PROUGH[pi], .2, 1.); metal = 0.; em = vec3(0.);
  wall *= (.9 + .1 * vn(vec2(along * .23, wp.y * .07) + seed)) * mix(.74, 1., smoothstep(-.3, 2.4, gy));
  float ground = step(p.y, 0.), has = step(.5, floors), top = step(floors, p.y); vec3 lit = vec3(1., .8, .55);
  if (ground > .5 && door > .5 && door < 1.5 && has + G > 1.) {   // 店の表: 看板・ガラス・こし壁
    float unit = 5.4 / D.x, su = p.x / unit, id = hh(vec2(floor(su) * 3.7 + seed, seed * 1.3)), sx = fract(su), glass = bx(gy, .34, 2.62, .02) * bx(sx, .05, .95, .008), sign = bx(gy, 2.78, min(G - .12, 3.62), .02), open = step(id, .84); vec3 hue = .5 + .5 * cos(6.283 * (vec3(0., .33, .67) + id * 5.3)); hue = mix(hue, vec3(dot(hue, vec3(.33))), .35);
    if (glass > .02) { float on, veil; vec3 sz = vec3(5.4, 3.1, 6.); vec3 rc = roomIn(vec2(su, gy / 3.1), hh(vec2(seed, 4.)) * 60., vec3(dot(v, t), v.y, up) / sz, sz, open, on, veil); vec3 sh = vec3(.34, .35, .36) * (.8 + .2 * step(.5, fract(gy * 9.))); float bar = max(1. - bx(fract(sx * 3.), .02, .98, .006), 1. - bx(gy, .4, 2.56, .01)); if (open > .5) { em = rc * mix(vec3(.62), vec3(1.25), uNight) * glass * (1. - bar); wall = mix(wall, vec3(.03), glass); rough = mix(rough, .06, glass); bump *= 1. - glass; wall = mix(wall, vec3(.16), glass * bar); } else wall = mix(wall, sh, glass); }
    vec2 g = vec2(sx * 9., (gy - 2.9) / .6); float ink = step(.38, hh(floor(vec2(sx * 54., g.y * 7.)) + id * 77.)) * bx(g.y, .14, .86, .02) * bx(sx, .16, .84, .01) * bx(fract(g.x), .1, .86, .02); vec3 board = mix(hue * .7, mix(vec3(.95), hue * .2, step(.6, id)), ink * fine); wall = mix(wall, board, sign); em += board * sign * open * mix(.05, 1.5, uNight); wall *= 1. - .4 * bx(gy, 2.62, 2.78, .02); return;
  }
  if (ground > .5 && door > 1.5 && door < 2.5) {   // 玄関ホール: 天井まで届くガラス
    float sx = fract(p.x * D.x / 2.4), g = bx(gy, .12, G - .5, .02) * bx(sx, .03, .97, .01), on, veil; vec3 sz = vec3(9.6, max(G, 3.), 8.), rc = roomIn(vec2(p.x * D.x / 9.6, gy / sz.y), seed, vec3(dot(v, t), v.y, up) / sz, sz, 0., on, veil); em = mix(rc * .5, vec3(.95, .8, .58) * (.5 + .5 * smoothstep(0., G, gy)), .6) * mix(.32, .95, uNight) * g; wall = mix(wall, vec3(.04), g); rough = mix(rough, .05, g); bump *= 1. - g; return;
  }
  if (ground > .5 && door > 2.5) {   // 家の玄関・車庫のシャッター
    float id = hh(vec2(floor(p.x) + 3., seed)); vec2 h = vec2(fract(p.x) * D.x, gy); float d = bx(h.x, .35, 1.35, .02) * bx(h.y, .02, 2.15, .02), sh = bx(h.x, .3, D.x - .3, .02) * bx(h.y, .02, min(G - .5, 3.2), .02); bool gar = door > 3.5 || id > .62; if (gar) { wall = mix(wall, vec3(.5, .5, .48) * (.82 + .18 * smoothstep(.2, .5, abs(fract(gy * 5.) - .5))), sh * step(.18, hh(vec2(seed, floor(p.x))))); } else if (id > .3) { wall = mix(wall, mix(vec3(.2, .1, .06), vec3(.12, .14, .16), step(.5, fract(id * 9.))) * (.85 + .15 * step(.1, fract(h.x * 3.))), d); }
  }
  float skip = step(P.w, hh(cell + seed * 1.7)); if (ground > .5) { skip *= step(door, .5) * step(1.9, G); R.z = max(R.z, .3); } skip *= has * (1. - top) * step(.03, vEx.x);
  if (D.w > .5 && D.w < 1.5 && has > .5 && ground < .5 && top < .5) {   // ベランダ: 手前に手すり、奥に窓
    float rail = step(q.y, .37), slab = step(q.y, .06), side = step(q.x, .02) + step(.98, q.x); vec2 b = q + slide * D.z * vec2(1., 1.); float shade = 1.; vec3 c; if (fine < .05) { col = mix(wall * .5, wall * .95, .42); em = lit * .16 * uNight * .4; return; }
    if (rail > .5 || side > .5) { c = slab > .5 ? wall * 1.06 : mix(wall * .97, vec3(.3, .36, .38) + .1, step(.6, hh(vec2(seed, 9.)))); c *= 1. - .3 * bx(q.y, .055, .075, .004); em = vec3(0.); } else {
      if (b.y > 1.) c = wall * .42; else if (b.x < 0. || b.x > 1.) c = wall * .5; else { float w = bx(b.x, R.x, R.y, .006) * step(b.y, R.w), on, veil; vec3 sz = vec3(D.x, D.y, 4.4), rc = roomIn(vec2(cell.x + b.x, cell.y + b.y), seed, vec3(dot(v, t), v.y, up) / sz, sz, 0., on, veil); float fr = 1. - bx(fract(b.x * P.x), .035, .965, .01); c = mix(wall * .55, vec3(.05), w); em = rc * w * (1. - fr) * .8; c = mix(c, vec3(.32), w * fr); rough = mix(rough, .12, w); }
    } vec3 far = wall * .72; col = mix(far, c, fine); em = mix(lit * .1 * uNight, em, fine); bump *= rail * fine; return;
  }
  if (D.w > 2.5 && D.w < 3.5 && has > .5 && top < .5) {   // 全面ガラス
    float bar = max(1. - bx(q.x, .035, .965, aa.x), 1. - bx(q.y, .02, .98, aa.y)), span = step(q.y, R.z), on, veil; vec3 sz = vec3(D.x * 2., D.y, 7.), rc = roomIn(vec2(p.x * .5, p.y), seed, vec3(dot(v, t), v.y, up) / sz, sz, 0., on, veil); rc = mix(rc, lit * step(.72, hh(floor(vec2(p.x / 4., p.y)) + seed)) * uNight * (.6 + .4 * smoothstep(.5, 1., q.y)), .55 * uNight);
    vec3 gl = tint * .3 * (.85 + .3 * hh(cell + seed)); col = mix(gl, tint * .55, bar * fine * .8); col = mix(col, gl * 1.25, span * fine); em = rc * .38 * (1. - span) * (1. - bar) * fine + lit * .13 * uNight * (1. - fine); rough = mix(.045, .3, bar * fine); metal = .35; bump = (vec2(hh(cell + seed), hh(cell.yx + seed + 3.)) - .5) * .02; return;
  }
  // 窓: 奥へくぼませて、わくと石の縁を付ける
  vec4 W = R; if (D.w > 5.5) W.w = R.w - .12 * (1. - sqrt(max(0., 1. - pow(abs(q.x - .5) / (.5 * (R.y - R.x)), 2.)))); float hole = bx(q.x, W.x, W.y, aa.x) * bx(q.y, W.z, W.w, aa.y) * skip; vec2 b = q + slide * D.z; float inw = bx(b.x, W.x, W.y, aa.x) * bx(b.y, W.z, W.w, aa.y), win = hole * inw;
  if (D.w > 3.5 && D.w < 4.5 && has > .5 && top < .5) { wall = mix(wall, wall * .55, bx(q.x, .1, .9, aa.x) * (1. - win) * fine); }
  if (D.w > 4.5 && D.w < 5.5 && ground < .5) { float cap = bx(q.x, W.x - .08, W.y + .08, .01) * (bx(q.y, W.w, W.w + .075, .008) + bx(q.y, W.z - .045, W.z, .008)) * skip, cor = bx(p.y, floors + .02, floors + .3, .02); vec3 stone = mix(vec3(.62, .57, .48), wall * 1.5, .4); wall = mix(wall, stone * (.9 + .2 * smoothstep(W.w, W.w + .07, q.y)), cap * fine); wall = mix(wall, stone * .9, cor * has); wall *= 1. - .35 * bx(q.y, W.z - .1, W.z - .045, .01) * bx(q.x, W.x, W.y, .02) * skip * fine; }
  vec3 c = wall; if (hole > .01 && fine > .02) {
    float on, veil; vec3 sz = vec3(D.x, D.y, 4.2), rc = roomIn(vec2(cell.x + b.x, cell.y + b.y), seed + (ground > .5 ? 5. : 0.), vec3(dot(v, t), v.y, up) / sz, sz, 0., on, veil); vec2 k = (b - W.xz) / (W.yw - W.xz) * P.xy; vec2 e = vec2(.045, .03) * P.xy / ((W.yw - W.xz) * D.xy) * 1.1; float fr = 1. - bx(fract(k.x), e.x, 1. - e.x, aa.x * 2.) * bx(fract(k.y), e.y, 1. - e.y, aa.y * 2.); vec3 frame = D.w > 4.5 ? mix(vec3(.1, .11, .1), vec3(.72, .7, .64), step(.5, hh(vec2(seed, 2.)))) : mix(vec3(.13, .13, .14), vec3(.6, .62, .62), step(.45, hh(vec2(seed, 2.))));
    float fres = pow(1. - clamp(up, 0., 1.), 4.); vec3 gl = vec3(.035, .045, .05); c = mix(wall, wall * .42, hole); c = mix(c, mix(gl, frame, fr), win); em = rc * win * (1. - fr) * mix(1., .25, fres) * mix(.85, 1.15, uNight); rough = mix(rough, mix(.05, .5, fr), win); bump *= 1. - win;
  }
  float share = (R.y - R.x) * (R.w - R.z) * skip; vec3 mean = mix(wall, vec3(.075, .09, .1), share * .9); col = mix(mean, c, fine); em = mix(lit * share * .3 * uNight, em, fine); rough = mix(.6, rough, fine);
}`;
/** 色を決める所（surface.js の、写真を貼る所の前に入る） */
export const FACADE_MAP = `if (pL > ${FACADE_FROM.toFixed(1)}) { vec3 fc, fe; float fr, fm; vec2 fb; facade(int(pL - ${FACADE}. + .5), vPu, vFogW, pWn, normalize(vFogW - cameraPosition), pdist, vPt, fc, fe, fr, fm, fb); diffuseColor.rgb *= fc; pEm = fe; pRough = fr; pMetal = fm; pn = fb; }`;
