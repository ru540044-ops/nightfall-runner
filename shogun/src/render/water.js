// 川と堀の水。深い所ほど暗く、空が映る
import * as THREE from 'three';
import { SIZE } from '../world/map.js';
import { riverAt, moatAt, moatSet, riverX, heightAt, WATER } from '../world/ground.js';
import { clock } from './soldier-mat.js';
export function createWater(scene) {
  const mat = new THREE.MeshStandardMaterial({ color: '#34504c', roughness: 0.07, metalness: 0, transparent: true, envMapIntensity: 1.5 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = clock;
    s.vertexShader = 'attribute float aDepth; varying float vDepth; varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDepth = aDepth; vP = position;');
    s.fragmentShader = `uniform float uTime; varying float vDepth; varying vec3 vP;
vec2 wave(vec2 p, vec2 d, float f, float v) { return d * cos(dot(p, d) * f + uTime * v) ; }\n` + s.fragmentShader
      .replace('#include <map_fragment>', 'float foam = smoothstep(0.05, 0.0, vDepth) * 0.4; diffuseColor.rgb = mix(mix(vec3(0.16, 0.2, 0.13), vec3(0.03, 0.075, 0.075), smoothstep(0.02, 0.3, vDepth)), vec3(0.42), foam * 0.35); diffuseColor.a = smoothstep(-0.01, 0.2, vDepth) * 0.9;')
      .replace('#include <normal_fragment_maps>', `vec2 q = vP.xz; vec2 k = wave(q, vec2(0.8, 0.6), 9.0, 1.6) + wave(q, vec2(-0.5, 0.86), 13.0, 2.1) + wave(q, vec2(0.2, -0.98), 23.0, 3.0) * 0.7 + wave(q, vec2(-0.93, 0.36), 31.0, 2.6) * 0.5;
normal = normalize((viewMatrix * vec4(k.x * 0.03, 1.0, k.y * 0.03, 0.0)).xyz);`);
  };
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 1;
  scene.add(mesh);
  let key = '';
  return (s) => {
    const k = [...moatSet(s)].join();
    if (k === key && mesh.userData.s === s) return;
    key = k; mesh.userData.s = s;
    const P = [], D = [], cell = (x, z, h) => { for (const [a, b] of [[0, 0], [0, h], [h, 0], [h, 0], [0, h], [h, h]]) { P.push(x + a, WATER, z + b); D.push(WATER - heightAt(s, x + a, z + b)); } };
    for (let z = -0.5; z < SIZE - 0.5; z += 0.25) for (let x = -0.5; x < SIZE - 0.5; x += 0.25) if (Math.max(riverAt(s, x + 0.12, z + 0.12), moatAt(s, x + 0.12, z + 0.12)) > 0.04) cell(x, z, 0.25);
    for (const [a, b] of [[-50, -0.5], [SIZE - 0.5, SIZE + 50]]) for (let z = a; z < b; z += 0.5) { const c = Math.round(riverX(z) * 2) / 2; for (let x = c - 2; x < c + 2; x += 0.5) cell(x, z, 0.5); }
    mesh.geometry.dispose();
    const g = mesh.geometry = new THREE.BufferGeometry(), up = new Float32Array(P.length);
    for (let i = 1; i < up.length; i += 3) up[i] = 1;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(up, 3)); g.setAttribute('aDepth', new THREE.BufferAttribute(new Float32Array(D), 1));
  };
}
