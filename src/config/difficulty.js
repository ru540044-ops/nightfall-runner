// 難易度プリセット（設定画面で選択）。bio=感染の減る速さ / dmg=敵の与ダメージ / count=敵の出現数 / safeRegen=UVゾーン内の HP 回復 (HP/s)
export const DIFFICULTY = {
  easy:   { label: 'EASY',   bio: 0.75, dmg: 0.7, count: 0.7, safeRegen: 3 },
  normal: { label: 'NORMAL', bio: 1,    dmg: 1,   count: 1,   safeRegen: 2 },
  hard:   { label: 'HARD',   bio: 1.25, dmg: 1.3, count: 1.3, safeRegen: 1 },
};
export const DIFFICULTY_IDS = Object.keys(DIFFICULTY);
