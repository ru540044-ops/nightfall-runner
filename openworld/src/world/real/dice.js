// 本物の街の「場所で決まる乱数」（純ロジック）。同じ場所なら、いつ・どの Worker で作っても同じ
import { bounds } from './poly.js';

/** 場所から決まる乱数 0..1（k = 何番目か） */
export const chance = (x, z, k) => { let h = Math.imul(Math.round(x * 8) + 7919 * k, 73856093) ^ Math.imul(Math.round(z * 8) + 104729 * k, 19349663); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** 建物を囲む四角の、まん中 */
export const centerOf = (r) => { const b = bounds(r); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };
const CELL = 26;
/** 高いビルの見た目を決める乱数 3 つ。近くの形と、地平線の箱（場所が 1〜2 m ずれる）とで同じになるように、26 m ごとに区切って決める */
export const towerDice = (x, z) => { const a = Math.floor(x / CELL) * CELL + 5, b = Math.floor(z / CELL) * CELL + 5; return [1, 2, 3].map((k) => chance(a, b, k)); };
/** この高さから上は、towerDice で決める */
export const TOWERS = 45;
