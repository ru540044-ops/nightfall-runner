// 日本の道路の決まり（車の流れ・人・信号が使う）
import { CX, CZ } from './grid.js';
import { BACK, HALF, armsAt, signalAt } from './plan.js';

/** 神社の参道（鳥居の道）には、車は入らない */
const carArms = (a, b) => (a === 0 && (b === -42 || b === -43) ? { ...armsAt(a, b), [b === -42 ? 'n' : 's']: 0 } : armsAt(a, b));
export const JP_ROADS = { armsAt: carArms, signalAt, CX, CZ, HALF, BACK, left: true, scramble: (a, b) => a === 0 && b === 0 };
