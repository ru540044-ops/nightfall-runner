// 地図に「遊」の印を出す、外の遊び場 [x, z]（純データ）: 遊園地・観覧車・ゴルフ・カジノ街
import { FAIR_GATE } from './outside.js';
import { WHEELS } from './coaster.js';
import { WHEEL } from '../us/marks.js';
import { STADIUM_GATE } from './stadium.js';
export const FUN_PINS = { jp: [FAIR_GATE.jp, STADIUM_GATE, [WHEELS.jp.x, WHEELS.jp.z + 14]], us: [FAIR_GATE.us, [WHEEL.x + 12, WHEEL.z], [2848, 56]] };
