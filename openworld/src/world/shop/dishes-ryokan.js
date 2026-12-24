// 旅館の食事（純ロジック）: 会席の 3 回分と、朝ごはん。向き +z = 食べる人の側
import { DISHES } from './dishes.js';
import { LAC, WH, fish, gohan, leaf, lemon, miso, on, pickles } from './dish-kit.js';

const mat = (K, w = 0.62, d = 0.4) => K.s(0, 0, 0, w, 0.016, d, LAC, 0.007, 'gloss').b(0, 0.0155, 0, w - 0.04, 0.0015, d - 0.04, 0x2a0f0c, 'gloss'), Y = 0.017;
const sticks = (K, z = 0.17) => { for (const s of [-1, 1]) K.t([[-0.09, 0.03, z + s * 0.006], [0.11, 0.028, z + s * 0.004]], 0.0035, 0xb8382a, 'gloss', 5); K.b(0.1, Y, z, 0.02, 0.01, 0.03, WH, 'gloss'); };
/** 小鉢 */
const kobachi = (K, x, z, c, food) => { K.l(x, Y, z, [[0.022, 0], [0.042, 0.02], [0.048, 0.04], [0.044, 0.04], [0.034, 0.024], [0, 0.02]], c, 'gloss', 18); for (let i = 0; i < 6; i++) K.s(x + Math.sin(i * 1.05) * 0.018, 0.045, z + Math.cos(i * 1.05) * 0.018, 0.024, 0.016, 0.02, food[i % food.length], 0.007, 'gloss'); };
export const COURSES = [
  ['先付けと、お造り', '季節の小鉢 3 つと、今朝とれた魚のお造りです。', (K) => { mat(K, 0.66, 0.42); on(K, 0.12, -0.04, DISHES.sashimi, Y); kobachi(K, -0.25, -0.12, 0x3f5a6a, [0x7a9a4a, 0xe8e0c8]); kobachi(K, -0.14, -0.13, 0x8a4a34, [0xe88a3a, 0xf0d878]); kobachi(K, -0.21, 0, 0x4a5a3a, [0x4a3a5a, 0xd8d0c0]); sticks(K); }],
  ['焼き物と、天ぷら', '川魚の塩焼きと、山菜の天ぷら。塩でどうぞ。', (K) => { mat(K, 0.7, 0.42); on(K, 0.1, -0.05, DISHES.tempura, Y); K.s(-0.19, Y, -0.05, 0.27, 0.014, 0.13, 0x3a4a52, 0.006, 'gloss'); fish(K, -0.19, 0.031, -0.05, 0.2); leaf(K, -0.29, 0.034, -0.01, 1, 0x4a8a3a, 0.4); lemon(K, -0.1, 0.031, -0.01); sticks(K); }],
  ['なべと、ごはん', '地元の牛と野菜のなべに、ごはん・みそ汁・つけもの。', (K) => { mat(K, 0.72, 0.44); on(K, 0.14, -0.05, DISHES.nabe, Y); on(K, -0.25, 0.06, gohan, Y); on(K, -0.11, 0.09, miso, Y); on(K, -0.2, -0.1, pickles, Y); sticks(K, 0.19); }],
];
/** 朝ごはん */
export const MORNING = (K) => { mat(K, 0.7, 0.46); on(K, 0, 0, DISHES.breakfast, Y); };
export const MEALS = COURSES.map((c) => c[2]);
