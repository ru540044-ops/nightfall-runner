// 葉の材質（絵は world/jp/leaves.js が起動時に 1 回だけ描く）。風でゆれて、裏から日が透ける。
import * as THREE from 'three';
import { paintLeaves } from '../world/jp/leaves.js';
import { wire } from './shared.js';

export function createLeaves() {
  const p = paintLeaves(document), t = new THREE.DataTexture(new Uint8Array(p.data.buffer), p.width, p.height); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  const mat = wire(new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, side: THREE.DoubleSide, alphaTest: 0.42 }), 'leaf', { edit(s) {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCol; varying vec3 vPt; varying float vPf; uniform float uTime; uniform float uRain;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvPt = pow(aCol.rgb, vec3(2.2)); vPf = step(127.5, aCol.a * 255.);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float lw = uTime * 1.3; transformed += vec3(sin(lw + position.x * .7 + position.y), .4 * sin(lw * 1.7 + position.z), cos(lw * .8 + position.z * .6)) * (.03 + .05 * uRain) * smoothstep(0., 3., position.y); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPt; varying float vPf;').replace('#include <map_fragment>', '#include <map_fragment>\n{ vec2 lz = vMapUv * vec2(1024., 768.); float lm = max(0., log2(max(length(dFdx(lz)), length(dFdy(lz))))); diffuseColor.a = clamp(diffuseColor.a * (1. + lm * .28), 0., 1.); diffuseColor.rgb *= vPt; float sk = uSnow * smoothstep(-.2, .75, normalize((vec4(normalize(vNormal), 0.) * viewMatrix).xyz).y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .83, .9), sk * .8); }')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ vec3 lv = normalize(vFogW - cameraPosition); float th = pow(max(dot(lv, uSunD), 0.), 3.) * .5 + .12; reflectedLight.directDiffuse += diffuseColor.rgb * diffuseColor.rgb * 2.2 * uSunC * th * .35; }\ntotalEmissiveRadiance += diffuseColor.rgb * vPf * uNight * vec3(1., .82, .78) * .5;');
  } });
  const at = (a, k, n) => new THREE.BufferAttribute(a, k, n);
  return { material: mat, mesh(g, x, z) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', at(g.pos, 3)); geo.setAttribute('normal', at(g.nor, 4, true)); geo.setAttribute('uv', at(g.uv, 2)); geo.setAttribute('aCol', at(g.col, 4, true)); geo.setIndex(at(g.idx, 1)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(...g.ball), g.ball[3]); const m = new THREE.Mesh(geo, mat); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); return m; } };
}
