// 数値の定義元。仕様は docs/GAME_DESIGN.md の「天下布武」
export const START = { rice: 160, wood: 150, stone: 80, gold: 80 };
/** 始めからいる味方の部隊 */
export const START_UNITS = ['ashigaru', 'yumi'];
export const BASE_SQUADS = 2;
export const BUILD = {
  wall: { name: '石垣', cost: { stone: 8 }, hp: 260 },
  fence: { name: '塀', cost: { wood: 8 }, hp: 110 },
  gate: { name: '門', cost: { wood: 20, stone: 6 }, hp: 420 },
  moat: { name: '堀', cost: { gold: 6 }, hp: Infinity },
  tower: { name: 'やぐら', cost: { wood: 30, stone: 12 }, hp: 260, range: 6, dmg: 16 },
  farm: { name: '田んぼ', cost: { wood: 12 }, hp: 60, rice: 0.5 },
  barracks: { name: '兵舎', cost: { wood: 40, stone: 10 }, hp: 260, squads: 2 },
};
/** 本陣の段階: 陣屋 → 館 → 天守 */
export const HONJIN = [
  { name: '陣屋', hp: 900 },
  { name: '館', hp: 1600, cost: { wood: 120, stone: 60, gold: 40 } },
  { name: '天守', hp: 2800, cost: { wood: 220, stone: 180, gold: 150 } },
];
export const UNIT = {
  ashigaru: { name: '足軽', cost: { rice: 30, gold: 15 }, men: 24, hp: 15, dmg: 1.5, range: 1.5, speed: 2.2 },
  yumi: { name: '弓', cost: { rice: 30, wood: 20, gold: 15 }, men: 18, hp: 9, dmg: 1.3, range: 5.5, speed: 2.1 },
};
export const FOE = {
  ashigaru: { hp: 10, dmg: 1.05, range: 1.5, speed: 1.35, loot: { rice: 2, gold: 1 } },
  yumi: { hp: 7, dmg: 0.8, range: 4.8, speed: 1.25, loot: { wood: 2, gold: 1 } },
  taisho: { hp: 34, dmg: 2.2, range: 1.5, speed: 1.35, loot: { gold: 8 } },
  nidatai: { hp: 12, dmg: 0, range: 0, speed: 0.9, loot: { rice: 20, wood: 14, stone: 8, gold: 12 } },
};
export const WAVE = { first: 20, gap: 62, warn: 20, totalEvery: 3, convoy: 40, convoyEvery: 55, maxMen: 420, campBack: 75 };
/** 敵の陣: 体力・守りの部隊・落とした時の物資 */
export const CAMP = { hp: 420, guards: 2, guardMen: 14, sight: 5, loot: { rice: 60, wood: 60, stone: 50, gold: 60 } };
export const WORKER = { count: 5, speed: 2.6, work: 2.5, carry: { wood: 8, stone: 6 }, amount: { forest: 5, rock: 8 } };
export const RECRUIT_RICE = 60;
export const SEPPUKU = { renown: 10, gold: 50 };
export const OFFICER_BONUS = 1.35;
export const NAMES = ['黒沼 弾正', '鬼塚 兵庫', '榊原 主膳', '霧島 刑部', '猿渡 玄蕃', '白波瀬 監物', '鷹羽 左近', '大槻 内匠', '荒牧 源内', '氷室 帯刀'];
