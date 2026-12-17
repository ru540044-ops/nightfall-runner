// 動的オーディオの「状態 → 各レイヤーの目標値」（純ロジック。Web Audio には触れない）
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;

// state: { night: 0..1（1=夜）, nearest: 最寄りゾンビ距離(m), chased: bool, safe: bool, deep: bool }
export function mixTargets(s) {
  const night = clamp(s.deep ? 1 : s.night);
  const near = clamp(1 - (s.nearest ?? 99) / 18);                     // 近いほど 1
  let tension = clamp(Math.max(near, s.chased ? 0.55 : 0) * (0.6 + 0.4 * night));
  if (s.safe) tension *= 0.15;
  const k = s.safe ? 0.25 : 1;                                       // 安全地帯ではドローンと風を絞る
  return {
    wind: lerp(0.07, 0.035, night) * k, windFreq: lerp(520, 260, night),
    drone: (0.025 + 0.06 * night + 0.07 * tension) * k, droneFreq: lerp(46, 58, tension),
    heartBpm: lerp(58, 148, tension), heart: tension < 0.12 ? 0 : 0.16 + 0.34 * tension,
    pad: s.safe ? 0.05 : 0, tension, night,
  };
}
export const heartPeriod = (bpm) => 60 / Math.max(30, bpm);
