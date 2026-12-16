import { RAIN } from '../../config/atmosphere.js';

// 夜番号 → 降るか（整数ハッシュで決定的。セーブや乱数状態に依存しない）
export function rainsTonight(night) {
  let h = Math.imul(night + 1, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296 < RAIN.chance;
}
// 濡れ具合を目標へ（上りは速く、下りは遅く）
export function nextWet(wet, target, dt) {
  const d = target > wet ? RAIN.riseRate : -RAIN.fallRate;
  const v = wet + d * dt;
  return target > wet ? Math.min(target, v) : Math.max(target, v);
}
