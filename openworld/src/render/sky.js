// 空: 大気の計算でできた色 + 本物の雲の形 + 太陽・月・星。まわりの明るさ（映りこみ）も、この空から作る。
import * as THREE from 'three';
import { skyAt } from './atmosphere.js';
import { SKY_GLSL, U } from './shared.js';

const W = 24, H = 28;
const FRAG = `${SKY_GLSL}
uniform sampler2D uCl; uniform vec4 uCv; uniform vec3 uMoonD; uniform vec3 uAmb; uniform float uDisk; varying vec3 vD;
float h1(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec3 stars(vec3 d) { vec3 q = d * 190., c = floor(q), f = fract(q) - .5; float r = h1(c); float s = smoothstep(.985, 1., r) * smoothstep(.34, .02, length(f - (vec3(h1(c + 3.), h1(c + 7.), h1(c + 11.)) - .5) * .5)); return mix(vec3(1., .82, .62), vec3(.72, .84, 1.), h1(c + 5.)) * s * (.3 + 2.4 * h1(c + 9.)); }
void main() {
  vec3 d = normalize(vD); float up = max(d.y, 0.); vec3 c = overcast(skyBase(d), up); float mu = dot(d, uSunD), nt = uAir.w;
  vec3 deep = vec3(.0035, .006, .015) * (1. - .55 * up); c += deep * nt; float el = asin(clamp(d.y, 0., 1.)) / 1.5708, az = atan(d.z, d.x) / 6.28318; vec3 st = stars(d) * nt * smoothstep(.02, .3, up) * .5;
  float m = dot(d, uMoonD), disk = smoothstep(.99972, .9998, m) * nt; vec3 mo = vec3(1., .96, .88) * disk * (1.5 + .5 * h1(floor(d * 260.))) + vec3(.5, .6, .8) * nt * (pow(max(m, 0.), 900.) * .1 + pow(max(m, 0.), 40.) * .012);
  c += (st * (1. - disk) + mo); c += uSunC * uDisk * (smoothstep(.99994, .99998, mu) * 60. + pow(max(mu, 0.), 2200.) * 1.1 + pow(max(mu, 0.), 260.) * .06);
  if (d.y > -.02) {
    vec2 uv = vec2(fract(az + uCv.y), clamp(el, .003, .995)); vec4 a = textureGrad(uCl, uv, vec2(.0006, 0.), vec2(0., .0015)), b = textureGrad(uCl, vec2(fract(-az * 1. + .37 - uCv.y * .6), clamp(el * .86, .003, .995)), vec2(.0006, 0.), vec2(0., .0015));
    float cov = uCv.x, k = clamp(a.r * min(1., cov * 1.9) + b.r * max(0., cov * 1.5 - .5), 0., 1.), lum = mix(a.g, b.g, step(a.r, b.r) * step(.34, cov));
    k = mix(k, 1., smoothstep(.8, 1., cov) * .93); lum = mix(lum, .5 + .3 * (a.g - .5) + .2 * (b.b - .5), smoothstep(.8, 1., cov));
    float sil = pow(max(mu, 0.), 8.), thin = 1. - k; vec3 lit = uSunC * (.09 + .17 * lum + sil * thin * 1.5 + .5 * pow(max(mu, 0.), 40.) * thin) + uAmb * (.55 + .55 * lum); lit *= mix(1., .62 + .2 * lum, uAir.z); lit += uGlow * (.5 + .5 * lum) * .55 * (1. - up * .6);
    float far = smoothstep(0., .16, up); c = mix(c, mix(c * .5 + lit * .5, lit, far), k * smoothstep(-.01, .05, d.y) * .96);
  }
  c += uGlow * exp(-up * 5.) * .8; if (d.y < 0.) c = mix(c, airLight(d) * .55, smoothstep(0., -.08, d.y)); c += (h1(d * 900.) - .5) * .0025; gl_FragColor = vec4(max(c, 0.), 1.);
}`;
export function createSky({ scene, renderer, loader, base }) {
  const mkTab = () => { const t = new THREE.DataTexture(new Uint16Array(W * H * 4), W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
  const cur = mkTab(), next = new Float32Array(W * H * 4); U.uSky.value = cur; const cloud = loader.load(base + 'sky/fair.webp'); cloud.wrapS = THREE.RepeatWrapping; cloud.colorSpace = THREE.NoColorSpace; cloud.generateMipmaps = true; cloud.minFilter = THREE.LinearMipmapLinearFilter;
  const own = { uCl: { value: cloud }, uCv: { value: new THREE.Vector4(0.5, 0, 0, 0) }, uMoonD: { value: new THREE.Vector3(0, 1, 0) }, uAmb: { value: new THREE.Color() }, uDisk: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: { ...U, ...own }, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, fog: false });
  const geo = new THREE.SphereGeometry(10, 48, 32), dome = new THREE.Mesh(geo, mat); dome.frustumCulled = false; dome.renderOrder = -10; dome.layers.enable(2); dome.onBeforeRender = () => { own.uDisk.value = 1; }; scene.add(dome);
  // 映りこみ用: 同じ空を小さく撮る（太陽の円は抜く。光のつぶつぶを防ぐ）
  const envScene = new THREE.Scene(), envMat = mat.clone(); envMat.uniforms = { ...U, ...own, uDisk: { value: 0.02 } }; envMat.vertexShader = 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }'; envScene.add(new THREE.Mesh(geo, envMat)); const pm = new THREE.PMREMGenerator(renderer); let env = null, row = H, job = null, last = { el: 99, over: 9, haze: 9, night: 9 };
  const amb = (tab) => { const s = [0, 0, 0]; for (let j = 8; j < H; j += 4) for (let i = 0; i < W; i += 3) for (let k = 0; k < 3; k++) s[k] += tab[(j * W + i) * 4 + k]; return s.map((v) => v / (5 * 8)); };
  const line = (j) => { for (let i = 0; i < W; i++) { const c = skyAt((j / (H - 1)) ** 2 * 1.5708, (i / (W - 1)) * Math.PI, job.el, job.haze), o = (j * W + i) * 4; next[o] = c[0]; next[o + 1] = c[1]; next[o + 2] = c[2]; next[o + 3] = 1; } };
  const finish = () => { const px = cur.image.data; for (let i = 0; i < px.length; i++) px[i] = THREE.DataUtils.toHalfFloat(next[i]);   // 32 ビット小数は、なめらかに読めない iPhone がある
     cur.needsUpdate = true; own.uAmb.value.setRGB(...amb(next)); const old = env; env = pm.fromScene(envScene, 0, 0.1, 100, { size: 128 }); scene.environment = env.texture; if (old) old.dispose(); };
  return {
    dome, get ready() { return !!env; },
    /** L = daylight() の結果。now = 一度に計算を終わらせる */
    update(L, dt, now = false) {
      U.uSunD.value.set(...L.sun); U.uSunC.value.setRGB(...L.color).multiplyScalar(L.key); U.uAir.value.set(L.fog, 70, L.over, L.night); U.uMist.value.setRGB(...L.mist); own.uCv.value.x = L.cloud; own.uCv.value.y = (own.uCv.value.y + dt * 0.00022) % 1; own.uMoonD.value.set(...L.moon); U.uNight.value = L.lamps; U.uWet.value = L.wet; U.uRain.value = L.rain; U.uTime.value = (U.uTime.value + dt) % 3600; U.uGlow.value.setRGB(0.024, 0.017, 0.012).multiplyScalar(L.night * (1 + L.over * 1.6)); const g = L.gold * L.day; U.uGlow.value.r += 0.21 * g; U.uGlow.value.g += 0.13 * g; U.uGlow.value.b += 0.05 * g; U.uFill.value.setRGB(...L.fill);
      const stale = Math.abs(L.el - last.el) > (Math.abs(L.el) < 0.25 ? 0.008 : 0.03) || Math.abs(L.over - last.over) > 0.12 || Math.abs(L.haze - last.haze) > 0.25; if (row >= H && (stale || now)) { job = { el: L.el, haze: L.haze }; last = { el: L.el, over: L.over, haze: L.haze }; row = 0; }
      if (row < H) { const n = now ? H : 2; for (let k = 0; k < n && row < H; k++) line(row++); if (row >= H) finish(); }
    },
    refresh() { finish(); }, onCloud(f) { const w = setInterval(() => { if (cloud.image) { clearInterval(w); f(); } }, 60); },
  };
}
