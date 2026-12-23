// どの材質も一緒に使う「空・霧・街の灯り」の値と、それを材質に足す道具。
// 霧は空の絵から色を取るので、遠くの街が空にとける。街の灯りは、上から見た光の地図（lightmap.js）を 1 枚読むだけで済ませる。
import * as THREE from 'three';

const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
export const U = {
  uSky: { value: null }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uAir: { value: new THREE.Vector4(0.0004, 60, 0, 0) },   // 霧の濃さ・霧の厚み（高さ）・雲におおわれた割合・夜
  uLm: { value: black }, uLmR: { value: new THREE.Vector4(0, 0, 1, 0) }, uNight: { value: 0 }, uWet: { value: 0 }, uTime: { value: 0 }, uRain: { value: 0 }, uGlow: { value: new THREE.Color(0, 0, 0) },
};
export const SKY_GLSL = `
uniform sampler2D uSky; uniform vec3 uSunD; uniform vec3 uSunC; uniform vec4 uAir; uniform vec3 uGlow;
vec3 skyBase(vec3 d) {
  float el = asin(clamp(d.y, 0., 1.)) / 1.5708; vec2 a = normalize(d.xz + 1e-5), s = normalize(uSunD.xz + 1e-5);
  float az = acos(clamp(dot(a, s), -1., 1.)) / 3.14159; vec3 c = texture2D(uSky, vec2(az * (23. / 24.) + .5 / 24., sqrt(el) * (27. / 28.) + .5 / 28.)).rgb; return c / (1. + .3 * max(c.r, max(c.g, c.b)));
}
vec3 overcast(vec3 c, float y) { float g = dot(c, vec3(.3, .5, .2)); return mix(c, vec3(.93, .98, 1.05) * (g * .5 + dot(uSunC, vec3(.33)) * .16) * (.75 + .35 * y), uAir.z); }
vec3 airLight(vec3 d) { vec3 c = overcast(skyBase(vec3(d.x, max(d.y, .03), d.z)), 0.); return c * .92 + uGlow * exp(-max(d.y, 0.) * 5.); }
`;
const FOG_PARS = `#ifdef USE_FOG\nvarying vec3 vFogW; ${SKY_GLSL}\n#endif`;
const FOG = `#ifdef USE_FOG
{ vec3 fr = vFogW - cameraPosition; float fd = length(fr); vec3 fdir = fr / max(fd, .001); float fh = max(uAir.y, 1.), y0 = max(cameraPosition.y, 0.), dy = fr.y;
  float thick = abs(dy) < .5 ? exp(-y0 / fh) : (exp(-y0 / fh) - exp(-max(y0 + dy, 0.) / fh)) * fh / dy; float fk = 1. - exp(-pow(fd * uAir.x * clamp(thick, 0., 1.6), 1.25)); gl_FragColor.rgb = mix(gl_FragColor.rgb, airLight(fdir), clamp(fk, 0., 1.)); }
#endif`;
export const LAMP_GLSL = `
uniform sampler2D uLm; uniform vec4 uLmR; uniform float uNight; uniform float uWet; uniform float uTime; uniform float uRain;
vec3 lampAt(vec3 p) { vec2 q = (p.xz - uLmR.xy) * uLmR.z; vec2 e = smoothstep(vec2(0.), vec2(.04), q) * smoothstep(vec2(0.), vec2(.04), 1. - q); vec3 c = texture2D(uLm, q).rgb; return c * c * e.x * e.y * .62 * exp(-max(p.y - 4., 0.) * .22) * uNight; }
vec3 lampOn(vec3 p, vec3 n) { return lampAt(p + n * vec3(1.6, 0., 1.6)) * (.62 + .38 * n.y) + vec3(.034, .031, .03) * uNight * (.7 + .3 * n.y); }
`;
/** 材質に、空の色の霧と、街の灯りを足す。edit(shader) でさらに書きかえる。lamps: false = 灯りを受けない */
export function wire(mat, key, { edit = null, lamps = true } = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <fog_pars_vertex>', '#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif').replace('#include <fog_vertex>', `#ifdef USE_FOG
      { vec4 fw = vec4(transformed, 1.); \n#ifdef USE_INSTANCING\n fw = instanceMatrix * fw;\n#endif\n vFogW = (modelMatrix * fw).xyz; }\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <fog_pars_fragment>', FOG_PARS + (lamps ? LAMP_GLSL : '')).replace('#include <fog_fragment>', '').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + FOG);
    if (lamps) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ vec3 wn = normalize((vec4(normal, 0.) * viewMatrix).xyz); reflectedLight.indirectDiffuse += lampOn(vFogW, wn) * material.diffuseColor; }');
    if (edit) edit(s);
  };
  mat.customProgramCacheKey = () => 'ow-' + key; mat.fog = true; return mat;
}
