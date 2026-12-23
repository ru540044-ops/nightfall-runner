// 日本の道路の決まり（車の流れ・人・信号が使う）
import { CX, CZ } from './grid.js';
import { BACK, HALF, armsAt, signalAt } from './plan.js';

export const JP_ROADS = { armsAt, signalAt, CX, CZ, HALF, BACK, left: true, scramble: (a, b) => a === 0 && b === 0 };
