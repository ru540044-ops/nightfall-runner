// 本物の街の壁: 板 1 枚の上に、窓・部屋の中・窓わく・ベランダ・石の縁・店の表を描く（シェーダー）。表は world/real/styles.js
// 貼り方 = [間口の番号, 階の番号（0 = 2 階の床、マイナス = 1 階）]、壁の情報 = [階の数, 乱数, 1 階の種類, 1 階の高さ ÷ 階の高さ × 32]
import { FACADE, STYLES, STYLE_NAMES } from '../world/real/styles.js';
import { LAYERS, layerOf } from '../world/jp/layers.js';
import { FACADE_FAR, vec4s } from './facade-far.js';

const T = STYLE_NAMES.map((n) => STYLES[n]), N = T.length, f = (v) => (Number.isInteger(v) ? v + '.' : String(v));
export const FACADE_FROM = FACADE - 0.5, FACADE_TO = FACADE + N - 0.5;
export const FACADE_VERT = 'attribute vec4 aExt; flat varying vec4 vEx;';
export const FACADE_PARS = `flat varying vec4 vEx;
${FACADE_FAR}
const vec4 FPAN[${N}] = ${vec4s((t) => [t[4][0], t[4][1], layerOf(t[6]), t[8]])};   // 窓の割り・壁の写真・窓の無い割合
const vec2 FSIZ[${N}] = vec2[${N}](${T.map((t) => `vec2(${LAYERS[t[6]].size.map(f).join(',')})`).join(',')});
/** 壁 1 点の色。p = 貼り方、wp = 場所、n = 壁の向き、v = 目からの向き */
void facade(int s, vec2 p, vec3 wp, vec3 n, vec3 v, float dist, vec3 tint, out vec3 col, out vec3 em, out float rough, out float metal, out vec2 bump) {
  vec4 R = FWIN[s], D = FDIM[s], P = FPAN[s]; float floors = floor(vEx.x + .5), seed = vEx.y, door = floor(vEx.z + .5), G = vEx.w / 32. * D.y; vec2 gx = dFdx(p), gy2 = dFdy(p), fw = max(sqrt(gx * gx + gy2 * gy2), vec2(1e-4)), aa = min(fw * .7, vec2(.2)); float fine = 1. - smoothstep(.12, .3, max(fw.x, fw.y)); vec3 t = normalize(cross(vec3(0., 1., 0.), n)); if (dot(dFdx(wp), t) * dFdx(p.x) + dot(dFdy(wp), t) * dFdy(p.x) < 0.) t = -t;
  vec2 cell = floor(p), q = p - cell; float along = dot(wp, t), gy = p.y * D.y + G, up = max(-dot(v, n), .12); vec2 slide = vec2(dot(v, t) / D.x, v.y / D.y) / up;
  // 壁の写真
  int pi = int(P.z + .5); vec2 wu = vec2(along, -wp.y) / FSIZ[s]; vec3 ph = min(texture(uPh, vec3(wu, P.z)).rgb * uPg[pi], vec3(2.6)); vec4 pm = texture(uPn, vec3(wu, P.z)); vec3 wall = tint * mix(vec3(1.), ph, .82); bump = (pm.xy * 2. - 1.) * PBUMP[pi] * (1. - smoothstep(30., 90., dist)); rough = clamp(pm.z * PROUGH[pi], .2, 1.); metal = 0.; em = vec3(0.);
  wall *= (.9 + .1 * vn(vec2(along * .23, wp.y * .07) + seed)) * mix(.74, 1., smoothstep(-.3, 2.4, gy));
  float groove; wall = dress(s, p, fw, floors, seed, wall, groove); vec3 refl = townRef(reflect(v, n), seed, fine); float fres = pow(1. - clamp(up, 0., 1.), 4.);
  float ground = step(p.y, 0.), has = step(.5, floors), top = step(floors, p.y); vec3 lit = vec3(1., .8, .55);
  if (ground > .5 && door > .5 && door < 1.5 && has + G > 1.) {   // 店の表: 看板・ガラス・こし壁
    float unit = 5.4 / D.x, su = p.x / unit, id = hh(vec2(floor(su) * 3.7 + seed, seed * 1.3)), sx = fract(su), glass = bx(gy, .34, 2.62, .02) * bx(sx, .05, .95, .008), sign = bx(gy, 2.78, min(G - .12, 3.62), .02), open = step(id, .84); float hk = fract(id * 7.7); vec3 hue = hk < .18 ? vec3(.03, .1, .07) : hk < .34 ? vec3(.24, .035, .035) : hk < .5 ? vec3(.03, .06, .14) : hk < .66 ? vec3(.035, .035, .04) : hk < .8 ? vec3(.56, .5, .39) : hk < .9 ? vec3(.42, .2, .05) : vec3(.1, .24, .27);
    if (glass > .02) { float on, veil; vec3 sz = vec3(5.4, 3.1, 6.); vec3 rc = roomIn(vec2(su, gy / 3.1), hh(vec2(seed, 4.)) * 60., vec3(dot(v, t), v.y, up) / sz, sz, open, on, veil); vec3 sh = vec3(.34, .35, .36) * (.8 + .2 * step(.5, fract(gy * 9.))); float bar = max(1. - bx(fract(sx * 3.), .02, .98, .006), 1. - bx(gy, .4, 2.56, .01)); if (open > .5) { em = rc * mix(vec3(.62), vec3(1.25), uNight) * glass * (1. - bar); wall = mix(wall, vec3(.03), glass); rough = mix(rough, .06, glass); bump *= 1. - glass; wall = mix(wall, vec3(.16), glass * bar); } else wall = mix(wall, sh, glass); }
    vec2 g = vec2(sx * 30., (gy - 2.78) / max(min(G - .12, 3.62) - 2.78, .2)); float ink = step(.42, hh(floor(vec2(sx * 150., g.y * 13.)) + id * 77.)) * bx(g.y, .36, .7, .02) * bx(sx, .28, .72, .01) * step(.16, fract(g.x)) * step(.12, hh(vec2(floor(g.x), id))); vec3 board = mix(hue * (.82 + .18 * smoothstep(0., .25, g.y)), hk > .66 && hk < .8 ? vec3(.07, .05, .04) : vec3(.82, .77, .66), mix(.18 * bx(g.y, .36, .7, .1) * bx(sx, .28, .72, .02), ink, fine)); wall = mix(wall, board, sign); em += board * sign * open * mix(.02, 1.5, uNight); wall *= 1. - .4 * bx(gy, 2.62, 2.78, .02); col = wall; return;
  }
  if (ground > .5 && door > 1.5 && door < 2.5) {   // 玄関ホール: 天井まで届くガラス
    float sx = fract(p.x * D.x / 2.4), g = bx(gy, .12, G - .5, .02) * bx(sx, .03, .97, .01), on, veil; vec3 sz = vec3(9.6, max(G, 3.), 8.), rc = roomIn(vec2(p.x * D.x / 9.6, gy / sz.y), seed, vec3(dot(v, t), v.y, up) / sz, sz, 0., on, veil); em = mix(rc * .5, vec3(.95, .8, .58) * (.5 + .5 * smoothstep(0., G, gy)), .6) * mix(.32, .95, uNight) * g; wall = mix(wall, vec3(.04), g); rough = mix(rough, .05, g); bump *= 1. - g; col = wall; return;
  }
  if (ground > .5 && door > 2.5) {   // 家の玄関・車庫のシャッター
    float id = hh(vec2(floor(p.x) + 3., seed)); vec2 h = vec2(fract(p.x) * D.x, gy); float d = bx(h.x, .35, 1.35, .02) * bx(h.y, .02, 2.15, .02), sh = bx(h.x, .3, D.x - .3, .02) * bx(h.y, .02, min(G - .5, 3.2), .02); bool gar = door > 3.5 || id > .62; if (gar) { wall = mix(wall, vec3(.5, .5, .48) * (.82 + .18 * smoothstep(.2, .5, abs(fract(gy * 5.) - .5))), sh * step(.18, hh(vec2(seed, floor(p.x))))); } else if (id > .3) { wall = mix(wall, mix(vec3(.2, .1, .06), vec3(.12, .14, .16), step(.5, fract(id * 9.))) * (.85 + .15 * step(.1, fract(h.x * 3.))), d); }
  }
  float skip = step(P.w, hh(cell + seed * 1.7)); if (ground > .5) { skip *= step(door, .5) * step(1.9, G); R.z = max(R.z, .3); } skip *= has * (1. - top) * step(.03, vEx.x);
  vec3 fcol, fem; float fwin; farWall(s, p, fw, vEx.x < .5 ? 0. : floors, seed, wall, tint, groove, fcol, fem, fwin); fem += refl * fwin * (.1 + .7 * fres); float glassy = D.w > 2.5 && D.w < 3.5 ? 1. : 0., frough = mix(rough, mix(.22, .06, glassy), fwin), fmetal = fwin * mix(.5, .82, glassy);
  if (fine < .01) { col = fcol; em = fem; rough = frough; metal = fmetal; bump *= 1. - fwin; return; }
  if (D.w > .5 && D.w < 1.5 && has > .5 && ground < .5 && top < .5) {   // ベランダ: 手前に手すり、奥に窓
    float rail = step(q.y, .37), slab = step(q.y, .06), side = step(q.x, .02) + step(.98, q.x); vec2 b = q + slide * D.z * vec2(1., 1.); float shade = 1.; vec3 c;
    if (rail > .5 || side > .5) { c = slab > .5 ? wall * 1.06 : mix(wall * .97, vec3(.3, .36, .38) + .1, step(.6, hh(vec2(seed, 9.)))); c *= 1. - .3 * bx(q.y, .055, .075, .004); em = vec3(0.); } else {
      if (b.y > 1.) c = wall * .42; else if (b.x < 0. || b.x > 1.) c = wall * .5; else { float w = bx(b.x, R.x, R.y, .006) * step(b.y, R.w), on, veil; vec3 sz = vec3(D.x, D.y, 4.4), rc = roomIn(vec2(cell.x + b.x, cell.y + b.y), seed, vec3(dot(v, t), v.y, up) / sz, sz, 0., on, veil); float fr = 1. - bx(fract(b.x * P.x), .035, .965, .01); c = mix(wall * .55, vec3(.05), w); em = rc * w * (1. - fr) * .8; c = mix(c, vec3(.32), w * fr); rough = mix(rough, .12, w); }
    } col = mix(fcol, c, fine); em = mix(fem, em, fine); rough = mix(frough, rough, fine); metal = mix(fmetal, 0., fine); bump *= rail * fine; return;
  }
  if (D.w > 2.5 && D.w < 3.5 && has > .5 && top < .5) {   // 全面ガラス
    float bar = max(1. - bx(q.x, .035, .965, aa.x), 1. - bx(q.y, .02, .98, aa.y)), span = step(q.y, R.z), on, veil; vec3 sz = vec3(D.x * 2., D.y, 7.), rc = roomIn(vec2(p.x * .5, p.y), seed, vec3(dot(v, t), v.y, up) / sz, sz, 0., on, veil); rc = mix(rc, lit * step(.72, hh(floor(vec2(p.x / 4., p.y)) + seed)) * uNight * (.6 + .4 * smoothstep(.5, 1., q.y)), .55 * uNight);
    vec3 gl = paneOf(tint) * (.88 + .24 * hh(cell + seed)); gl *= 1. - .3 * span; col = mix(gl, barOf(tint, seed), bar); em = rc * .34 * (1. - span) * (1. - bar) + refl * (.16 + .7 * fres) * (1. - bar); rough = mix(.05, .42, bar); metal = mix(.82, .25, bar); col = mix(fcol, col, fine); em = mix(fem, em, fine); rough = mix(frough, rough, fine); metal = mix(fmetal, metal, fine); bump = (vec2(hh(cell + seed), hh(cell.yx + seed + 3.)) - .5) * .02 * fine; return;
  }
  // 窓: 奥へくぼませて、わくと石の縁を付ける
  vec4 W = R; if (D.w > 5.5) W.w = R.w - .12 * (1. - sqrt(max(0., 1. - pow(abs(q.x - .5) / (.5 * (R.y - R.x)), 2.)))); float hole = bx(q.x, W.x, W.y, aa.x) * bx(q.y, W.z, W.w, aa.y) * skip; vec2 b = q + slide * D.z; float inw = bx(b.x, W.x, W.y, aa.x) * bx(b.y, W.z, W.w, aa.y), win = hole * inw;
  if (D.w > 3.5 && D.w < 4.5 && has > .5 && top < .5) { wall = mix(wall, wall * .55, bx(q.x, .1, .9, aa.x) * (1. - win)); }
  else if (groove > .01 && ground < .5 && top < .5) wall *= 1. - .36 * groove * bx(q.x, W.x - .05, W.y + .05, aa.x) * (1. - hole);
  if (ground < .5 && top < .5) wall *= 1. - .15 * skip * bx(q.x, W.x + .03, W.y - .03, .04) * smoothstep(W.z - .42, W.z, q.y) * step(q.y, W.z);   // 窓の下の、雨のよごれ
  if (D.w > 4.5 && D.w < 5.5 && ground < .5) { float cap = bx(q.x, W.x - .08, W.y + .08, .01) * (bx(q.y, W.w, W.w + .075, .008) + bx(q.y, W.z - .045, W.z, .008)) * skip; vec3 stone = mix(vec3(.56, .5, .4), wall * 1.35, .45); wall = mix(wall, stone * (.9 + .2 * smoothstep(W.w, W.w + .07, q.y)) , cap); wall *= 1. - .35 * bx(q.y, W.z - .1, W.z - .045, .01) * bx(q.x, W.x, W.y, .02) * skip; }
  else if (ground < .5 && top < .5 && D.w < .5) wall = mix(wall, wall * 1.18 + .02, bx(q.x, W.x - .03, W.y + .03, .01) * bx(q.y, W.z - .035, W.z, .008) * skip);
  vec3 c = wall; metal = 0.; if (hole > .01 && fine > .02) {
    float on, veil; vec3 sz = vec3(D.x, D.y, 4.2), rc = roomIn(vec2(cell.x + b.x, cell.y + b.y), seed + (ground > .5 ? 5. : 0.), vec3(dot(v, t), v.y, up) / sz, sz, 0., on, veil); vec2 k = (b - W.xz) / (W.yw - W.xz) * P.xy; vec2 e = vec2(.045, .03) * P.xy / ((W.yw - W.xz) * D.xy) * 1.1; float fr = 1. - bx(fract(k.x), e.x, 1. - e.x, aa.x * 2.) * bx(fract(k.y), e.y, 1. - e.y, aa.y * 2.); vec3 frame = D.w > 4.5 ? mix(vec3(.1, .11, .1), vec3(.72, .7, .64), step(.5, hh(vec2(seed, 2.)))) : mix(vec3(.13, .13, .14), vec3(.6, .62, .62), step(.45, hh(vec2(seed, 2.))));
    vec3 gl = vec3(.13, .15, .165); c = mix(wall, wall * .42, hole); c = mix(c, mix(gl, frame, fr), win); em = (rc * mix(1., .25, fres) * mix(.85, 1.15, uNight) + refl * (.1 + .7 * fres)) * win * (1. - fr); metal = .5 * win * (1. - fr); rough = mix(rough, mix(.05, .5, fr), win); bump *= 1. - win;
  }
  if (FZON[s].x > .5 && FZON[s].x < 1.5 && ground < .5 && skip * step(.7, hh(cell + seed + 9.)) > .5) {   // 窓に付いたエアコン
    vec2 h = vec2(abs(q.x - (W.x + W.y) * .5) * D.x, (q.y - W.z) * D.y); float ac = step(h.x, .33) * step(0., h.y) * step(h.y, .44); c = mix(c, vec3(.5, .49, .45) * (.62 + .38 * step(.4, fract(h.y * 15.))) * (.8 + .5 * step(.4, h.y)), ac); em *= 1. - ac; metal *= 1. - ac; rough = mix(rough, .6, ac); c *= 1. - .45 * step(h.x, .33) * bx(h.y, -.3, 0., .05);
  }
  col = mix(fcol, c, fine); em = mix(fem, em, fine); rough = mix(frough, rough, fine); metal = mix(fmetal, metal, fine);
}`;
/** 色を決める所（surface.js の、写真を貼る所の前に入る） */
export const FACADE_MAP = `if (pL > ${FACADE_FROM.toFixed(1)}) { vec3 fc, fe; float fr, fm; vec2 fb; facade(int(pL - ${FACADE}. + .5), vPu, vFogW, pWn, normalize(vFogW - cameraPosition), pdist, vPt, fc, fe, fr, fm, fb); diffuseColor.rgb *= fc; pEm = fe; pRough = fr; pMetal = fm; pn = fb; }`;
