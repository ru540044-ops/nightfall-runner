import { Color } from 'three';
import { ATMO, SKY } from '../../config/atmosphere.js';

// 昼夜(nf 0..1)のパレット補間。純関数（out に書き込む。毎フレームの生成なし）。夕方は地平線とフォグが橙へ寄る
const A = new Color(), B = new Color();
const mix = (out, c, nf) => out.copy(A.setHex(c.day)).lerp(B.setHex(c.night), nf);
const dusk = (nf) => 1 - Math.abs(2 * Math.min(1, Math.max(0, nf)) - 1);
const D = new Color();

export function skyColors(nf, out) {
  const k = dusk(nf);
  mix(out.zenith, SKY.zenith, nf);
  mix(out.horizon, SKY.horizon, nf).lerp(D.setHex(SKY.dusk.horizon), k * 0.7);
  mix(out.glow, SKY.glow, nf);
  mix(out.fog, ATMO.fog, nf).lerp(D.setHex(SKY.dusk.fog), k * 0.45);
  return out;
}
export const makeSkyColors = () => ({ zenith: new Color(), horizon: new Color(), glow: new Color(), fog: new Color() });
export const fogDensity = (nf) => ATMO.fogDensity.day + (ATMO.fogDensity.night - ATMO.fogDensity.day) * nf;
export const exposure = (nf) => SKY.exposure.day + (SKY.exposure.night - SKY.exposure.day) * nf;
