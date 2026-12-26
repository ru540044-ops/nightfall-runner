// 質感の束を使う素材。形の側が「どの質感か」（aLayer）を頂点に持つ
import * as THREE from 'three';
const VERT = 'attribute float aLayer; varying vec2 vTile; flat varying float vLayer;\n';
export const FRAG = `uniform sampler2DArray uLayers; uniform sampler2DArray uNormals;
vec3 bump(vec3 n, vec3 t, vec2 uv, vec3 p) {
  vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 a = cross(q1, n), b = cross(n, q0), T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y;
  float d = max(dot(T, T), dot(B, B)), k = d == 0.0 ? 0.0 : inversesqrt(d);
  return normalize(T * (t.x * k) + B * (t.y * k) + n * t.z);
}\n`;
export function layerMaterial(assets) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uLayers = { value: assets.layers }; s.uniforms.uNormals = { value: assets.normals };
    s.vertexShader = VERT + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTile = uv; vLayer = aLayer;');
    s.fragmentShader = `varying vec2 vTile; flat varying float vLayer;\n${FRAG}` + s.fragmentShader
      .replace('#include <map_fragment>', 'diffuseColor.rgb *= texture(uLayers, vec3(vTile, vLayer)).rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vLayer == 1.0 ? 0.5 : roughness;')
      .replace('#include <normal_fragment_maps>', 'vec3 nt = texture(uNormals, vec3(vTile, vLayer)).xyz * 2.0 - 1.0; nt.xy *= 1.2; normal = bump(normal, nt, vTile, -vViewPosition);');
  };
  return m;
}
