// 窓の点灯配置（決定的）。部屋ごとに点灯と色味（0 暖色 / 1 暖白 / 2 寒色白 / 3 TV の青）を決める。純関数
export const TONES = ['#ffbe6a', '#ffe2b0', '#cfe6ff', '#6a9cff'];
export function mulberry(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function windowLayout(seed, cols, rows) {
  const r = mulberry(seed), lit = [], tone = [];
  for (let i = 0; i < cols * rows; i++) {
    lit.push(r() < 0.36);
    const t = r(); tone.push(t < 0.4 ? 0 : t < 0.7 ? 1 : t < 0.92 ? 2 : 3);
  }
  return { lit, tone };
}
