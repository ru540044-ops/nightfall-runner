// ゾンビの強化（純ロジック）。体力 ×2、攻撃 ×1.4、出現数 ×1.3
export const HP_MUL = 2, DMG_MUL = 1.4, DENSITY = 1.3;
export function apply(table) {
  for (const k of Object.keys(table)) {
    const e = table[k];
    if (e.__nrHard) continue;           // 二重適用の防止
    e.hp = e.hp * HP_MUL;
    e.dmg = Math.round(e.dmg * DMG_MUL);
    e.__nrHard = true;
  }
  return table;
}
export const count = (n) => Math.ceil(n * DENSITY);
