// 線路への転落と、電車の急停止の決まり（純ロジック）。子ども・友だち・いっしょにいる人は落ちない。自分から落ちる人もいない
import { isKid } from '../fight-rules.js';
import { EDGE } from '../../world/real/platform.js';

/** 落ちるまで・たおれている・起き上がって上がる場所へ行く・よじ登る [秒] */
export const FALL = { drop: 0.5, lie: 3.6, rise: 0.8, walk: 1.2, climb: 0.9 };
/** 急ブレーキの強さ m/s²・はねられて死ぬ速さ m/s・運転見合わせの秒・その場で止まる秒・安全の確認の秒 */
export const DECEL = 2.9, KILL_V = 3, HOLD = 150, STAY = 45, CHECK = 12;
export const pushable = (p) => !isKid(p) && !p.pal && !p.follow && !p.dead && !p.fell && !p.beat && !(p.down > 0);
/** 運転士がブレーキをかける所。gap = 先頭から人まで m。on = 血の表現がオンの時は、気づくのが遅れて、速い電車は止まりきれない。オフの時は、かならず手前で止まる */
export const brakeAt = (v, on) => (on ? 6 + v * 0.8 : 5 + v * 0.7 + (v * v) / (2 * DECEL));
/** ブレーキの後、人の所に来た時の速さ */
export const speedAt = (v, gap) => Math.sqrt(Math.max(0, v * v - 2 * DECEL * Math.max(0, gap)));
/** 線路の上の人（ふちから d m。マイナス = 線路の側）に、車体が当たるか */
export const inWay = (d) => Math.abs(d + EDGE) < 1.55;
/** 主人公 m が、人 p（ふちから pd m）を線路へ突き落とせる所にいるか。md = 主人公のふちからの距離 */
export const canPush = (md, pd, along) => pd < 1.95 && md > pd + 0.25 && md - pd < 1.35 && Math.abs(along) < 0.75;
/** 落ちた人の場所: t 秒目 → [ふちからの距離, 床からの高さ, 動き] */
export function fallPose(t, d0, rise) {
  const at = -EDGE + 0.3, side = -0.5; let q = t; if (q < FALL.drop) { const k = q / FALL.drop; return [d0 + (at - d0) * k, -rise * k * k, 'fall']; } q -= FALL.drop; if (q < FALL.lie) return [at, -rise, 'down']; q -= FALL.lie; if (q < FALL.rise) return [at, -rise, 'cower']; q -= FALL.rise; if (q < FALL.walk) return [at + (side - at) * (q / FALL.walk), -rise, 'walk']; q -= FALL.walk; if (q < FALL.climb) { const k = q / FALL.climb; return [side + (0.7 - side) * k, -rise * (1 - k), 'cower']; } return null;
}
