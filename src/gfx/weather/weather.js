import { Rain } from './rain.js';
import { EnvBaker } from '../sky/env-map.js';
import { RAIN } from '../../config/atmosphere.js';
import { nextWet, rainsTonight } from './rain-schedule.js';

// 天候（見た目のみ）: 環境マップ反射＋夜の雨＋濡れた路面。LOW では何もしない（雨は MID/HIGH）。ゲーム内の音・敵・感染は変えない
export function createWeather(scene, gfx, world) {
  const baker = new EnvBaker(gfx.renderer); let rain = null, rainTier = null, wet = 0, night = 0, prevNf = 0, lowOn = false;
  const ensureRain = (tier) => {
    if (tier === rainTier) return; rainTier = tier; rain?.dispose(); rain = null;
    const n = RAIN.count[tier]; if (n) rain = new Rain(scene, n);
  };
  return {
    get wet() { return wet; },
    update(dt, nf) {
      const tier = gfx.tier; ensureRain(tier);
      if (prevNf < 0.5 && nf >= 0.5) night++; prevNf = nf; // 夜に入るたびに +1
      const target = tier !== 'low' && nf > RAIN.minNf && rainsTonight(night) ? 1 : 0;
      wet = nextWet(wet, target, dt);
      if ((tier === 'low') !== lowOn) { lowOn = tier === 'low'; baker.prev = null; if (lowOn) world.setEnv(null); } // LOW は反射なし（従来の見た目）
      const tex = baker.update(nf, dt, tier); if (tex) world.setEnv(tex);
      world.setWet(tier === 'low' ? 0 : wet, nf);
      rain?.update(dt, gfx.camera, wet);
    },
    dispose() { baker.dispose(); rain?.dispose(); },
  };
}
