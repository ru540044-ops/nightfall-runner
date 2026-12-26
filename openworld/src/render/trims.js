// 近くのビルの出っぱりを、まとめて 1 回で描く: 箱の使い回し。種類ごとの絵（エアコンの羽・室外機の丸・日よけのしま）は計算で描く。場所は world/real/trim.js
import * as THREE from 'three';
import { createTrimList, expandTrims } from '../world/real/trim.js';
import { wire } from './shared.js';

/** 段ごとの、近さ m と、箱の数の上限 */
export const TRIM_TIER = { low: [24, 500], mid: [42, 1700], high: [66, 4200], ultra: [90, 7500] };
/** 壁の側の面を除いた箱: x = -0.5..0.5、y = 0..1、z = 0（壁）..1（外） */
function boxGeo() { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0.5); const ix = [...g.index.array], n = g.attributes.normal, keep = []; for (let i = 0; i < ix.length; i += 3) if (n.getZ(ix[i]) > -0.5) keep.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(keep); g.deleteAttribute('uv'); return g; }
const VERT = 'attribute vec4 aDim; attribute vec3 aTint; varying vec3 vBx; flat varying vec4 vDm; flat varying vec3 vTi; varying vec3 vBn; uniform vec4 uTrim;';
const FRAG = `varying vec3 vBx; flat varying vec4 vDm; flat varying vec3 vTi; varying vec3 vBn; float tRough = .82, tMetal = 0.; vec3 tEm = vec3(0.);
float t1(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
vec3 trimColor() {
  vec3 c = vTi, m = vBx * vDm.xyz; float k = vDm.w, front = step(.5, vBn.z), top = step(.5, vBn.y), under = step(.5, -vBn.y); vec2 w = max(fwidth(m.xy), vec2(.001));
  if (k < .5) { float n = t1(floor(m.xy * 9.) + floor(vFogW.xz)); c *= .93 + .12 * n; c *= 1. - .16 * front * step(vBx.y, .22); }
  else if (k < 1.5) { float g = smoothstep(.35, .65, fract(m.y * 21.)); c *= front > .5 ? (vBx.y > .68 ? mix(.45, 1., g) : mix(1., .78 + .22 * g, step(abs(vBx.x), .42))) : .9 - .3 * step(.5, fract(m.y * 14.)) * (1. - top); tRough = .55; }
  else if (k < 2.5) { if (front > .5) { vec2 q = vec2(m.x + vDm.x * .13, m.y - vDm.y * .5); float r = length(q), a = atan(q.y, q.x), R = vDm.y * .41; float fan = smoothstep(R, R - .012, r); c = mix(c, c * mix(.13, .42, step(.5, fract(a * 1.59 + r * 5.)) * .6 + step(.62, fract(r * 34.))), fan * (1. - step(r, .05))); c *= 1. - .35 * step(vDm.x * .36, m.x) * step(.5, fract(m.y * 18.)); } else c *= .86; tRough = .5; }
  else if (k < 3.5) { c *= .92 + .16 * step(.965, fract(vFogW.y / 1.9)); tRough = .5; }
  else if (k < 4.5) { float s = step(.5, fract(m.x / .42)); c = mix(c, vec3(.66, .63, .56), s * step(.34, t1(vTi.xy * 91.))); if (under > .5) c *= .45; tRough = .95; c *= .9 + .1 * sin(m.x * 7.); }
  else if (k < 5.5) { tRough = .38; tMetal = .45; }
  else { tRough = .4; tMetal = .3; if (under > .5 && vBx.z > .55) tEm = vec3(1., .74, .42) * 6. * uNight; }
  return c * mix(.66, 1., smoothstep(0., .3, vBx.z + .3 * front)) * mix(1., .7, under);
}`;
export function createTrims(scene, tier) {
  const [reach, cap] = TRIM_TIER[tier.id] || TRIM_TIER.mid, g = boxGeo(), list = createTrimList(cap), dim = new THREE.InstancedBufferAttribute(list.d, 4), tint = new THREE.InstancedBufferAttribute(list.c, 3), own = { uTrim: { value: new THREE.Vector4(0, 0, 0, reach) } }; g.setAttribute('aDim', dim); g.setAttribute('aTint', tint);
  const mat = wire(new THREE.MeshStandardMaterial({ color: 0xffffff }), 'trims', { edit(s) {
    Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvBn = normal; vDm = aDim; vTi = aTint; if (aDim.w > 3.5 && aDim.w < 4.5 && normal.y > .5) objectNormal = vec3(0., 1., .72); if (aDim.w > 2.5 && aDim.w < 3.5) objectNormal = vec3(position.x * 2. * aDim.x, 0., max(normal.z, .35) * aDim.z);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBx = position; if (aDim.w > 3.5 && aDim.w < 4.5) transformed.y = mix(transformed.y, transformed.y * .28, transformed.z); transformed.z *= 1. - smoothstep(.82, 1., distance(instanceMatrix[3].xyz, uTrim.xyz) / uTrim.w);');
    s.fragmentShader = s.fragmentShader.replace('void main() {', FRAG + '\nvoid main() {').replace('#include <map_fragment>', 'diffuseColor.rgb = trimColor();').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = tMetal;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += tEm;');
  } });
  const mesh = new THREE.InstancedMesh(g, mat, cap); mesh.instanceMatrix = new THREE.InstancedBufferAttribute(list.m, 16); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = tier.id === 'high' || tier.id === 'ultra'; scene.add(mesh); let x = 1e9, y = 0, z = 0, dirty = true; const E = own.uTrim.value;
  const up = (a, n, k) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * k); a.needsUpdate = true; };
  return {
    mesh, reach, touch() { dirty = true; },
    /** near = 近くの区画（walls = 壁の表）。目が 4 m 動くか、区画が変わった時だけ、並べ直す */
    update(e, near, on) { E.x = e.x; E.y = e.y; E.z = e.z; if (!on) { mesh.count = 0; mesh.visible = false; dirty = true; return; } if (!dirty && Math.hypot(e.x - x, e.y - y, e.z - z) < 4) return; dirty = false; x = e.x; y = e.y; z = e.z; const L = []; for (const c of near) if (c.walls?.length && Math.abs(c.x - x) < reach + 26 && Math.abs(c.z - z) < reach + 28) L.push(c.walls); expandTrims(L, x, y, z, reach, list); mesh.count = list.n; mesh.visible = list.n > 0; if (list.n) { up(mesh.instanceMatrix, list.n, 16); up(dim, list.n, 4); up(tint, list.n, 3); } },
  };
}
