// 犬の 3D。1 匹 = 約 2,000 三角形の丸みのある体（assets/dog/dog.json）。10 匹でも本体はドローコール 1 回。
//  - 毛: 近くの犬（7 m・3 匹まで）だけ、少しずつふくらませた皮を重ねて毛並みに見せる（1 回の描画）
//  - 歩く・走る・しっぽを振る・見回す動きはシェーダー（limb-shader.js）。色は 3 種（きつね色・灰色・白）
import { linRGB } from './home-surface.js';
import { DOG_RIG, patchLimbs, depthMaterial } from './limb-shader.js';
import { bytesOf } from './home-models.js';

export const COATS = [[0xc08a52, 0x4a3222, 0xefdcb8], [0x9a958e, 0x45403a, 0xe2ddd2], [0xefe6d6, 0xa07c56, 0xfaf5ea]];   // [毛, 濃い所, 薄い所]
export const SHELLS = 7, SHELL_DOGS = 3, SHELL_R = 7;

export function decodeDog(e, atobFn) {
  const i8 = (s) => Float32Array.from(new Int8Array(bytesOf(s, atobFn).buffer), (x) => x / 127);
  return { pos: Float32Array.from(new Int16Array(bytesOf(e.v, atobFn).buffer), (x) => (x / 32767) * e.ext), nor: i8(e.nr), w: i8(e.w), k: Float32Array.from(bytesOf(e.k, atobFn), (x) => x / 255), idx: new Uint16Array(bytesOf(e.i, atobFn).buffer) };
}
/** 毛を重ねる犬（近い順）。list = 距離の配列 */
export const furry = (list, r = SHELL_R, max = SHELL_DOGS) => list.map((d, i) => [d, i]).filter((q) => q[0] < r).sort((a, b) => a[0] - b[0]).slice(0, max).map((q) => q[1]);

const NOISE = `
  float nrH(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float nrN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(nrH(i), nrH(i + vec3(1,0,0)), f.x), mix(nrH(i + vec3(0,1,0)), nrH(i + vec3(1,1,0)), f.x), f.y), mix(mix(nrH(i + vec3(0,0,1)), nrH(i + vec3(1,0,1)), f.x), mix(nrH(i + vec3(0,1,1)), nrH(i + vec3(1,1,1)), f.x), f.y), f.z); }\n`;
// 毛並み: 体の向きに沿って伸ばした細かいまだらで、色と凸凹に見せる。皮の層では、まだらの高い所だけを残す
const FRAG = `{ float st = nrN(vP * vec3(150., 38., 58.) + vec3(0., vP.z * 9., 0.)), bg = nrN(vP * 7.);
  if (vS > 0. && (vK.w > .1 || st * .75 + nrN(vP * vec3(240., 80., 110.)) * .4 < .2 + vS * .62)) discard;
  vec3 c = mix(mix(vT, vL, vK.z), vD, vK.y); c *= (.62 + .6 * st) * (.84 + .32 * bg) * (.76 + .34 * vS + .14 * step(vS, 0.)); diffuseColor.rgb = mix(c, vec3(.012), step(.1, vK.w)); }\n`;

export function createDogView({ X, n = 10, data = null, doc = globalThis.document }) {
  let root = null, geos = [], mats = [], body = null, shell = null, dummy = null, clock = 0, last = 0; const gait = Array.from({ length: n }, () => ({ mv: 0, neck: 0 })), uClock = { value: 0 };
  function make() {
    const kit = X.kit(), scene = X.scene(); if (!kit || !scene || !data) return false;
    const d = decodeDog(data, doc ? (s) => doc.defaultView.atob(s) : undefined), at = (a, k) => new kit.Attribute(a, k), V = (a) => ({ value: new kit.Vec3(...a) }), U = { uFront: V(data.piv.front), uBack: V(data.piv.back), uTail: V(data.piv.tail), uNeck: V(data.piv.neck), uClock };
    const shared = { position: at(d.pos, 3), normal: at(d.nor, 3), aW: at(d.w, 4), aK: at(d.k, 4) }, depth = depthMaterial(kit, DOG_RIG, U, 'dog'); mats = [depth]; root = new kit.Group(); dummy = new kit.Group();
    const mk = (cap, fur) => {
      const g = new kit.Geometry(), m = new kit.Std({ roughness: 0.95, metalness: 0 }); for (const [k, a] of Object.entries(shared)) g.setAttribute(k, a); g.setIndex(Array.from(d.idx));
      patchLimbs(m, { attrs: DOG_RIG.attrs + 'attribute vec3 iT; attribute vec3 iD; attribute vec3 iL; attribute float iS;', pose: DOG_RIG.pose }, U, {
        vary: 'varying vec3 vP; varying vec4 vK; varying vec3 vT; varying vec3 vD; varying vec3 vL; varying float vS;\n', varyMain: ' vP = position; vK = aK; vT = iT; vD = iD; vL = iL; vS = iS; { float fc = smoothstep(.8, .93, position.z) * aK.x; float ln = iS * (.02 + .042 * smoothstep(.4, .8, position.y) * (1. - aK.x * .5)) * (1. - aK.w) * (1. - .88 * fc); nrP += normalize(nrN + vec3(0., -.55 * iS, 0.)) * ln; }\n',
        fragHead: NOISE, frag: FRAG, key: 'dog' });
      const im = new kit.Inst(g, m, cap), IA = im.instanceMatrix.constructor; for (const [k, s] of [['iA', 4], ['iT', 3], ['iD', 3], ['iL', 3], ['iS', 1]]) g.setAttribute(k, new IA(new Float32Array(cap * s), s));
      im.frustumCulled = false; im.receiveShadow = true; im.castShadow = !fur; if (!fur) im.customDepthMaterial = depth; im.count = 0; root.add(im); geos.push(g); mats.push(m); return im;
    };
    body = mk(n, false); shell = mk(SHELLS * SHELL_DOGS, true); scene.add(root); return true;
  }
  const C = COATS.map((c) => c.map(linRGB));
  function put(im, i, d, g, s) {
    const a = im.geometry.attributes, c = C[(d.id || 0) % C.length], q = 1 + (((d.id || 0) * 37) % 7) * 0.014; dummy.position.set(d.x, d.y, d.z); dummy.rotation.y = d.yaw; dummy.scale.setScalar(q); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
    a.iA.array.set([d.phase * 2.4, g.mv, g.neck, d.state === 'chase' ? 2 : d.state === 'patrol' ? 4 : 9], i * 4); a.iT.array.set(c[0], i * 3); a.iD.array.set(c[1], i * 3); a.iL.array.set(c[2], i * 3); a.iS.array[i] = s;
  }
  const flush = (im, k) => { im.count = k; im.visible = k > 0; if (!k) return; im.instanceMatrix.needsUpdate = true; for (const q of ['iA', 'iT', 'iD', 'iL', 'iS']) im.geometry.attributes[q].needsUpdate = true; };
  return {
    // dogs = 犬の配列（id x y z yaw phase state）。show = 描くか。まだ作れなければ false
    update(dogs, show) {
      if (!root && !make()) return false; root.visible = !!show; if (!show) return true;
      const now = globalThis.performance ? performance.now() / 1000 : 0, dt = Math.min(0.1, Math.max(0, now - last)), k = Math.min(1, dt * 7); last = now; clock = (clock + dt) % 1000; uClock.value = clock; const pl = X.player && X.player(), P = pl && pl.p, list = dogs.slice(0, n);
      list.forEach((d, i) => { const g = gait[i], run = d.state === 'chase'; g.mv += ((d.state === 'idle' ? 0 : run ? 0.62 : 0.38) - g.mv) * k; g.neck += ((run ? 0.32 : 0) - g.neck) * k; put(body, i, d, g, 0); }); flush(body, list.length);
      let m = 0; for (const i of P ? furry(list.map((d) => Math.hypot(d.x - P.x, d.y - P.y, d.z - P.z))) : []) for (let s = 1; s <= SHELLS; s++) put(shell, m++, list[i], gait[i], s / SHELLS); flush(shell, m); return true;
    },
    get meshCount() { return root ? (body.visible ? 1 : 0) + (shell.visible ? 1 : 0) : 0; }, get ready() { return !!root; },
    dispose() { if (root) { root.removeFromParent(); for (const q of [...mats, ...geos]) q.dispose(); for (const im of [body, shell]) im.dispose && im.dispose(); } root = body = shell = null; geos = []; mats = []; },
  };
}
