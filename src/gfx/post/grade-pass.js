import { Vector2 } from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// 仕上げ（OutputPass の後 = 表示色空間）: 色収差（隅だけ）/ 暖色ハイライト・寒色シャドウ / 彩度・コントラスト / 周辺減光 / グレイン。
// 周辺減光は弱め（バイオマーカーの赤い縁は DOM の #vignette が担当する）
export function makeGradePass() {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new Vector2(1, 1) },
      uSat: { value: 1.1 }, uContrast: { value: 1.05 }, uWarm: { value: 0.65 }, uVig: { value: 0.22 }, uGrain: { value: 0.02 }, uCA: { value: 0.0014 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float uTime, uSat, uContrast, uWarm, uVig, uGrain, uCA; uniform vec2 uRes;
      varying vec2 vUv;
      float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031 + uTime); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main(){
        vec2 d = vUv - 0.5; float r2 = dot(d, d);
        vec2 off = d * uCA * (0.5 + r2 * 4.0);
        vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(l), col, uSat);
        col = (col - 0.5) * uContrast + 0.5;
        vec3 warm = vec3(1.04, 1.0, 0.94), cool = vec3(0.95, 1.0, 1.05);
        col *= mix(cool, warm, smoothstep(0.15, 0.85, l) * uWarm + (1.0 - uWarm) * 0.5);
        col *= 1.0 - uVig * smoothstep(0.12, 0.62, r2 * 1.6);
        col += (hash(vUv * uRes) - 0.5) * uGrain;
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }`,
  });
}
