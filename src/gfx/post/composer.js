import { HalfFloatType, Vector2, WebGLRenderTarget } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { TIERS } from '../quality.js';
import { makeGradePass } from './grade-pass.js';
import { BLOOM } from '../../config/atmosphere.js';

// HDR 描画 → Bloom → トーンマップ(OutputPass) → 仕上げ。LOW は composer を作らず素通し（従来の見た目）。
// 破棄と再構築は setTier で行う（RT・パスを必ず dispose）
export function createComposer(renderer, scene, camera, tierName) {
  let tier = tierName, fx = null, w = 1, h = 1, pr = 1, time = 0;

  function build() {
    const t = TIERS[tier];
    if (!t.composer) { fx = null; return; }
    const rt = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: t.msaa });
    const composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new Vector2(1, 1), BLOOM.day.strength, BLOOM.radius, BLOOM.day.threshold);
    const out = new OutputPass(), grade = makeGradePass();
    grade.uniforms.uGrain.value = t.grain;
    composer.addPass(bloom); composer.addPass(out); composer.addPass(grade);
    fx = { composer, bloom, grade, rt };
    size();
  }
  function size() {
    if (!fx) return;
    fx.composer.setPixelRatio(pr); fx.composer.setSize(w, h);
    fx.grade.uniforms.uRes.value.set(w * pr, h * pr);
    const s = TIERS[tier].bloomScale; fx.bloom.setSize(Math.round(w * pr * s), Math.round(h * pr * s));
  }
  function dispose() {
    if (!fx) return;
    fx.composer.passes.forEach((p) => p.dispose?.()); fx.composer.dispose(); fx.rt.dispose(); fx = null;
  }
  build();
  return {
    get active() { return !!fx; },
    setSize(nw, nh, npr) { w = nw; h = nh; pr = npr; size(); },
    setTier(t) { if (t === tier) return; dispose(); tier = t; build(); },
    // 夜の強さ(0..1)で Bloom の強さ/閾値を補間（昼は強い光だけ、夜はネオン・窓・UV が滲む）
    setNight(nf) {
      if (!fx) return;
      fx.bloom.strength = BLOOM.day.strength + (BLOOM.night.strength - BLOOM.day.strength) * nf;
      fx.bloom.threshold = BLOOM.day.threshold + (BLOOM.night.threshold - BLOOM.day.threshold) * nf;
    },
    render(dt) {
      if (!fx) { renderer.render(scene, camera); return; }
      time = (time + dt) % 100; fx.grade.uniforms.uTime.value = time; fx.composer.render(dt);
    },
    dispose,
  };
}
