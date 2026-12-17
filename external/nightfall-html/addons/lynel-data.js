// ライネル（超強敵）の数値。ユーザー指定: 体力 500・攻撃 90。レベル倍率は level-scale.js が別にかける
export const LYNEL = Object.freeze({
  id: 'lynel', name: 'ライネル',
  hp: 500, dmg: 90, exp: 600, size: 1.45, speed: 1.1, reach: 1.1, girth: 0.95, push: 0.03,
  loot: 'bloater', skin: 0x6b4a3a, cloth: 0x2a1a14, eye: [18, 1.2, 0.1],
  lift: 1.0,                     // 人型の上半身を持ち上げる高さ（馬の胴体の上に乗せる）
  aggro: 38, leash: 75,          // 気づく距離 / 見失う距離
  enrageHp: 0.5,                 // 体力がこの割合を切ると激昂（咆哮 1 回・速い・間隔短縮）
  respawnSec: 600, spotGap: 35, homeFar: 55, homeMax: 400,
  reward: { screws: 400, strong: 1, extra: 1, bestChance: 0.03, bagFullScrews: 200 },
  arrow: { dmg: 45, speed: 24, count: 3, spread: 0.17, range: 32, minRange: 9, windup: 0.9, cooldown: 6.5, life: 2.0, hitR: 0.95, maxDy: 6 },
  charge: { speed: 15, windup: 0.9, dur: 1.0, cooldown: 9, minDist: 7, maxDist: 28 },
  roar: { time: 1.1, radius: 26, rage: 8 },
  recover: { arrow: 0.7, charge: 0.9 },
});
// 敵の表 Ne に登録する（難易度補正の後に呼ぶ。ユーザー指定の値をそのまま使う）
export function define(Ne) {
  const L = LYNEL;
  Ne.lynel = { name: L.name, hp: L.hp, speed: L.speed, size: L.size, dmg: L.dmg, exp: L.exp, push: L.push, reach: L.reach, girth: L.girth,
    loot: L.loot, skin: L.skin, cloth: L.cloth, eye: L.eye.slice(), __nrHard: true, __nrLynel: true };
  return Ne.lynel;
}
