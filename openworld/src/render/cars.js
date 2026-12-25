// 車の描画: 車種ごとに 1 回（近い車は細かい形、遠い車は簡単な形）。車輪の回転・ハンドル・ライトは頂点の計算で動かす
import { BEND } from '../world/bend.js';
import * as THREE from 'three';
import { KIND, carBody } from '../cars/body.js';
import { MODELS } from '../cars/models.js';
import { wire } from './shared.js';

/** 橋の上の車: 下の土地の坂に、かたむけない */
const LEVEL = [0, 0];
const VERT = `attribute vec2 aAx; attribute vec4 aCol; attribute vec3 iP; attribute vec4 iS; varying vec3 vPt; flat varying float vK; varying vec3 vCp; flat varying vec4 vS;
vec3 wheelTurn(vec3 p, bool pos) { if (aAx.y < .5) return p; vec3 c = pos ? vec3(0., uWheelRX.x, aAx.x) : vec3(0.); vec3 q = p - c; float a = iS.x, s = sin(a), k = cos(a); q.yz = vec2(q.y * k - q.z * s, q.y * s + q.z * k); if (aAx.y > 1.5) { float hx = pos ? sign(p.x) * uWheelRX.y : 0.; q.x -= hx; float b = iS.y; s = sin(b); k = cos(b); q.xz = vec2(q.x * k + q.z * s, -q.x * s + q.z * k); q.x += hx; } return q + c; }`;
const FRAG = `varying vec3 vPt; flat varying float vK; varying vec3 vCp; flat varying vec4 vS;`;
const COLOR = `float ck = vK - 100.; if (vS.w > 7.5 && vCp.z < uCab.x && vCp.z > uCab.y && abs(vCp.x) < uCab.z && vCp.y > .3) discard; diffuseColor.rgb = vPt; float cR = .5, cM = 0.; vec3 cE = vec3(0.); float brake = vS.z, code = vS.w, onH = step(.5, mod(code, 2.)), bl = step(.5, fract(uTime * 1.5)), tl = floor(mod(code / 2., 4.));
if (ck < .5) { cR = .3; cM = .25; } else if (ck < 1.5) cR = .7; else if (ck < 2.5) { cR = .04; diffuseColor.rgb = vec3(.012, .016, .018); } else if (ck < 3.5) { cR = .16; cM = 1.; }
else if (ck < 4.5) { cR = .12; float ring = smoothstep(.0, .5, abs(fract(vCp.y * 22.) - .5)); cE = vPt * mix(.06, 5., onH) * mix(.6, 1., ring); diffuseColor.rgb *= .6; } else if (ck < 5.5) { cR = .2; cE = vPt * (onH * .75 + brake * 2.6 + .05); diffuseColor.rgb *= .5; }
else if (ck < 6.5) { cR = .25; cE = vPt * (tl == 1. || tl == 3. ? bl * 3.4 : .02); diffuseColor.rgb = vec3(.32, .2, .1); } else if (ck < 7.5) { cR = .25; cE = vPt * (tl == 2. || tl == 3. ? bl * 3.4 : .02); diffuseColor.rgb = vec3(.32, .2, .1); }
else if (ck < 8.5) cR = .92; else if (ck < 9.5) { cR = .28; cM = .85; } else if (ck < 10.5) cR = .95; else if (ck < 11.5) cE = vPt * (uCab.w > .5 ? (tl == 3. ? 5. * step(.5, fract(uTime * 2.2 + step(0., vCp.x) * .5)) : .12) : mix(.3, 2.4, uNight)); else if (ck < 12.5) cR = .4; else { cR = .06; diffuseColor.rgb = vec3(.02, .026, .03); cE = vPt * uNight * .85 * (.6 + .4 * smoothstep(1.8, 2.7, vCp.y)); }`;
/** 車種ごとの値。x 窓の前・y 窓の後ろ・z 室内の幅・w 緊急の車か */
const UNI = 'uniform vec4 uCab; uniform vec2 uWheelRX;\n';
// 警察の車の塗り分け: 日本は下が黒・上が白、アメリカは黒い車体に白いドアと屋根
const TWO = { police: 'if (ck < .5) diffuseColor.rgb = mix(vec3(.011, .012, .014), vec3(.82), smoothstep(-.004, .004, vCp.y - .74 - .02 * vCp.z));', cruiser: 'if (ck < .5) { float dr = step(.6, abs(vCp.x)) * step(-1.02, vCp.z) * step(vCp.z, .95) * step(vCp.y, .985); diffuseColor.rgb = mix(vec3(.011, .012, .014), vec3(.82), max(dr, step(1.3, vCp.y))); }' };
export function createCarView(scene, { cap = 60, clear = false, near = 38 } = {}) {
  const sets = new Map(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), col = new THREE.Color();
  function material(o, kind) {
    const m = wire(clear ? new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.04 }) : new THREE.MeshStandardMaterial(), 'car' + (TWO[kind] ? kind : '') + clear, { edit(s) {
      const cab = o.cab || [0, 0, 0, 0]; s.uniforms.uCab = { value: new THREE.Vector4(cab[0] - 0.06, cab[3] + 0.05, o.W * 0.93, o.siren || kind === 'police' || kind === 'cruiser' ? 1 : 0) }; s.uniforms.uWheelRX = { value: new THREE.Vector2(o.R, o.bike ? 0 : o.W - (o.in ?? 0.1)) }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + UNI + VERT).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = wheelTurn(normal, false);').replace('#include <begin_vertex>', 'vec3 transformed = wheelTurn(position, true); vK = floor(aCol.a * 255. + .5); vPt = vK == 100. ? iP * aCol.r : pow(aCol.rgb, vec3(2.2)); vCp = position; vS = iS;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + UNI + FRAG).replace('#include <map_fragment>', COLOR + (TWO[kind] || '')).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = min(1., cR);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = cM;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = cE;').replace('#include <clearcoat_pars_fragment>', '#include <clearcoat_pars_fragment>'); if (clear) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat = ck < .5 || ck > 11.5 ? 1. : 0.;');
    } }); return m;
  }
  function build(kind) {
    const o = MODELS[kind], mat = material(o, kind), mk = (fine) => { const g = (o.build || carBody)(o, fine), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(g.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(g.nor, 4, true)); geo.setAttribute('aAx', new THREE.BufferAttribute(g.uv, 2)); geo.setAttribute('aCol', new THREE.BufferAttribute(g.col, 4, true)); geo.setIndex(new THREE.BufferAttribute(g.idx, 1)); const paint = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3), state = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); geo.setAttribute('iP', paint); geo.setAttribute('iS', state); const m = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return { m, paint, state }; };
    const s = { o, fine: mk(true), far: mk(false) }; sets.set(kind, s); return s;
  }
  return {
    sets, /** 先に形を作っておく（初めて見えた時に、画面が止まらないように） */ warm(kind) { if (!sets.has(kind)) build(kind); }, begin() { for (const s of sets.values()) s.fine.m.count = s.far.m.count = 0; },
    /** 1 台分。c = { kind, x, y, z, yaw, pitch, lean, color, roll, steer, brake, lights, turn(-1 左・1 右・2 両方) } */
    add(c, dist = 0) { const s = sets.get(c.kind) || build(c.kind), t = dist < near ? s.fine : s.far, i = t.m.count; if (i >= cap) return; const y = c.y || 0, h = c.deck ? LEVEL : BEND.tilt(c.x, y, c.z, c.yaw), hp = h[0], hr = s.o.bike ? 0 : h[1]; E.set((c.pitch || 0) + hp, BEND.yaw(c.x, y, c.z, c.yaw), (c.lean || 0) + hr); Q.setFromEuler(E); t.m.setMatrixAt(i, M4.compose(BEND.to(c.x, y, c.z, P), Q, S)); col.setHex(c.color); t.paint.setXYZ(i, col.r, col.g, col.b); t.state.setXYZW(i, c.roll || 0, c.steer || 0, c.brake || 0, (c.lights ? 1 : 0) + 2 * (c.turn === -1 ? 1 : c.turn === 1 ? 2 : c.turn === 2 ? 3 : 0) + (c.open ? 8 : 0)); t.m.count = i + 1; },
    end() { for (const s of sets.values()) for (const t of [s.fine, s.far]) if (t.m.count) { t.m.instanceMatrix.needsUpdate = t.paint.needsUpdate = t.state.needsUpdate = true; } }, KIND,
  };
}
