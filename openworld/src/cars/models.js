// 車種の一覧（純データ）。会社名・車名はすべて架空。単位は m と km/h
import { bikeBody, cruiserBody, scooterBody } from './bike.js';
import { trainBody } from './train.js';
import { KIND } from './body.js';
import { FAST } from './fast.js';
import { FUN } from './fun.js';
import { LUX } from './lux.js';
import { ROYAL } from './royal.js';
import { VOLT } from './volt.js';
import { WORK } from './work.js';

const lamp = (M, { cab }) => { const y = cab(0, 5)[1]; M.box(0, y + 0.1, 0, 0.56, 0.17, 0.2, 0xfff2c8, KIND.sign); };
/** 荷台の箱 */
const cargo = (M) => { M.box(0, 2.0, -0.86, 2.1, 2.1, 4.3, 0xffffff, KIND.second).box(0, 0.86, -0.86, 1.7, 0.16, 4.3, 0x222528, KIND.dark); for (const s of [1, -1]) { M.box(s * 1.06, 1.02, -0.86, 0.03, 0.08, 4.3, 0xb0b4b8, KIND.chrome).box(s * 0.7, 0.62, -3.0, 0.3, 0.12, 0.05, 0xff1c12, KIND.tail).box(s * 0.52, 2, -3.02, 1.0, 1.96, 0.03, 0xf2f2f0, KIND.second); } M.box(0, 2, -3.04, 0.03, 1.9, 0.03, 0x555a5e, KIND.dark); };
/** バスの行き先の光る板と、ドア */
const destination = (side) => (M, { KIND: K }) => { M.box(0, 2.72, 5.27, 1.7, 0.3, 0.06, 0xffa030, K.sign).box(0, 2.72, 5.25, 1.9, 0.42, 0.06, 0x0a0b0c, K.dark); for (const z of [4.35, -0.4]) M.box(1.255 * side, 1.35, z, 0.03, 2.15, 1.15, 0x15191c, K.glass); M.box(0, 3.06, -1, 1.7, 0.16, 3.2, 0xe4e6e6, K.matte); };
/** ピックアップの荷台 */
const bed = (M) => { M.box(0, 1.19, -1.78, 1.5, 0.05, 1.86, 0x17191b, KIND.dark); for (const s of [1, -1]) M.box(s * 0.8, 1.23, -1.78, 0.12, 0.07, 1.9, 0x2a2d30, KIND.dark); M.box(0, 1.23, -2.74, 1.6, 0.07, 0.1, 0x2a2d30, KIND.dark); };
export const MODELS = {
  bike: { name: 'トモエ・ツバメ 400', L: 2.05, W: 0.4, H: 1.2, R: 0.31, front: 0.72, rear: -0.7, build: bikeBody, bike: 1, seat: [0.2, -0.3], speed: 180, accel: 5, price: 780_000 },
  scooter: { name: 'ミツバチ・ポコ 125', L: 1.86, W: 0.38, H: 1.2, R: 0.235, front: 0.66, rear: -0.6, build: scooterBody, bike: 1, seat: [0.14, -0.36], voice: 1.9, speed: 96, accel: 3.2, price: 290_000 },
  chopper: { name: 'ボールダー・ロードキャプテン', L: 2.42, W: 0.44, H: 1.2, R: 0.325, front: 0.9, rear: -0.82, build: cruiserBody, bike: 1, seat: [0.06, -0.32], voice: 0.85, speed: 188, accel: 5.2, price: 2_900_000 },
  train: { L: 19.5, W: 1.42, H: 3.7, R: 0.43, end: 1, line: 0x7fb93a, build: trainBody }, coach: { L: 19.5, W: 1.42, H: 3.7, R: 0.43, end: 0, line: 0x7fb93a, build: trainBody },
  sedan: { name: 'アサヒ・レガート', L: 4.62, W: 0.89, H: 1.44, R: 0.325, front: 1.38, rear: -1.36, belt: [[2.31, 0.66], [2.1, 0.76], [1.05, 0.93], [0, 0.955], [-1.4, 0.99], [-2.1, 1], [-2.31, 0.92]], cab: [1.12, 0.32, -0.82, -1.72], pillar: -0.16, tumble: 0.42, face: { grille: [0.5, 1.7, 3.7], intake: [0.62, 0.3, 1.1], head: [0.58, 1.12, 3.5, 4.75], tail: [0.55, 1.12, 3.6, 4.9], bar: [0.44, 2.7, 2.95] }, speed: 185, accel: 3.6, price: 2_800_000 },
  kei: { name: 'ミツバチ・ポンテ', L: 3.4, W: 0.74, H: 1.74, R: 0.29, front: 1.12, rear: -1.22, nose: 0.4, tail: 0.24, nf: 3.6, nr: 6, belt: [[1.7, 0.78], [1.5, 0.9], [1.08, 1.0], [0, 1.02], [-1.7, 1.03]], cab: [1.22, 0.66, -1.45, -1.66], pillar: -0.05, fw: 1.15, tumble: 0.1, glassW: 0.95, cp: 1.7, lean: [0.1, 0.02], face: { grille: [0.42, 2.0, 3.2], intake: [0.6, 0.4, 1.3], head: [0.6, 1.1, 3.4, 5], tail: [0.72, 1.04, 2.6, 5.2], bar: [0.44, 3.2, 3.45] }, speed: 130, accel: 2.3, price: 1_300_000 },
  van: { name: 'アサヒ・ノースター', L: 4.72, W: 0.88, H: 1.86, R: 0.33, front: 1.5, rear: -1.4, nose: 0.5, tail: 0.3, nr: 5, belt: [[2.36, 0.82], [2.1, 0.94], [1.6, 1.06], [0, 1.08], [-2.36, 1.1]], cab: [1.78, 0.86, -1.9, -2.28], pillar: 0.3, dz: 0.7, tumble: 0.14, glassW: 0.95, cp: 1.6, lean: [0.12, 0.03], face: { grille: [0.62, 1.4, 4.1], head: [0.6, 1.14, 3.7, 5], tail: [0.74, 1.05, 2.6, 5.2], bar: [0.6, 3.9, 4.15] }, speed: 165, accel: 2.8, price: 3_600_000 },
  suv: { name: 'トモエ・リッジ', L: 4.6, W: 0.93, H: 1.7, R: 0.365, sill: 0.28, front: 1.4, rear: -1.34, belt: [[2.3, 0.84], [2.1, 0.96], [1.15, 1.08], [0, 1.1], [-2.3, 1.14]], cab: [1.2, 0.5, -1.4, -2.02], pillar: -0.14, tumble: 0.3, tw: 0.24, face: { grille: [0.56, 1.6, 3.9], intake: [0.6, 0.3, 1.1], head: [0.6, 1.12, 3.9, 4.9], tail: [0.55, 1.1, 3.4, 4.8], bar: [0.5, 2.9, 3.15] }, speed: 190, accel: 3.6, price: 4_200_000 },
  taxi: { name: 'タクシー', L: 4.4, W: 0.85, H: 1.74, R: 0.315, front: 1.36, rear: -1.34, nose: 0.5, belt: [[2.2, 0.76], [2, 0.88], [1.3, 1], [0, 1.02], [-2.2, 1.06]], cab: [1.4, 0.72, -1.4, -2.0], pillar: 0.02, tumble: 0.16, glassW: 0.94, face: { grille: [0.5, 1.6, 3.5], intake: [0.6, 0.3, 1.1], head: [0.6, 1.12, 3.5, 4.9], tail: [0.72, 1.05, 2.8, 5] }, extra: lamp, speed: 160, accel: 3, price: 0 },
  truck: { name: 'はやぶさ便 トラック', L: 6.2, W: 1.02, H: 2.12, R: 0.36, sill: 0.34, front: 2.2, rear: -1.7, nose: 0.3, tail: 0.2, nf: 5, nr: 6, crown: 0, belt: [[3.1, 1.2], [2.9, 1.3], [1.62, 1.32], [1.5, 0.9], [-3.1, 0.88]], cab: [2.94, 2.62, 1.72, 1.6], pillar: 1.72, doors2: 0, quarter: 0, fw: 1.05, rw: 1.05, tumble: 0.1, glassW: 0.97, tw: 0.26, lean: [0.03, 0], face: { grille: [0.6, 1.7, 3], head: [0.62, 1.05, 1.9, 3.1], tail: [0.9, 1.0, 2, 3] }, extra: cargo, speed: 125, accel: 1.6, price: 5_500_000 },
  bus: { name: '星渡市バス', L: 10.6, W: 1.24, H: 3.02, R: 0.48, sill: 0.3, front: 2.75, rear: -3.0, nose: 0.34, tail: 0.3, nf: 7, nr: 8, crown: 0, belt: [[5.3, 1.24], [-5.3, 1.3]], cab: [5.24, 5.08, -5.08, -5.26], pillar: 1.2, doors2: 0, quarter: 0, fw: 1.02, rw: 1.02, tumble: 0.05, glassW: 0.985, tw: 0.28, lean: [0.02, 0], face: { grille: [0.4, 0.5, 1.2], head: [0.66, 1.02, 1.8, 3.0], tail: [0.85, 1.02, 2, 5] }, extra: destination(1), speed: 90, accel: 1.4, price: 0 },
  sports: { name: 'ハヤテ・GT', L: 4.42, W: 0.94, H: 1.23, R: 0.345, sill: 0.15, front: 1.32, rear: -1.28, nose: 0.72, nf: 2.5, belt: [[2.21, 0.52], [1.9, 0.62], [0.9, 0.82], [0, 0.86], [-1.3, 0.94], [-2.0, 0.95], [-2.21, 0.86]], cab: [0.92, 0.08, -0.66, -1.86], pillar: -0.5, doors2: 0, quarter: 0, fw: 1.35, tumble: 0.5, tw: 0.27, rim: 1, lean: [0.2, 0.1], face: { grille: [0.42, 1.2, 2.6], intake: [0.72, 0.2, 1], head: [0.62, 1.3, 3.7, 4.5], tail: [0.2, 1.12, 4, 4.7], wing: 1 }, speed: 290, accel: 6.8, price: 12_000_000 },
  police: { name: 'パトカー', L: 4.72, W: 0.9, H: 1.46, R: 0.33, front: 1.42, rear: -1.38, belt: [[2.36, 0.68], [2.12, 0.78], [1.05, 0.95], [0, 0.97], [-1.4, 1.01], [-2.36, 0.94]], cab: [1.12, 0.32, -0.86, -1.76], pillar: -0.16, tumble: 0.4, face: { grille: [0.5, 1.7, 3.7], intake: [0.62, 0.3, 1.1], head: [0.58, 1.12, 3.5, 4.75], tail: [0.55, 1.12, 3.6, 4.9] }, extra: (M, { cab }) => { const y = cab(0, 5)[1]; M.box(0, y + 0.05, -0.1, 1.1, 0.05, 0.22, 0x1a1c1e, KIND.dark); for (const s of [1, -1]) M.box(s * 0.33, y + 0.13, -0.1, 0.44, 0.12, 0.2, 0xff2018, KIND.sign); }, speed: 210, accel: 4.6, price: 0 },
};
Object.assign(MODELS, {
  royal: ROYAL, ...FAST, ...LUX, ...FUN, ...WORK, ...VOLT,
  pickup: { name: 'ボールダー・ホーク', L: 5.6, W: 0.98, H: 1.9, R: 0.4, sill: 0.38, front: 1.72, rear: -1.66, nose: 0.42, tail: 0.24, nf: 5, nr: 6, belt: [[2.8, 1.02], [2.58, 1.14], [1.35, 1.2], [0, 1.21], [-2.8, 1.2]], cab: [1.22, 0.62, -0.62, -0.84], pillar: 0.0, quarter: 0, tumble: 0.2, tw: 0.27, glassW: 0.95, face: { grille: [0.62, 1.16, 3.6], intake: [0.52, 0.2, 1.1], head: [0.72, 1.14, 3.7, 4.8], tail: [0.72, 1.14, 3.8, 5], bar: [0.6, 4.4, 4.6] }, extra: bed, speed: 175, accel: 3.7, price: 6_200_000 },
  usbus: { ...MODELS.bus, name: 'サンタルナ市バス', extra: destination(-1) },
  cruiser: { ...MODELS.police, name: '警察の車', L: 4.95, W: 0.95, extra: (M, { cab }) => { const y = cab(0, 5)[1]; M.box(0, y + 0.05, -0.1, 1.16, 0.05, 0.24, 0x1a1c1e, KIND.dark); for (const s of [1, -1]) M.box(s * 0.34, y + 0.13, -0.1, 0.48, 0.12, 0.22, s > 0 ? 0xff2018 : 0x2048ff, KIND.sign); } },
});
/** 色が決まっている車 */
export const FIXED = Object.fromEntries(Object.entries(MODELS).filter(([, m]) => m.fixed !== undefined).map(([k, m]) => [k, m.fixed]));
/** 日本の車の色 */
export const PAINTS = [0xeef0f0, 0xd9dcde, 0x15171a, 0x8a9094, 0x1c2f52, 0x7a1a1e, 0xe9ecec, 0x2a3b34, 0x9a8f7c, 0x35506e];
