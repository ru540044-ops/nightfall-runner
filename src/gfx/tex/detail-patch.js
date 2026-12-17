import { Color, DataTexture, SRGBColorSpace, Vector2 } from 'three';

// 既存の色マップ(UV はメートル基準)に、写真の「粒・汚れ」を重ねるパッチ。平均色で割って明るさを保つ（色は変えずに質感だけ足す）。
// 材質ごとに uniform を持ち、texture と強さは後から差し替えられる（再コンパイル不要）。amount=0 なら従来どおり
const white = () => { const t = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.colorSpace = SRGBColorSpace; t.needsUpdate = true; return t; };

export function createDetail(scale) {
  const u = { uDetail: { value: white() }, uDetMean: { value: new Color(1, 1, 1) }, uDetAmt: { value: 0 }, uDetScale: { value: new Vector2(scale[0], scale[1]) } };
  return {
    uniforms: u,
    set(tex, mean, amount) { u.uDetail.value = tex; u.uDetMean.value.copy(mean); u.uDetAmt.value = amount; },
    clear() { u.uDetAmt.value = 0; },
    patch(mat) {
      mat.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, u);
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform sampler2D uDetail; uniform vec3 uDetMean; uniform float uDetAmt; uniform vec2 uDetScale;')
          .replace('#include <map_fragment>', `#include <map_fragment>
  vec3 dtl = texture2D(uDetail, vMapUv * uDetScale).rgb / max(uDetMean, vec3(0.02));
  diffuseColor.rgb *= mix(vec3(1.0), clamp(dtl, 0.3, 1.9), uDetAmt);`);
      };
      mat.customProgramCacheKey = () => 'detail1';
    },
  };
}
