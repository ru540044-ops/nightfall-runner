import { CanvasTexture, EquirectangularReflectionMapping, PMREMGenerator, SRGBColorSpace, Color } from 'three';
import { makeCanvas, mulberry } from '../tex/canvas-tex.js';
import { skyColors, makeSkyColors } from './palette.js';
import { shouldRebake } from './env-schedule.js';

// 反射用の環境マップ。空のグラデーション＋地平線の街のシルエット＋夜のネオンの点を Canvas に描き、PMREM に変換する。
// nightFactor が動いている間だけ作り直す（≤1 回/秒）。古い PMREM は必ず dispose
const SIZE = { mid: [256, 128], high: [512, 256] };
const css = (c) => `#${c.getHexString()}`;
const tmp = new Color();

function draw(c, w, h, nf, sky) {
  const g = c.createLinearGradient(0, 0, 0, h / 2);
  g.addColorStop(0, css(sky.zenith)); g.addColorStop(1, css(sky.horizon)); c.fillStyle = g; c.fillRect(0, 0, w, h / 2);
  tmp.copy(sky.fog).multiplyScalar(0.35); c.fillStyle = css(tmp); c.fillRect(0, h / 2, w, h / 2); // 地面側
  const glow = c.createRadialGradient(w * 0.62, h * 0.3, 0, w * 0.62, h * 0.3, h * 0.28); // 太陽/月のにじみ
  glow.addColorStop(0, css(sky.glow)); glow.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.55; c.fillStyle = glow; c.fillRect(0, 0, w, h / 2); c.globalAlpha = 1;
  const r = mulberry(11); tmp.copy(sky.fog).multiplyScalar(0.18); c.fillStyle = css(tmp);
  for (let x = 0; x < w;) { const bw = 6 + r() * 16, bh = h * (0.06 + r() * 0.2); c.fillRect(x, h / 2 - bh, bw, bh); x += bw + r() * 3; } // 街のシルエット
  if (nf > 0.3) { // 夜のネオン（色付きの点）
    const pal = ['#3ff0ff', '#ff3ad0', '#ffb02e', '#b07aff'];
    c.globalAlpha = Math.min(1, (nf - 0.3) * 1.6);
    for (let i = 0; i < w / 3; i++) { c.fillStyle = pal[Math.floor(r() * 4)]; c.fillRect(r() * w, h / 2 - r() * h * 0.2, 2, 2); }
    c.globalAlpha = 1;
  }
}

export class EnvBaker {
  constructor(renderer) { this.pmrem = new PMREMGenerator(renderer); this.rt = null; this.prev = null; this.since = 99; this.sky = makeSkyColors(); }
  // 再生成したら新しいテクスチャ、しなければ null
  update(nf, dt, tierName) {
    this.since += dt;
    const size = SIZE[tierName]; if (!shouldRebake(this.prev, nf, this.since, !!size)) return null;
    this.prev = nf; this.since = 0;
    skyColors(nf, this.sky);
    const tex = new CanvasTexture(makeCanvas(size[0], size[1], (c, w, h) => draw(c, w, h, nf, this.sky)));
    tex.colorSpace = SRGBColorSpace; tex.mapping = EquirectangularReflectionMapping;
    const old = this.rt; this.rt = this.pmrem.fromEquirectangular(tex); tex.dispose(); old?.dispose();
    return this.rt.texture;
  }
  dispose() { this.rt?.dispose(); this.pmrem.dispose(); }
}
