import { Color, Mesh, ShaderMaterial, SphereGeometry, BackSide, Vector3, DataTexture } from 'three';
import { SKY } from '../../config/atmosphere.js';

// 昼夜兼用の空ドーム 1 枚（three の Sky アドオンは使わない = 軽い）。
// 昼: 地平線の霞 → 天頂の青、太陽円盤。夜: 濃紺の天頂、地平線上の紫の光害の帯、月と暈。地平線はフォグ色に溶ける。ディザで帯状ムラを防ぐ
const VERT = `varying vec3 vDir;
void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vDir = wp.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * wp; gl_Position.z = gl_Position.w; }`;
const FRAG = `uniform vec3 uZen, uHor, uGlow, uFog, uSun, uMoon, uSkyTint; uniform float uNight, uHasSky; uniform sampler2D uSky;
varying vec3 vDir;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec3 d = normalize(vDir); float h = d.y, up = clamp(h, 0.0, 1.0);
  vec3 col = mix(uHor, uZen, pow(up, 0.45));
  col += uGlow * exp(-max(h, 0.0) * 7.0);
  float day = 1.0 - uNight, vis = step(0.0, h);
  // 昼の空は夕焼けの写真（equirect）。太陽の円盤はその写真に含まれるので解析的な円盤は切る
  vec2 suv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
  col = mix(col, texture2D(uSky, suv).rgb * uSkyTint, uHasSky * day);
  day *= 1.0 - uHasSky;
  float sd = dot(d, uSun);
  col += vis * day * (vec3(1.0, 0.95, 0.82) * (smoothstep(0.9993, 0.9997, sd) * 3.0 + pow(max(sd, 0.0), 220.0) * 0.5) + vec3(1.0, 0.85, 0.6) * pow(max(sd, 0.0), 12.0) * 0.12);
  float md = dot(d, uMoon);
  float disc = smoothstep(0.99986, 0.99991, md), limb = 0.78 + 0.22 * smoothstep(0.99986, 0.99998, md);
  col += vis * uNight * (vec3(1.0, 0.96, 0.88) * disc * limb * 3.2 + vec3(0.55, 0.62, 0.9) * (pow(max(md, 0.0), 900.0) * 0.18 + pow(max(md, 0.0), 60.0) * 0.035));
  col = mix(uFog, col, smoothstep(-0.015, 0.09, h));
  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createSkyDome(scene) {
  const sun = new Vector3(...SKY.sunDir).normalize(), moon = new Vector3(...SKY.moonDir).normalize();
  const mat = new ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { uZen: { value: new Color() }, uHor: { value: new Color() }, uGlow: { value: new Color() }, uFog: { value: new Color() }, uSun: { value: sun }, uMoon: { value: moon }, uNight: { value: 0 }, uHasSky: { value: 0 }, uSky: { value: new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1) }, uSkyTint: { value: new Color(1, 1, 1) } },
  });
  const mesh = new Mesh(new SphereGeometry(100, 32, 16), mat);
  mesh.renderOrder = -10; mesh.frustumCulled = false;
  mesh.onBeforeRender = (r, s, cam) => mesh.position.copy(cam.position); // カメラに追従
  scene.add(mesh);
  return {
    sun, moon,
    // 夕焼け写真の適用 / 解除（tex=null で従来の解析的な空）。太陽の向きは写真に合わせる（光源もこれに従う）
    setSky(tex, sunDir, tint) {
      const u = mat.uniforms; u.uHasSky.value = tex ? 1 : 0; if (tex) { u.uSky.value = tex; u.uSkyTint.value.set(tint); sun.set(...sunDir).normalize(); } else sun.set(...SKY.sunDir).normalize();
    },
    update(nf, c) {
      const u = mat.uniforms; u.uZen.value.copy(c.zenith); u.uHor.value.copy(c.horizon); u.uGlow.value.copy(c.glow); u.uFog.value.copy(c.fog); u.uNight.value = nf;
    },
    dispose() { mesh.geometry.dispose(); mat.dispose(); scene.remove(mesh); },
  };
}
