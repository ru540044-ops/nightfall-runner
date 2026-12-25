// 屋上の床の絵（シェーダー）: 防水の紙の継ぎ目・四角い板・塗り・つぎはぎ・雨のしみ。床の情報 = [種類, 乱数, 向き, 0]（world/real/roof.js）
import { layerOf } from '../world/jp/layers.js';

const ID = layerOf('roof'), PH = layerOf('concrete');
export const ROOF_TEST = `pL > ${ID - 0.5} && pL < ${ID + 0.5}`;
export const ROOF_MAP = `
  float ya = vEx.z / 255. * 3.14159, sd = vEx.y, kd = floor(vEx.x + .5); vec2 rq = vec2(vFogW.x * cos(ya) - vFogW.z * sin(ya), vFogW.x * sin(ya) + vFogW.z * cos(ya)), rx = dFdx(rq), ry = dFdy(rq), rw = max(sqrt(rx * rx + ry * ry), vec2(.004));
  vec3 rp = min(texture(uPh, vec3(rq / 5., ${PH}.)).rgb * uPg[${PH}], vec3(2.)); vec3 rc = vPt * mix(vec3(1.), rp, .75) * (.98 + .34 * vn(rq * .13 + sd)); float n2 = vn(rq * .55 + sd * 3.), n3 = vn(rq * 2.3 + sd);
  vec2 pz = vec2(4.3, 3.1), pc = floor(rq / pz + sd), pf = fract(rq / pz + sd); float ph1 = hh(pc + sd), pin = step(pf.x, .3 + .6 * hh(pc + 4.)) * step(pf.y, .3 + .6 * hh(pc + 9.)); rc *= mix(1., ph1 < .14 ? .68 : ph1 < .24 ? 1.24 : 1., pin);
  if (kd < 1.5) rc *= 1. - (kd < .5 ? .32 : .2) * (1. - pul(rq.y / 1.05, 0., .95, rw.y / 1.05)) - .16 * (1. - pul(rq.x / 9.4 + hh(vec2(floor(rq.y / 1.05), sd)), 0., .992, rw.x / 9.4));
  else if (kd < 2.5) rc *= 1. - .3 * (1. - pul(rq.x / 1.2, 0., .955, rw.x / 1.2) * pul(rq.y / 1.2, 0., .955, rw.y / 1.2)) + .1 * (hh(floor(rq / 1.2)) - .5) * (1. - smoothstep(.3, .8, rw.x / 1.2));
  else rc *= mix(vec3(1.), vec3(.62, .82, .68), .75 - .5 * smoothstep(.55, .75, n2));
  rc = mix(rc, rc * .66, smoothstep(.62, .85, n2 * .75 + n3 * .25) * .6); diffuseColor.rgb *= rc; pRough = mix(.9, .55, smoothstep(.6, .8, n2) * .6); pn = (texture(uPn, vec3(rq / 5., ${PH}.)).xy * 2. - 1.) * .6 * (1. - smoothstep(30., 90., pdist));`;
