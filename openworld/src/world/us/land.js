// アメリカの道路の決まり（右側通行）
import { CX, CZ } from '../jp/grid.js';
import { BACK, HALF, LANES, SPEED, WALK, armsAt, signalAt } from './plan.js';

export const US_ROADS = { armsAt, signalAt, CX, CZ, HALF, BACK, LANES, SPEED, WALK, left: false, us: true };
