import { WebGLRenderer, PerspectiveCamera, NoToneMapping } from 'three';
import { settings } from './settings.js';
import { bus } from './events.js';
import { pickTier, TierGovernor } from '../gfx/quality.js';
import { createComposer } from '../gfx/post/composer.js';
import { createToneSwitch } from '../gfx/post/tonemap.js';
import { exposure } from '../gfx/sky/palette.js';

// WebGLRenderer + 動的解像度（iOS の負荷対策）+ 画質ティア（LOW=素通し / MID・HIGH=Bloom 等のポスト処理）
export function createRenderer(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.info.autoReset = false; // ポスト処理の複数パスを 1 フレームとして集計する（render() で手動リセット）
  const camera = new PerspectiveCamera(75, 1, 0.1, 220);
  camera.rotation.order = 'YXZ';
  const maxPR = Math.min(window.devicePixelRatio || 1, 2);
  let pr = Math.min(maxPR, 1.5);
  let slow = 0, fast = 0, fps = 60, post = null, scene = null, w = 1, h = 1, lost = false;
  const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const ext = (n) => { try { return !!renderer.extensions.has(n); } catch { return false; } };
  const caps = { halfFloat: ext('EXT_color_buffer_float') || ext('EXT_color_buffer_half_float') };
  const want = () => pickTier({ setting: settings.get('quality'), isTouch, caps });
  let tier = want();
  const governor = new TierGovernor(tier), toneFor = createToneSwitch();

  function resize() {
    const vv = window.visualViewport;
    w = Math.round(vv ? vv.width : window.innerWidth);
    h = Math.round(vv ? vv.height : window.innerHeight);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    post?.setSize(w, h, pr);
  }
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  window.visualViewport?.addEventListener('resize', resize);
  // iOS はメモリ逼迫でコンテキストを失うことがある。復帰したら LOW（軽い描画）で再開する
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; setTier('low'); });

  function setTier(t) {
    tier = t; governor.tier = t; post?.setTier(t);
    if (!post) renderer.toneMapping = NoToneMapping;
    bus.emit('gfx:tier', { tier: t });
  }
  bus.on('settings:changed', (d) => { if (d.key === 'quality' || d.key === '*') { const t = want(); if (t !== tier) setTier(t); } });

  // フレーム時間が悪ければ解像度を下げ、余裕があれば戻す。解像度が下限でも遅ければ画質ティアを 1 段下げる
  function adapt(dt) {
    if (dt > 0.026) { slow += dt; fast = 0; } else if (dt < 0.015) { fast += dt; slow = 0; } else { slow = fast = 0; }
    if (slow > 2 && pr > 0.75) { pr = Math.max(0.75, pr - 0.25); slow = 0; resize(); }
    else if (fast > 6 && pr < maxPR) { pr = Math.min(maxPR, pr + 0.25); fast = 0; resize(); }
    fps += (1 / Math.max(dt, 1e-3) - fps) * 0.05;
    if (pr <= 0.8) { const t = governor.push(fps, dt); if (t) setTier(t); }
  }
  return {
    renderer, camera, resize, adapt,
    get pixelRatio() { return pr; }, get tier() { return tier; },
    // シーンが組み上がったら 1 回呼ぶ（ポスト処理の構築とシェーダの先行コンパイル）
    attach(s) {
      scene = s; post = createComposer(renderer, scene, camera, tier); post.setSize(w, h, pr);
      try { renderer.compile(scene, camera); } catch { /* 先行コンパイルは任意 */ }
    },
    // 夜の強さ(0..1)。Bloom とトーンマップ（昼 Neutral / 夜 ACES）を駆動
    setNight(nf) {
      post?.setNight(nf);
      renderer.toneMappingExposure = post?.active ? exposure(nf) : 1;
      renderer.toneMapping = post?.active ? toneFor(nf) : NoToneMapping;
    },
    render(dt) { if (lost) return; renderer.info.reset(); post ? post.render(dt) : renderer.render(scene, camera); },
  };
}
