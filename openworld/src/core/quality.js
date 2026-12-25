// 画質の段。機種から選び、重い時は解像度を自動で下げる（純ロジック + 判定）
export const TIERS = {
  low: { name: '軽量', px: 512, dpr: 1, near: 2, far: 1, sky: 7000, shadow: 1024, reach: 70, samples: 0, bloom: false, crowd: 16, cars: 16, carNear: 12, faceNear: 3.6 },
  mid: { name: '標準', px: 512, dpr: 1.5, near: 2.6, far: 2, sky: 13000, shadow: 1536, reach: 110, samples: 4, bloom: true, crowd: 46, cars: 30, carNear: 18, faceNear: 5 },
  high: { name: '高画質', px: 1024, dpr: 1.75, near: 3.6, far: 3, sky: 26000, shadow: 2048, reach: 170, samples: 4, bloom: true, crowd: 100, cars: 60, carNear: 34, faceNear: 8 },
  ultra: { name: '最高', px: 1024, dpr: 2, near: 4.6, far: 5, sky: 42000, shadow: 4096, reach: 240, samples: 4, bloom: true, crowd: 140, cars: 80, carNear: 50, faceNear: 11 },
};
export function pickTier({ ua = '', touch = 0, cores = 4, memory = 4 } = {}) { const phone = /iPhone|Android.*Mobile/.test(ua), pad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1); if (phone) return 'mid'; if (pad) return 'mid'; return cores >= 8 && memory >= 8 ? 'high' : 'mid'; }
/** 1 こまの時間から、解像度の倍率を決める道具。目標より遅い時だけ下げ、余裕が続けば戻す */
export function createScaler({ min = 0.6, target = 1 / 50 } = {}) {
  let avg = 1 / 60, scale = 1, wait = 2; return { get scale() { return scale; }, get fps() { return 1 / avg; }, step(dt) { avg += (Math.min(dt, 0.2) - avg) * 0.05; wait -= dt; if (wait > 0) return false; if (avg > target * 1.18 && scale > min) { scale = Math.max(min, scale - 0.1); wait = 1.5; return true; } if (avg < target * 0.86 && scale < 1) { scale = Math.min(1, scale + 0.05); wait = 6; return true; } wait = 0.5; return false; } };
}
