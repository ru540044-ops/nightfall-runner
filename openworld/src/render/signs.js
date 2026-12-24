// 看板と自販機の印刷: 1 枚の絵から切り出して、近くの分をまとめて 1 回で描く。夜は光る
import * as THREE from 'three';
import { BEND, ROOF } from '../world/bend.js';
import { wire } from './shared.js';

const plane = () => { const g = new THREE.PlaneGeometry(1, 1); return g; };
const AT = {}, I = [1, 0, 0, 1, 0, 0];
export function signMatrix(out, i, [, x, y, z, w, h, yaw, flat]) {
  const o = i * 16, c = Math.cos(yaw), s = Math.sin(yaw), J = BEND.on && y <= ROOF ? BEND.cell(x, z) : I, ax = J[0] * c - J[1] * s, ay = J[4] * c - J[5] * s, az = J[2] * c - J[3] * s; out.fill(0, o, o + 16); out[o] = w * ax; out[o + 1] = w * ay; out[o + 2] = w * az;
  if (flat) { out[o + 4] = -h * (J[0] * s + J[1] * c); out[o + 5] = -h * (J[4] * s + J[5] * c); out[o + 6] = -h * (J[2] * s + J[3] * c); out[o + 9] = 1; } else { const l = Math.hypot(ax, az) || 1; out[o + 5] = h; out[o + 8] = -az / l; out[o + 10] = ax / l; } BEND.to(x, y, z, AT); out[o + 12] = AT.x; out[o + 13] = AT.y; out[o + 14] = AT.z; out[o + 15] = 1;
}
/** sheet = { size, draw(c), rect(id) → [u, v, w, h], cap, dim }。tex があれば、その絵を借りて使う */
export function createSigns(scene, sheet, key, layer = 0) {
  let tex = sheet.tex; if (!tex) { const cv = document.createElement('canvas'); cv.width = sheet.size; cv.height = sheet.tall || sheet.size; sheet.draw(cv.getContext('2d')); tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; }
  const g = plane(), rect = new THREE.InstancedBufferAttribute(new Float32Array(sheet.cap * 4), 4); g.setAttribute('aRect', rect);
  const mat = wire(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, alphaTest: 0.4 }), 'sign' + key, { edit(s) {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRect; varying float vFlat;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = aRect.xy + uv * aRect.zw; vFlat = step(.5, abs(instanceMatrix[1].z) + abs(instanceMatrix[1].x));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFlat;').replace('#include <emissivemap_fragment>', `totalEmissiveRadiance = diffuseColor.rgb * mix(mix(.12, ${(sheet.k || 1.7).toFixed(2)}, uNight), 0., vFlat) * mix(1., .5, uNight * smoothstep(.3, .85, dot(diffuseColor.rgb, vec3(.2126, .7152, .0722))));${sheet.dim ? ` if (vMapUv.y < ${(1 - sheet.dim).toFixed(3)}) totalEmissiveRadiance = diffuseColor.rgb * .25 * uNight;` : ''}${sheet.box ? ` if (vMapUv.x > ${sheet.box[0].toFixed(4)} && vMapUv.y > ${sheet.box[1].toFixed(4)} && vMapUv.x < ${sheet.box[2].toFixed(4)} && vMapUv.y < ${sheet.box[3].toFixed(4)}) totalEmissiveRadiance = diffuseColor.rgb * .12 * uNight;` : ''}`);
  } });
  const mesh = new THREE.InstancedMesh(g, mat, sheet.cap); mesh.count = 0; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.layers.set(layer); scene.add(mesh);
  return { mesh, tex, dispose() { scene.remove(mesh); mesh.dispose(); g.dispose(); mat.dispose(); if (!sheet.tex) tex.dispose(); }, set(list) { const n = Math.min(list.length, sheet.cap); for (let i = 0; i < n; i++) { signMatrix(mesh.instanceMatrix.array, i, list[i]); rect.array.set(sheet.rect(list[i][0]), i * 4); } mesh.count = n; mesh.instanceMatrix.needsUpdate = rect.needsUpdate = true; } };
}
