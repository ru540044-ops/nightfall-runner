// 画質ティア。純ロジック（DOM/three 非依存）。LOW は従来の素通し描画、MID/HIGH はポスト処理あり
export const TIERS = {
  low:  { composer: false, bloomScale: 0,    msaa: 0, grain: 0,     tex: 256, rain: 0,    env: false, photo: false },
  mid:  { composer: true,  bloomScale: 0.5,  msaa: 0, grain: 0.02,  tex: 256, rain: 800,  env: true,  photo: true },
  high: { composer: true,  bloomScale: 0.75, msaa: 4, grain: 0.025, tex: 512, rain: 1600, env: true,  photo: true },
};
export const TIER_ORDER = ['low', 'mid', 'high'];

// setting: 'auto' | 'low' | 'mid' | 'high'。HalfFloat のレンダーターゲットが無い端末は LOW 固定
export function pickTier({ setting = 'auto', isTouch = false, caps = { halfFloat: true } } = {}) {
  if (!caps.halfFloat) return 'low';
  if (TIERS[setting]) return setting;
  return isTouch ? 'mid' : 'high';
}

// FPS が 24 未満のまま 8 秒続いたら 1 段下げる（途中で戻ればリセット）。下げたら新しいティアを返し、それ以外は null
export class TierGovernor {
  constructor(tier, { fps = 24, secs = 8 } = {}) { this.tier = tier; this.fps = fps; this.secs = secs; this.bad = 0; }
  push(fps, dt) {
    const i = TIER_ORDER.indexOf(this.tier);
    if (i <= 0) return null;
    if (fps >= this.fps) { this.bad = 0; return null; }
    this.bad += dt;
    if (this.bad < this.secs) return null;
    this.bad = 0; this.tier = TIER_ORDER[i - 1]; return this.tier;
  }
}
