// 画面: レンダラー・太陽の影・にじむ光・色の仕上げ
import * as THREE from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// 安全網: 壊れた値（NaN・無限）が 1 点でもあると、にじむ光が画面全体に広げて真っ黒になる。読む時に取りのぞく。比べる式は機種によって省かれるので、ビットで見る
const SAFE = 'vec3 safe(vec3 c) { return any(equal(floatBitsToUint(c) & uvec3(0x7f800000u), uvec3(0x7f800000u))) ? vec3(0.) : clamp(c, 0., 512.); }';
const FINAL = { name: 'OwFinal', uniforms: { tDiffuse: { value: null }, uE: { value: 1 }, uT: { value: 0 }, uN: { value: 0 }, uSpeed: { value: 0 }, uSat: { value: 1.08 }, uGold: { value: 0 }, /** 外の昼 0..1: 明るい所と暗い所の差を付ける */ uDay: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `${SAFE}
uniform sampler2D tDiffuse; uniform float uE; uniform float uT; uniform float uN; uniform float uSpeed; uniform float uSat; uniform float uGold; uniform float uDay; varying vec2 vUv;
vec3 rrt(vec3 v) { vec3 a = v * (v + .0245786) - .000090537, b = v * (.983729 * v + .4329510) + .238081; return a / b; }
vec3 aces(vec3 c) { const mat3 A = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777), B = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602); return clamp(B * rrt(A * c), 0., 1.); }
void main() {
  vec2 q = vUv - .5; vec3 c = safe(texture2D(tDiffuse, vUv).rgb);
  if (uSpeed > .02) { vec3 s = c; for (int i = 1; i < 6; i++) s += safe(texture2D(tDiffuse, vUv - q * dot(q, q) * float(i) * .055 * uSpeed).rgb); c = s / 6.; }
  c *= uE * mix(vec3(1.), vec3(1.055, 1., .925), uGold); vec3 t = aces(c * (.72 + .08 * uDay)); float l = dot(t, vec3(.2126, .7152, .0722)); t = mix(vec3(l), t, uSat); t = mix(t, t * t * (3. - 2. * t), .16 + .3 * uDay); t += vec3(-.007, -.001, .011) * uDay * (1. - l) * (1. - l); t += vec3(-.004, 0., .009) * uN * (1. - l);
  t *= 1. - dot(q, q) * mix(.32, .55, uN); t = mix(t * 12.92, 1.055 * pow(max(t, 0.), vec3(.41667)) - .055, step(.0031308, t)); float n = fract(sin(dot(gl_FragCoord.xy + uT, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(t + (n - .5) * .012, 1.);
}` };
export function createView(canvas, tier) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.12, 30000); scene.fog = new THREE.FogExp2(0xffffff, 0.0004); camera.rotation.order = 'YXZ';
  const sun = new SunLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(tier.shadow, tier.shadow); sun.shadow.camera.far = tier.reach; sun.shadow.normalBias = 0.035; sun.shadow.bias = -0.00025; sun.shadow.radius = 1.6; scene.add(sun);
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: tier.samples }), composer = new EffectComposer(renderer, target), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.7, 1.1), final = new ShaderPass(FINAL), pick = bloom.materialHighPassFilter; pick.fragmentShader = pick.fragmentShader.replace('void main()', SAFE + '\nvoid main()').replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = texture2D( tDiffuse, vUv ); texel.rgb = safe( texel.rgb );'); composer.addPass(new RenderPass(scene, camera)); if (tier.bloom) composer.addPass(bloom); composer.addPass(final); let scale = 1;
  const resize = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, r = Math.min(devicePixelRatio || 1, tier.dpr) * scale; renderer.setPixelRatio(r); renderer.setSize(w, h, false); composer.setPixelRatio(r); composer.setSize(w, h); if (tier.bloom) bloom.setSize(w * r * 0.5, h * r * 0.5); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  resize(); addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
  sun.layers.enable(1); let room = null, deep = 1;
  return {
    /** 家の中の見え方。{ expo 明るさの倍率, env 空の映りこみ } か null */ set room(v) { room = v; }, get room() { return room; }, /** 日なたと影の差の強さ（空から見る本物の街は強く） */ set deep(v) { deep = v; },
    renderer, scene, camera, sun, bloom, final, resize, setScale(s) { scale = s; resize(); },
    light(L) { sun.position.set(...L.dir); sun.color.setRGB(...L.color); sun.intensity = L.key; final.uniforms.uE.value = L.expo; final.uniforms.uN.value = L.night; final.uniforms.uGold.value = room ? 0 : L.gold; final.uniforms.uDay.value = room ? 0 : deep * (1 - L.night) * (1 - 0.6 * L.over); bloom.strength = 0.07 + 0.36 * L.lamps; bloom.threshold = 3 - 2 * L.lamps; scene.environmentIntensity = 0.9 + 0.52 * L.night; if (room) { final.uniforms.uE.value = L.expo * room.expo; scene.environmentIntensity = room.env; bloom.threshold = 2.2; } },
    draw(dt, speed = 0) { final.uniforms.uT.value = (final.uniforms.uT.value + dt * 60) % 997; final.uniforms.uSpeed.value = speed; renderer.info.reset(); composer.render(dt); },
  };
}
