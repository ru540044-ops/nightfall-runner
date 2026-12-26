// 地面: 1 枚のなめらかな面。草・土・森の土・岩・川底の写真を、マスの種類で混ぜる
import * as THREE from 'three';
import { SIZE, CENTER, FOREST, ROCK } from '../world/map.js';
import { heightAt, cover, riverAt, moatAt, moatSet, noise } from '../world/ground.js';
import { FRAG } from './material.js';
const STEP = 0.4, smooth = THREE.MathUtils.smoothstep;
function lines() {
  const a = [];
  for (let v = -1; v < SIZE + 0.2; v += STEP) a.push(v);
  const out = [];
  for (let d = 0.7, v = a.at(-1); v < SIZE + 62; d *= 1.3) out.push((v += Math.min(d, 6)));
  const pre = out.map((v) => SIZE - 1 - v).reverse();
  return [...pre, ...a, ...out];
}
export function createTerrain(scene, assets) {
  const xs = lines(), n = xs.length, count = n * n;
  const g = new THREE.BufferGeometry(), pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), wei = new Float32Array(count * 4), idx = new Uint32Array((n - 1) * (n - 1) * 6);
  for (let j = 0, k = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; idx.set([a, a + n, a + 1, a + 1, a + n, a + n + 1], k); k += 6; }
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aWeight', new THREE.BufferAttribute(wei, 4));
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uLayers = { value: assets.layers }; s.uniforms.uNormals = { value: assets.normals };
    s.vertexShader = 'attribute vec4 aWeight; varying vec4 vW; varying vec3 vP; varying float vUp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = aWeight; vP = position; vUp = normal.y;');
    s.fragmentShader = `varying vec4 vW; varying vec3 vP; varying float vUp;\n${FRAG}
vec3 lay(float l, vec2 uv) { return texture(uLayers, vec3(uv, l)).rgb; }
float gB;\n` + s.fragmentShader
      .replace('#include <map_fragment>', `vec2 uv = vP.xz; float big = lay(10.0, uv * 0.023).g * 2.6, mid = lay(7.0, uv * 0.11).g * 2.4;
vec3 grass = mix(lay(6.0, uv * 0.47), lay(6.0, uv.yx * 0.17 + 0.3), 0.45);
grass *= mix(vec3(0.72, 0.86, 0.62), vec3(1.32, 1.2, 0.82), clamp(big * 0.9 + mid * 0.45 - 0.35, 0.0, 1.0));
vec3 dirt = mix(lay(7.0, uv * 0.5), lay(7.0, uv.yx * 0.19), 0.4), leaf = lay(8.0, uv * 0.45) * 0.95, rock = mix(lay(9.0, uv * 0.36), lay(9.0, uv.yx * 0.11), 0.4), bed = lay(10.0, uv * 0.6) * 0.62;
float grain = (lay(9.0, uv * 0.7).g - 0.16) * 1.5 + (mid - 0.45) * 0.5;
vec4 w = smoothstep(0.36, 0.64, vW + vec4(grain)); w.y = max(w.y, smoothstep(0.80, 0.66, vUp + grain * 0.12));
vec3 c = mix(grass, leaf, w.x); c = mix(c, dirt, w.z); c = mix(c, rock, w.y); c = mix(c, bed, smoothstep(0.3, 0.6, vW.w + grain * 0.4));
c *= 1.0 - 0.45 * smoothstep(0.35, 0.8, vW.w); gB = max(w.y, w.z * 0.6);
diffuseColor.rgb *= c;`)
      .replace('#include <normal_fragment_maps>', `vec3 nt = mix(texture(uNormals, vec3(vP.xz * 0.47, 6.0)).xyz, texture(uNormals, vec3(vP.xz * 0.36, 9.0)).xyz, gB) * 2.0 - 1.0; normal = bump(normal, nt, vP.xz * vec2(1.0, 1.0), -vViewPosition);`);
  };
  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = true; mesh.frustumCulled = false;
  scene.add(mesh);
  let last = null;
  const y = (i, j) => pos[(Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))) * 3 + 1];
  /** 土が見える所: 本陣の庭・建物のまわり・敵の陣・そこへ続く道 */
  function dirtAt(s, x, z) {
    let v = 1 - smooth(Math.hypot(x - CENTER, z - CENTER), 1.6, 3.4);
    for (const b of s.buildings) if (b.type !== 'honjin') { const d = Math.max(Math.abs(b.x - x), Math.abs(b.z - z)); if (d < 1.3) v = Math.max(v, (1 - smooth(d, 0.45, 1.25)) * 0.62); }
    const c = s.camp;
    if (c) {
      v = Math.max(v, 1 - smooth(Math.hypot(x - c.x, z - c.z), 1.8, 3.2));
      const dx = c.x - CENTER, dz = c.z - CENTER, l = Math.hypot(dx, dz), t = Math.min(1, Math.max(0, ((x - CENTER) * dx + (z - CENTER) * dz) / (l * l))), bend = Math.sin(t * 7) * 0.8;
      const d = Math.abs(((x - CENTER) * dz - (z - CENTER) * dx) / l + bend);
      if (t > 0 && t < 1) v = Math.max(v, (1 - smooth(d, 0.3, 1.1)) * 0.6);
    }
    return v + (noise(x * 0.5, z * 0.5) - 0.62) * 0.55;
  }
  function vertex(s, i, j) {
    const k = j * n + i, x = xs[i], z = xs[j], inside = x > -1 && z > -1 && x < SIZE && z < SIZE;
    pos[k * 3] = x; pos[k * 3 + 1] = heightAt(s, x, z); pos[k * 3 + 2] = z;
    wei[k * 4] = inside ? cover((a, b) => s.map.tiles[b * SIZE + a] === FOREST, x, z) : smooth(noise(x * 0.09, z * 0.09), 0.42, 0.7) * 0.62 * smooth(Math.max(-x, x - SIZE, -z, z - SIZE), 0, 6);
    wei[k * 4 + 1] = inside ? cover((a, b) => s.map.tiles[b * SIZE + a] === ROCK, x, z) : 0;
    wei[k * 4 + 2] = inside ? dirtAt(s, x, z) : 0;
    wei[k * 4 + 3] = Math.max(riverAt(s, x, z), moatAt(s, x, z) * 0.9);
  }
  const normal = (i, j) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(n - 1, j + 1), nx = (y(a, j) - y(b, j)) / (xs[b] - xs[a]), nz = (y(i, c) - y(i, d)) / (xs[d] - xs[c]), l = Math.hypot(nx, 1, nz); nor.set([nx / l, 1 / l, nz / l], (j * n + i) * 3); };
  const first = xs.findIndex((v) => v >= -1);
  const near = (v, r, up) => Math.min(n - 1, Math.max(0, first + (up ? Math.ceil : Math.floor)((v + 1 + (up ? r : -r)) / STEP)));
  return {
    /** 変わった所だけ作り直す。変わったら true */
    update(s) {
      const camp = s.camp ? s.camp.x * 100 + s.camp.z : 0, key = `${s.map.version}|${s.version}|${camp}`;
      if (last?.s === s && last.key === key) return false;
      const spots = [], all = last?.s !== s || last.camp !== camp, built = new Set(s.buildings.map((b) => b.z * SIZE + b.x)), moat = moatSet(s);
      if (!all) { for (let k = 0; k < SIZE * SIZE; k++) if (s.map.tiles[k] !== last.tiles[k] || built.has(k) !== last.built.has(k) || moat.has(k) !== last.moat.has(k)) spots.push(k); }
      const box = (f) => { if (all) { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) f(i, j); } else for (const k of spots) { const x = k % SIZE, z = Math.floor(k / SIZE); for (let j = near(z, 1.6); j <= near(z, 1.6, true); j++) for (let i = near(x, 1.6); i <= near(x, 1.6, true); i++) f(i, j); } };
      box((i, j) => vertex(s, i, j)); box(normal);
      for (const a of ['position', 'normal', 'aWeight']) g.attributes[a].needsUpdate = true;
      last = { s, key, camp, tiles: s.map.tiles.slice(), built, moat };
      return true;
    },
    /** 地面の高さ（描いている面の上） */
    y(x, z) {
      const fx = first + (x + 1) / STEP, fz = first + (z + 1) / STEP, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
      return (y(i, j) * (1 - u) + y(i + 1, j) * u) * (1 - v) + (y(i, j + 1) * (1 - u) + y(i + 1, j + 1) * u) * v;
    },
  };
}
