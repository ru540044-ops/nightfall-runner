// まいたお金の絵: 1 枚・ひとつかみ・帯つきの札束・札束の山。形ごとに 1 回で描く。お札の柄は、このゲームだけの架空の柄を計算で描く（画像なし）
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BEND } from '../world/bend.js';
import { LIFE } from '../play/cash-rules.js';
import { wire } from './shared.js';

const L = 0.25, W = 0.118, UP = new THREE.Vector3(0, 1, 0), TINT = { jp: [0xdcc9a0, 0x5e4126], us: [0xbfd0b4, 0x2c5a3a] };
/** aK = 0 お札の表・1 札束の横（紙の重なり）・2 帯 */
const mark = (g, k) => { const n = g.attributes.position.count, a = new Float32Array(n); if (typeof k === 'function') { const N = g.attributes.normal; for (let i = 0; i < n; i++) a[i] = k(N.getY(i)); } else a.fill(k); g.setAttribute('aK', new THREE.BufferAttribute(a, 1)); return g; };
/** 少し丸まったお札 1 枚。curl = 丸まり */
function bill(x, y, z, yaw, curl, tip = 0) {
  const g = new THREE.PlaneGeometry(L, W, 6, 1).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (L / 2); p.setY(i, curl * u * u + 0.004 * Math.sin(u * 4 + yaw)); } g.computeVertexNormals(); g.rotateZ(tip); g.rotateY(yaw); g.translate(x, y, z); return mark(g, 0);
}
const wad = (x, y, z, yaw) => { const h = 0.046, a = mark(new THREE.BoxGeometry(L, h, W), (ny) => (Math.abs(ny) > 0.5 ? 0 : 1)), b = mark(new THREE.BoxGeometry(0.034, h + 0.004, W + 0.004), 2); return [a, b].map((g) => g.translate(0, h / 2, 0).rotateY(yaw).translate(x, y, z)); };
export const SHAPES = {
  one: () => [bill(0, 0.004, 0, 0, 0.022)],
  fan: () => [0, 1, 2, 3, 4, 5].map((i) => bill(Math.cos(i * 2.4) * 0.09, 0.004 + i * 0.007, Math.sin(i * 2.4) * 0.09, i * 1.9, 0.012 + (i % 3) * 0.014, ((i % 3) - 1) * 0.05)),
  wad: () => wad(0, 0, 0, 0),
  pile: () => { const out = []; for (let y = 0; y < 3; y++) for (let i = 0; i < 3 - y; i++) for (let k = 0; k < 2; k++) out.push(...wad((k - 0.5) * (L + 0.012), y * 0.048, (i - (2 - y) / 2) * (W + 0.01), ((i * 7 + k * 3 + y * 5) % 5) * 0.03 - 0.06)); return out; },
};
/** 形をつくる。どの点の向きも長さ 1 */
export function cashGeo(k) { const g = mergeGeometries(SHAPES[k]()), n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)); if (l > 0.5) n.setXYZ(i, n.getX(i) / l, n.getY(i) / l, n.getZ(i) / l); else n.setXYZ(i, 0, 1, 0); } return g; }

const GLSL = `
float cashLine(float d, float w) { return 1. - smoothstep(w * .5, w, abs(d)); }
vec3 cashFace(vec2 u) {
  vec2 q = abs(u * 2. - 1.); float fr = step(.9, max(q.x, q.y)) * (1. - step(.965, max(q.x, q.y))), body = 1. - step(.9, max(q.x, q.y));
  float ov = length((u - vec2(.3, .5)) * vec2(3.9, 2.4)), seal = length((u - vec2(.76, .34)) * vec2(5.2, 2.45)), wave = sin((u.y + .05 * sin(u.x * 24.)) * 90.) * .5 + .5;
  float k = fr * .85 + body * (.1 + .13 * wave) + body * (cashLine(ov - .74, .07) * .8 + smoothstep(.7, .15, ov) * .42 + smoothstep(.5, .4, seal) * .55 + step(.6, u.x) * step(.62, u.y) * step(u.x, .92) * step(u.y, .8) * .7);
  return mix(uPaper, uInk, clamp(k, 0., .92));
}`;
export function createCashView(scene) {
  const uPaper = { value: new THREE.Color() }, uInk = { value: new THREE.Color() }, mat = wire(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, side: THREE.DoubleSide }), 'cash', { edit(s) {
    s.uniforms.uPaper = uPaper; s.uniforms.uInk = uInk; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying float vK; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aK; vQ = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vK; varying vec2 vQ; uniform vec3 uPaper; uniform vec3 uInk;${GLSL}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vK > 1.5 ? vec3(.86, .83, .76) : vK > .5 ? uPaper * (.62 + .3 * step(.5, fract(vQ.y * 9.))) : cashFace(vQ);');
  } });
  const M = {}, of = (k, cap) => { if (M[k]) return M[k]; const m = new THREE.InstancedMesh(cashGeo(k), mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = k === 'wad' || k === 'pile'; m.receiveShadow = true; m.visible = false; scene.add(m); return (M[k] = m); };
  const T = new THREE.Matrix4(), P = new THREE.Vector3(), Z = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), E = new THREE.Euler(), A = new THREE.Vector3(), O = { x: 0, y: 0, z: 0 }; let had = false, land = '';
  return {
    /** 国ごとのお札の色 */ tint(id) { if (land === id) return; land = id; uPaper.value.set(TINT[id][0]); uInk.value.set(TINT[id][1]); },
    /** see(x, z) = 画面に入るか */
    draw(pile, see) {
      if (!pile.count && !had) return; had = pile.count > 0; for (const k in M) M[k].count = 0;
      for (const q of pile.pool) {
        if (!q.on || q.t < 0 || !see(q.x, q.z)) continue; pile.at(q, O); const k = Math.min(1, q.t / q.sec), air = 1 - k, old = q.t - q.sec - LIFE + 1.6, paper = q.k === 'one' || q.k === 'fan', s = old > 0 ? Math.max(0.01, 1 - old / 1.6) : 1, m = of(q.k, pile.pool.length);
        BEND.to(O.x, O.y + (old > 0 && paper ? old * 0.5 : 0) + 0.006 + q.seed * 0.004, O.z, P); BEND.up(q.x, q.y, q.z, A); Q.setFromUnitVectors(UP, A); if (k < 1) { const w = q.t * (paper ? 7 : 5) + q.seed * 20; E.set(Math.sin(w) * 1.2 * Math.min(1, air * 3), q.yaw + (paper ? w * 0.35 * air : 0), Math.cos(w * 0.8) * 0.9 * Math.min(1, air * 3)); } else E.set(0, q.yaw, 0); m.setMatrixAt(m.count++, T.compose(P, Q.multiply(R.setFromEuler(E)), Z.setScalar(s)));
      }
      for (const k in M) { M[k].visible = M[k].count > 0; if (M[k].count) M[k].instanceMatrix.needsUpdate = true; }
    },
  };
}
