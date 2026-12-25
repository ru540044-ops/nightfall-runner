// 血と死ぬ決まり（純ロジック）。子ども・友だち・いっしょにいる人は、何をされても死なない。設定「血の表現」がオフなら、だれも死なない
import { isKid } from './fight-rules.js';

/** 死ぬ事がある当たり方。素手と蹴りは、気絶だけ */
export const LETHAL = new Set(['gun', 'club', 'car', 'train']);
export const dies = (p, by, on) => !!on && LETHAL.has(by) && !isKid(p) && !p.pal && !p.follow;
/** 車にはねられて死ぬ速さ m/s（時速 45 km） */
export const CAR_KILL = 12.5;
/** 手配: 1 人目 4・2 人目から 5 */
export const killHeat = (n) => (n > 1 ? 5 : 4);
/** 1 回当たった時の、血の量 0..1。しぶきの数と、服のしみに使う */
export const bloodOf = (by, dmg = 10) => ({ fist: 0.1, club: 0.4, car: 0.6, gun: 0.45, train: 0.9 })[by] * Math.min(1.6, 0.6 + dmg / 45) || 0;
/** 同時に残る人数と、残る秒。見えない所に行くと、いなくなる */
export const BODIES = { most: 8, sec: 90, far: 30 };
/** もう片づけていいか。seen = 画面に入っている */
export const goneBy = (age, d, seen, count) => !seen && (d > BODIES.far || age > BODIES.sec) && (age > BODIES.sec || count > BODIES.most);
/** 画面のふちの血 0..1 */
export const edgeOf = (hp, on) => (on ? Math.max(0, Math.min(1, (70 - hp) / 55)) : 0);
export const CRY = ['きゃーーーっ！', '人が…人がたおれてる！', '救急車！ だれか救急車！', 'うそ…死んでる…！', '逃げて！ みんな逃げて！', 'ひ、人殺しだーーっ！'];
