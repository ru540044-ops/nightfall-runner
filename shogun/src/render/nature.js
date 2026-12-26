// 木・草・岩。木と草は、本物の木をいろいろな角度から撮った絵（trees.webp）を、見る向きに合わせて出す
import * as THREE from 'three';
import { SIZE, CENTER, GRASS, FOREST, ROCK } from '../world/map.js';
import { heightAt, noise, outside, riverX } from '../world/ground.js';
import { clock } from './soldier-mat.js';
/** 絵の段と、木の高さを 1 とした半径・中心（shogun/tools/bake-trees.mjs が出した値） */
const KIND = { firA: [0, 0.492, 0.498], firB: [1, 0.507, 0.497], matsu: [2, 0.741, 0.497], leaf: [3, 0.749, 0.496], sakura: [4, 0.749, 0.496] };
const rand = (n) => { const h = Math.sin(n * 91.7) * 43758.5; return h - Math.floor(h); };
const VERT = `attribute vec4 aSpot; attribute vec4 aLook; uniform vec3 uFrom; uniform float uFlat; uniform float uTime; uniform float uNear; varying vec2 vCell; varying float vShade; varying float vClear;
vec3 gRight; vec3 gUp; vec3 gTo;
vec3 billboard() {
  vec3 c = aSpot.xyz + vec3(0.0, aLook.z, 0.0), to = uFlat > 0.5 ? uFrom : normalize(cameraPosition - c);
  float grass = step(4.5, aLook.x); gTo = to;
  gRight = normalize(vec3(to.z, 0.0, -to.x)); gUp = cross(to, gRight);
  float yaw = atan(to.x, to.z) - aLook.w, col = mod(floor(yaw / 1.5708 + 0.5), 4.0) + (to.y > 0.62 ? 4.0 : 0.0);
  col = mix(col, aLook.w, grass);
  vCell = (vec2(col, 5.0 - aLook.x) + uv * 0.985 + 0.0075) / vec2(8.0, 6.0);
  vShade = mix(0.6 + 0.5 * uv.y, 0.9 + 0.2 * uv.y, grass);
  vClear = uFlat > 0.5 ? 1.0 : smoothstep(0.5, 0.78, distance(cameraPosition, c) / uNear);
  float sway = sin(uTime * 1.3 + aSpot.x * 0.9 + aSpot.z * 0.7) * uv.y * uv.y * 0.02 * (1.0 + grass);
  return c + (gRight * (position.x + sway) + gUp * position.y) * aLook.y * 2.0;
}\n`;
function billboards(scene, assets, max, shadow) {
  const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('normal', quad.attributes.normal); g.setAttribute('uv', quad.attributes.uv);
  const spot = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), look = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), tint = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  g.setAttribute('aSpot', spot); g.setAttribute('aLook', look); g.setAttribute('aTint', tint);
  const uNear = { value: 20 }, uFrom = { value: new THREE.Vector3(0, 1, 0) }, wire = (s, flat) => { Object.assign(s.uniforms, { uFrom, uFlat: { value: flat }, uTime: clock, uAtlas: { value: assets.trees }, uNear }); };
  const mat = new THREE.MeshLambertMaterial({ alphaTest: 0.4, alphaToCoverage: true });
  mat.onBeforeCompile = (s) => {
    wire(s, 0);
    s.vertexShader = `attribute vec3 aTint; varying vec3 vTint;\n${VERT}` + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 world = billboard(); vTint = aTint; vec3 objectNormal = normalize(gRight * position.x * 1.5 + gUp * (position.y * 1.1 + 0.25) + gTo * 0.55 + vec3(0.0, 0.35 + step(4.5, aLook.x) * 6.0, 0.0));').replace('#include <begin_vertex>', 'vec3 transformed = world;');
    s.fragmentShader = 'uniform sampler2D uAtlas; varying vec2 vCell; varying float vShade; varying float vClear; varying vec3 vTint;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec4 tx = texture2D(uAtlas, vCell); diffuseColor = vec4(tx.rgb * vTint * vShade, tx.a * vClear);').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  depth.onBeforeCompile = (s) => {
    wire(s, 1);
    s.vertexShader = VERT + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = billboard();');
    s.fragmentShader = 'uniform sampler2D uAtlas; varying vec2 vCell; varying float vShade;\n' + s.fragmentShader.replace('#include <map_fragment>', 'if (texture2D(uAtlas, vCell).a < 0.45) discard;');
  };
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.castShadow = shadow; mesh.customDepthMaterial = depth;
  scene.add(mesh);
  let n = 0;
  return {
    mesh, uFrom, uNear,
    begin() { n = 0; },
    add(kind, x, y, z, h, turn, c) {
      if (n >= max) return;
      const [row, r, mid] = KIND[kind] || [5, 0.5, 0.42];
      spot.setXYZW(n, x, y, z, 0); look.setXYZW(n, row, h * r, h * mid, turn); tint.setXYZ(n, c[0], c[1], c[2]); n++;
    },
    end() { g.instanceCount = n; for (const a of [spot, look, tint]) a.needsUpdate = true; },
  };
}
export function createNature(scene, assets, ground, rockMaterial) {
  const near = billboards(scene, assets, 1400, true), far = billboards(scene, assets, 2600, false), grass = billboards(scene, assets, 2600, false);
  // 小さい石は、本物の岩の形だと重いので、でこぼこの玉で代わりをする
  const pebble = new THREE.IcosahedronGeometry(0.5, 1), pp = pebble.attributes.position;
  for (let i = 0; i < pp.count; i++) { const k = 0.72 + 0.5 * rand(Math.round(pp.getX(i) * 40) * 3 + Math.round(pp.getY(i) * 40) * 7 + Math.round(pp.getZ(i) * 40)); pp.setXYZ(i, pp.getX(i) * k, pp.getY(i) * k * 0.8 + 0.3, pp.getZ(i) * k); }
  pebble.computeVertexNormals();
  const rocks = [...assets.rocks, pebble].map((g) => {
    const n = g.attributes.position.count, p = g.attributes.position, uv = new Float32Array(n * 2), c = new Float32Array(n * 3).fill(1), l = new Float32Array(n).fill(9);
    for (let i = 0; i < n; i++) { uv[i * 2] = p.getX(i) * 0.9 + p.getZ(i) * 0.5; uv[i * 2 + 1] = p.getY(i) * 0.9 + p.getZ(i) * 0.4; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aLayer', new THREE.BufferAttribute(l, 1));
    const m = new THREE.InstancedMesh(g, rockMaterial, 260); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m;
  });
  const o = new THREE.Object3D();
  let last = null, key = '';
  const shade = (k, a = 0.22) => { const v = 1.5 + (rand(k) - 0.5) * a * 2, w = (rand(k + 5) - 0.5) * 0.16; return [v * (1 + w), v, v * (0.92 - w)]; };
  function hills(s) {
    far.begin();
    for (let i = 0; i < 7000; i++) {
      const x = -48 + rand(i) * (SIZE + 96), z = -48 + rand(i + 0.37) * (SIZE + 96), out = outside(x, z);
      if (out < 1.2 || out > 46 || noise(x * 0.09, z * 0.09) < 0.36 + rand(i + 3) * 0.1 || Math.abs(x - riverX(z)) < 2.4) continue;
      const pine = noise(x * 0.05 + 40, z * 0.05) > 0.5, kind = rand(i + 7) > 0.985 ? 'sakura' : pine ? (rand(i + 1) > 0.5 ? 'firA' : 'firB') : 'leaf';
      far.add(kind, x, heightAt(s, x, z) - 0.05, z, (pine ? 2.3 : 1.7) * (0.75 + rand(i + 2) * 0.6), rand(i + 4) * 6.28, kind === 'sakura' ? [1, 1, 1] : shade(i, 0.3));
    }
    far.end();
  }
  return {
    parts: { grass, near },
    /** 日の向きと、カメラの近さ（手前の木を消して、見たい所をふさがない） */
    look(dir, dist) { near.uFrom.value.copy(dir); near.uNear.value = far.uNear.value = grass.uNear.value = dist; },
    update(s) {
      if (last !== s) hills(s);
      const k = `${s.map.version}|${s.version}|${s.camp ? s.camp.x + s.camp.z * 50 : 0}`;
      if (last === s && key === k) return;
      last = s; key = k;
      near.begin(); grass.begin();
      const counts = rocks.map(() => 0), taken = new Set(s.buildings.map((b) => b.z * SIZE + b.x));
      for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
        const i = z * SIZE + x, t = s.map.tiles[i];
        if (t === FOREST) {
          const pine = noise(x * 0.21, z * 0.21 + 7) > 0.48;
          for (let q = 0; q < 1 + Math.ceil(s.map.amount[i] / 2.5); q++) {
            const r = i * 3.1 + q, px = x + (rand(r) - 0.5) * 0.95, pz = z + (rand(r + 0.5) - 0.5) * 0.95, kind = pine ? (rand(r + 1) > 0.5 ? 'firA' : 'firB') : rand(r + 1) > 0.9 ? 'matsu' : 'leaf';
            near.add(kind, px, ground.y(px, pz) - 0.04, pz, (pine ? 1.95 : 1.35) * (0.72 + rand(r + 2) * 0.55), rand(r + 3) * 6.28, shade(r));
          }
        } else if (t === ROCK) {
          for (let q = 0; q < 1 + Math.ceil(s.map.amount[i] / 4); q++) {
            const r = i * 2.3 + q * 7, w = q ? 3 : Math.floor(rand(r) * 3), px = x + (rand(r + 1) - 0.5) * 0.8, pz = z + (rand(r + 2) - 0.5) * 0.8, k2 = (q ? 0.42 : 0.85) * (0.7 + rand(r + 3) * 0.6);
            if (counts[w] >= 260) continue;
            o.position.set(px, ground.y(px, pz) - 0.08, pz); o.rotation.set((rand(r + 4) - 0.5) * 0.4, rand(r + 5) * 6.28, (rand(r + 6) - 0.5) * 0.4); o.scale.set(k2, k2 * (0.8 + rand(r + 7) * 0.6), k2); o.updateMatrix(); rocks[w].setMatrixAt(counts[w]++, o.matrix);
          }
        } else if (t === GRASS && !taken.has(i)) {
          const far2 = Math.hypot(x - CENTER, z - CENTER), camp = s.camp ? Math.hypot(x - s.camp.x, z - s.camp.z) : 9;
          for (let q = 0; q < 4; q++) {
            const r = i * 4.7 + q * 1.3, px = x + rand(r) - 0.5, pz = z + rand(r + 1) - 0.5;
            if (far2 < 3.4 || camp < 3 || rand(r + 2) > 0.62 * noise(px * 0.4, pz * 0.4) + 0.2) continue;
            grass.add('grass', px, ground.y(px, pz), pz, 0.2 + rand(r + 3) * 0.16, [1, 4, 6][Math.floor(rand(r + 4) * 3)], [2.9, 2.75, 1.55]);
          }
        }
      }
      // 城の庭の桜と松
      for (const [x, z, k2, h] of [[-3.1, 2.5, 'sakura', 1.35], [3.2, -2.4, 'sakura', 1.5], [-2.9, -2.8, 'matsu', 1.1], [5.4, 6.1, 'sakura', 1.6], [-6.2, 4.9, 'sakura', 1.45]]) {
        const px = CENTER + x, pz = CENTER + z;
        if (!s.buildings.some((b) => b.type !== 'honjin' && Math.hypot(b.x - px, b.z - pz) < 1.1)) near.add(k2, px, ground.y(px, pz) - 0.03, pz, h, x * 2, k2 === 'sakura' ? [1.05, 1, 1.02] : [1.2, 1.25, 1]);
      }
      near.end(); grass.end();
      rocks.forEach((m, w) => { m.count = counts[w]; m.instanceMatrix.needsUpdate = true; });
    },
  };
}
