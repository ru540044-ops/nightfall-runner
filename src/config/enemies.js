// 敵の数値。speed は m/s
export const ENEMIES = {
  biter:  { hp: 60,  walk: 1.0, chase: 2.4, sight: 22, fov: 0.2, lose: 38, dmg: 12, cd: 1.2, reach: 1.4, color: [0x59634a, 0x3b3f36, 0x6d7461], scale: 1.0, hearMul: 0.4 },
  runner: { hp: 45,  walk: 1.4, chase: 6.5, sight: 28, fov: 0.0, lose: 55, dmg: 10, cd: 0.8, reach: 1.4, color: [0x8a7a6a, 0x4a3d3a, 0xa88f7c], scale: 0.96, hearMul: 1.0 },
  hunter: { hp: 140, walk: 5.0, chase: 8.0, sight: 60, fov: -1,  lose: 999, dmg: 22, cd: 0.9, reach: 1.6, color: [0x202428, 0x14161a, 0x3a3f46], scale: 1.12, hearMul: 1.0, climb: 5.5, climbMax: 40 },
  // ボス: 第6章「コアの守護者」。ハンターの強化版（夜昼を問わず消えない）
  boss:   { hp: 650, walk: 6.0, chase: 8.6, sight: 80, fov: -1,  lose: 999, dmg: 34, cd: 1.0, reach: 2.2, color: [0x3a1618, 0x1a0c0e, 0x5a2a2c], scale: 1.0, hearMul: 1.0, climb: 6.5, climbMax: 40 },
  howler: { hp: 50,  walk: 0.0, chase: 0.0, sight: 30, fov: 0.2, lose: 30, dmg: 0,  cd: 8,   reach: 0,   color: [0x7a2f2a, 0x4a1f1c, 0x9a4a40], scale: 1.0, hearMul: 0 },
};
export const ENEMY_COUNT = {
  day:   { biter: 8, runner: 3, howler: 0 },
  night: { biter: 5, runner: 4, howler: 3 },
};
export const ENEMY_POOL = { biter: 8, runner: 4, howler: 3, hunter: 4, boss: 1 };
