// 時刻と天気 → 光の強さ・色・霧・ぬれ具合（純ロジック）
import { sunAt, transmit } from './atmosphere.js';

const mix = (a, b, t) => a + (b - a) * t, sat = (v) => Math.max(0, Math.min(1, v)), step = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** 天気の種類。cloud 雲の量・haze かすみ・rain 雨・fog 霧の濃さ */
export const WEATHER = { fair: { name: '晴れ', cloud: 0.55, haze: 1, rain: 0, fog: 1 }, clear: { name: '快晴', cloud: 0.12, haze: 0.8, rain: 0, fog: 0.8 }, cloudy: { name: 'くもり', cloud: 1, haze: 2.2, rain: 0, fog: 1.7 }, rain: { name: '雨', cloud: 1, haze: 3, rain: 1, fog: 3.2 }, mist: { name: '霧', cloud: 0.7, haze: 5, rain: 0, fog: 9 } };
const MIST = [0.98, 0.87, 0.72], GOLD = [1.2, 0.97, 0.72], FILL = [0.3, 0.27, 0.225];
/** w = { cloud, haze, rain, fog, wet }（混ざり途中の値でよい） */
export function daylight(hour, w, lat = 35.7) {
  const s = sunAt(hour, lat), day = step(-0.1, 0.16, s.el), night = 1 - step(-0.13, 0.05, s.el), T = transmit(30, Math.max(-0.02, Math.sin(s.el)), w.haze), up = step(-0.03, 0.05, s.el), over = step(0.6, 1, w.cloud), moonUp = step(-0.06, -0.16, s.el);
  const md = [-s.dir[0] * 0.8 + 0.25, Math.max(0.35, -s.dir[1] * 0.9 + 0.2), -s.dir[2] * 0.7 - 0.3], ml = Math.hypot(...md), sunK = 5.2 * up * mix(1, 0.05, over), moonK = 0.16 * moonUp * mix(1, 0.2, over), gold = step(1, 0.56, s.el) * step(-0.09, 0.03, s.el) * mix(1, 0.12, over), K = up > 0 ? T.map((v, i) => Math.max(0.02, v) * mix(1, GOLD[i], gold)) : [0.62, 0.74, 1], shade = day * mix(1, 0.35, over);
  return {
    el: s.el, sun: s.dir, day, night, moon: md.map((v) => v / ml), haze: w.haze, over, cloud: w.cloud, rain: w.rain, wet: w.wet || 0,
    dir: up > 0 ? s.dir : md.map((v) => v / ml), key: up > 0 ? sunK : moonK, color: K, /** 夕方と朝の、あたたかい光の強さ 0..1 */ gold, /** 日なたの照り返しで、影の側に回る光 */ fill: FILL.map((v, i) => v * shade * mix(0.55, 0.95 * GOLD[i], gold)),
    fog: 0.00042 * w.fog * (1 + 0.3 * gold), /** かすみの色。夕方は、あたたかい金色 */ mist: MIST.map((v) => mix(0.92, v, gold * day)), lamps: Math.max(night, 0.7 * step(0.1, 0.02, s.el), 0.5 * over * step(0.35, 0.1, s.el)), expo: mix(mix(1.55, 1.08, day), 1.12, over * day),
  };
}
