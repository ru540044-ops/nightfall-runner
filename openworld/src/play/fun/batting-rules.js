// バッティングの決まり（純ロジック）: 球の速さと来る時間・ふった時のずれ → 打球。角度・飛んだ距離・当たりの名前
export const PITCH = [['80 キロ', 80, '子どもから'], ['110 キロ', 110, 'ふつう'], ['140 キロ', 140, '高校野球'], ['160 キロ', 160, 'プロの世界']];
export const RUN = 18.2;   // 機械からベースまで m
export const flightOf = (kmh) => RUN / (kmh / 3.6);
/** ふってから、バットがベースの上に来るまで（秒） */
export const LAG = 0.15;
/** off = 当たる時刻 − 球がベースに来る時刻（秒。マイナス = 早い）。wide = 芯の広さ。戻り値 { hit, deg 左右の角度（−左 +右）, up 打ち上げ角, v 打球の速さ m/s, dist 飛ぶ距離, name } */
export function swing(off, kmh, rnd = Math.random) {
  const a = Math.abs(off), win = 0.085 + (120 - kmh) * 0.0002; if (a > win) return { hit: false, name: off < 0 ? '早い！' : 'おそい！', deg: 0, up: 0, v: 0, dist: 0 }; const q = 1 - a / win, sweet = q ** 0.7, deg = (off / win) * 52 + (rnd() - 0.5) * 8, up = 6 + sweet * 24 + (rnd() - 0.5) * (34 - 22 * sweet), v = 16 + sweet * 30 + (kmh - 80) * 0.04, foul = Math.abs(deg) > 45, dist = foul ? 0 : carry(v, up);
  return { hit: true, deg, up, v, dist, foul, name: foul ? 'ファウル' : dist >= 105 ? 'ホームラン！！' : up < 4 ? 'ゴロ' : dist > 75 ? '長打！' : dist > 45 ? 'ヒット！' : up > 38 ? 'フライ' : 'ヒット' };
}
/** 空気のていこうを入れた、飛ぶ距離 */
export function carry(v, up) { const a = (up * Math.PI) / 180; let x = 0, y = 1, vx = Math.cos(a) * v, vy = Math.sin(a) * v; for (let i = 0; i < 900 && y > 0; i++) { const s = Math.hypot(vx, vy), k = 0.0053 * s * 0.01; vx -= vx * k; vy -= (vy * k + 9.8 * 0.01); x += vx * 0.01; y += vy * 0.01; } return x; }
export const pointsOf = (r) => (!r.hit || r.foul ? 0 : r.dist >= 105 ? 10 : r.dist > 75 ? 6 : r.dist > 45 ? 4 : r.name === 'ゴロ' ? 1 : 2);
