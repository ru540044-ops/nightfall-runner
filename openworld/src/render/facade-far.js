// 本物の街の壁のうち、近くでも遠くでも同じに見せる所（シェーダー）: 窓の表・足もとと頭の飾り・ガラスに映る街・遠くから見た窓の列
// 近くの壁（facade.js）と、地平線の箱（horizon.js）の両方が使う。遠くの窓は「1 画素の広さで平均」するので、ちらつかない
import { STYLES, STYLE_NAMES } from '../world/real/styles.js';

const T = STYLE_NAMES.map((n) => STYLES[n]), N = T.length, f = (v) => (Number.isInteger(v) ? v + '.' : String(v));
export const vec4s = (g) => `vec4[${N}](${T.map((t) => `vec4(${g(t).map(f).join(',')})`).join(',')})`;
export const FACADE_FAR = `
const vec4 FWIN[${N}] = ${vec4s((t) => t[3])};
const vec4 FDIM[${N}] = ${vec4s((t) => [t[0], t[1], t[5], t[7]])};   // 間口・階の高さ・くぼみ・種類
const vec2 FZON[${N}] = vec2[${N}](${T.map((t) => `vec2(${f(t[9])}, ${f(t[8])})`).join(',')});   // 飾りの種類・窓の無い割合
float bx(float v, float a, float b, float w) { return smoothstep(a - w, a + w, v) * (1. - smoothstep(b - w, b + w, v)); }
/** 1 ごとにくり返す帯 a..b が、広さ w の中に入る割合 */
float pul(float x, float a, float b, float w) { vec2 e = vec2(x - .5 * w, x + .5 * w), i = floor(e) * (b - a) + clamp(fract(e) - a, 0., b - a); return (i.y - i.x) / w; }
/** 1 本だけの帯 a..b が、広さ w の中に入る割合 */
float band(float v, float a, float b, float w) { return clamp((min(v + .5 * w, b) - max(v - .5 * w, a)) / w, 0., 1.); }
/** 足もとと頭の飾りの、階の数 */
vec2 zones(int s, float floors, float seed) { float k = FZON[s].x; if (k < .5 || floors < 4.5) return vec2(0.); if (k > 1.5) return vec2(1., 0.); if (fract(seed * .137) < .16) return vec2(0.); return vec2(floors > 16. ? 3. : floors > 8. ? 2. : 1., floors > 20. ? 3. : floors > 8. ? 2. : 1.); }
/** 壁に、足もと・帯・頭の石を付ける。col = たての溝の強さ（0..1） */
vec3 dress(int s, vec2 p, vec2 fw, float floors, float seed, vec3 wall, out float groove) {
  float k = FZON[s].x; groove = 0.; if (k < .5 || floors < .5) return wall; vec2 z = zones(s, floors, seed); float w = max(fw.y, .012);
  if (k > 1.5) { wall = mix(wall, wall * .5 + vec3(.012, .01, .009), band(p.y, -9., 0., w) * step(.5, z.x)); if (k > 2.5 && fract(seed * .31) > .55) wall *= 1. - .34 * pul(p.x / 4., 0., .25, max(fw.x, .02) / 4.); return wall * (1. - .18 * band(p.y, floors + .02, floors + .1, w)); }
  vec3 st = mix(vec3(.5, .455, .385), wall * 1.12, .34); float lo = band(p.y, -9., z.x, w) * step(.5, z.x), hi = band(p.y, floors - z.y, 999., w) * step(.5, z.y), up = floors - z.y;
  wall = mix(wall, st, max(lo, hi)); groove = max(hi * step(1.5, z.y), step(.62, fract(seed * .211)) * .6);
  if (z.x > .5) { wall *= 1. - .42 * (band(p.y, z.x - .13, z.x - .01, w) + band(p.y, up - .13, up - .01, w)); wall = mix(wall, st * 1.16, band(p.y, z.x - .01, z.x + .13, w) + band(p.y, up - .01, up + .15, w)); }
  wall *= 1. - .4 * band(p.y, floors - .06, floors + .06, w); return mix(wall, st * 1.12, band(p.y, floors + .06, floors + .4, w));
}
/** 窓や壁のガラスに映る、向かいの街。r = はね返った向き */
vec3 townRef(vec3 r, float seed, float fine) {
  float az = atan(r.z, r.x) * 7. + seed, id = floor(az), h = hh(vec2(id, 3.7)), edge = .06 + .34 * h, day = dot(uSunC, vec3(.3, .5, .2)); vec3 b = mix(vec3(.2, .155, .115), vec3(.4, .345, .27), fract(h * 7.3)); float w = step(.42, fract(r.y * 46.)) * step(.3, fract(az * 9.));
  b *= mix(.78, 1. - .5 * w, fine); b = mix(b, vec3(.12, .115, .11), smoothstep(-.12, -.4, r.y)); return b * day * .19 * (1. - smoothstep(edge - .02, edge + .02, r.y));
}
vec3 paneOf(vec3 tint) { return tint * 1.25 + .05; }
vec3 barOf(vec3 tint, float seed) { return fract(seed * .173) < .4 ? vec3(.36, .355, .34) : tint * .5 + .03; }
/** 街の灯りの照り返し（下ほど明るい）。近くと遠くの箱で同じ */
vec3 cityGlow(float gy) { return vec3(1., .8, .62) * (.07 + .17 * exp(-max(gy, 0.) * .055)) * uNight; }
/** 遠くから見た壁。win = ガラスの割合 */
void farWall(int s, vec2 p, vec2 fw, float floors, float seed, vec3 wall, vec3 tint, float groove, out vec3 col, out vec3 em, out float win) {
  vec4 R = FWIN[s], D = FDIM[s]; vec2 w = max(fw, vec2(.004)); float body = band(p.y, 0., floors, w.y), k = 1. - smoothstep(.3, .8, max(w.x, w.y)); vec3 pane = vec3(.13, .15, .165);
  if (D.w > 2.5 && D.w < 3.5) { float bar = 1. - pul(p.x, .04, .96, w.x) * pul(p.y, .03, .97, w.y); col = paneOf(tint) * (.88 + .24 * mix(.5, hh(floor(p) + seed), k)); col *= 1. - .3 * pul(p.y, 0., R.z, w.y); col = mix(col, barOf(tint, seed), bar * .85); win = body * (1. - bar * .85); col = mix(wall, col, body); }
  else if (D.w > .5 && D.w < 1.5) { win = pul(p.y, .37, .97, w.y) * pul(p.x, .025, .975, w.x) * body; col = mix(wall * .98, wall * .3, win); win *= .4; }
  else {
    float gx = pul(p.x, max(R.x - .05, 0.), min(R.y + .05, 1.), w.x) * body; wall *= 1. - (D.w > 3.5 && D.w < 4.5 ? .45 : .36 * groove) * gx; win = pul(p.x, R.x, R.y, w.x) * pul(p.y, R.z, R.w, w.y) * body * mix(1. - FZON[s].y, step(FZON[s].y, hh(floor(p) + seed * 1.7)), k);
    if (D.w > 4.5 && D.w < 5.5) wall *= 1. + .3 * pul(p.x, R.x - .06, R.y + .06, w.x) * (pul(p.y, R.w, R.w + .08, w.y) + pul(p.y, R.z - .05, R.z, w.y)); col = mix(wall, pane, win);
  }
  float on = mix(mix(.34, step(.56, hh(floor(p / vec2(5., 3.)) + seed)) * .8, 1. - smoothstep(1.2, 3.5, max(w.x, w.y))), step(hh(floor(p) + seed * 17.3), .1 + .42 * uNight), k); vec3 lamp = mix(vec3(1., .64, .32), vec3(1., .86, .66), mix(.5, hh(floor(p) + 3.1), k)); if (D.w > 2.5 && D.w < 3.5) { float room = hh(vec2(floor(p.x / 4.), floor(p.y)) + seed); on = mix(.3, step(.7, room) * (.6 + .4 * hh(floor(p))), 1. - smoothstep(.8, 2.4, max(w.x, w.y * 2.))); } em = lamp * win * on * .36 * uNight;
}`;
