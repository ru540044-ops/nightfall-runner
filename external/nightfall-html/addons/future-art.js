// 未来の街の絵: 立体の広告 18 枚（横長 6・たて長 12）を 1 枚の絵にまとめる。会社も店も、全部この街の架空の名前。
import { SIGN_TALL, SIGN_WIDE } from './future-plan.js';

export const ART = [1536, 1024];
/** 横長: [大きい字, 小さい字, 色, 模様] */
export const WIDE = [
  ['ナイト', 'この街の、AI', '#5fe8ff', 'eye'], ['第4銀行', '預けた分は、守られる', '#ffd34d', 'bars'], ['空の道 開通', 'SKY ROAD  全線', '#7d9bff', 'lane'],
  ['屋上亭', '出前  30 階まで 5 分', '#ff8a4a', 'bowl'], ['ひかり発電', '今夜も、街じゅうに', '#7dffb0', 'sun'], ['第4セクター', 'おかえりなさい', '#ff6fb0', 'city'],
];
export const TALL = [['未来都市', '#5fe8ff'], ['ナイト電機', '#7d9bff'], ['空中庭園', '#7dffb0'], ['ホテル天空', '#ff6fb0'], ['光の湯', '#5fe8ff'], ['屋上食堂', '#ff8a4a'], ['安全区', '#7dffb0'], ['夜市', '#ff6fb0'], ['月見写真館', '#c79bff'], ['修理屋', '#ffd34d'], ['二十四時', '#ff8a4a'], ['星図書館', '#c79bff']];

/** 絵 n 番の、絵の中の場所 [u, v, 幅, 高さ]（v は下から） */
export function artRect(n) { const [W, H] = ART; if (n < SIGN_WIDE) return [((n % 3) * 512) / W, 1 - ((Math.floor(n / 3) + 1) * 256) / H, 512 / W, 256 / H]; const k = (n - SIGN_WIDE) % SIGN_TALL; return [(k * 128) / W, 0, 128 / W, 512 / H]; }

function motif(c, kind, x, y, col) {   // 右側の絵（120 × 150 ぐらい）
  c.save(); c.translate(x, y); c.strokeStyle = c.fillStyle = col; c.lineWidth = 6;
  if (kind === 'eye') { for (const r of [58, 40]) { c.beginPath(); c.arc(0, 0, r, 0.3, 5.9); c.stroke(); } c.beginPath(); c.arc(0, 0, 18, 0, 7); c.fill(); }
  else if (kind === 'bars') for (let k = 0; k < 5; k++) c.fillRect(-60 + k * 26, 50 - (k + 1) * 20, 18, (k + 1) * 20);
  else if (kind === 'lane') for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(-60, 40 - k * 34); c.quadraticCurveTo(0, 40 - k * 34, 60, 0 - k * 34); c.stroke(); }
  else if (kind === 'bowl') { c.beginPath(); c.arc(0, 0, 54, 0, Math.PI); c.fill(); for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(-26 + k * 26, -14); c.quadraticCurveTo(-10 + k * 26, -36, -26 + k * 26, -60); c.stroke(); } }
  else if (kind === 'sun') { c.beginPath(); c.arc(0, 0, 24, 0, 7); c.fill(); for (let k = 0; k < 12; k++) { const a = k * 0.5236; c.beginPath(); c.moveTo(Math.cos(a) * 36, Math.sin(a) * 36); c.lineTo(Math.cos(a) * 58, Math.sin(a) * 58); c.stroke(); } }
  else for (let k = 0; k < 6; k++) c.strokeRect(-62 + k * 21, 50 - [40, 76, 58, 104, 70, 46][k], 17, [40, 76, 58, 104, 70, 46][k]);
  c.restore();
}
/** 絵を描く。地は濃い色の半透明で、昼でも字が読める */
export function drawArt(c) {
  c.clearRect(0, 0, ...ART); c.textBaseline = 'middle';
  const frame = (x, y, w, h, col) => { c.fillStyle = 'rgba(4,10,22,.62)'; c.fillRect(x + 6, y + 6, w - 12, h - 12); c.strokeStyle = col; c.lineWidth = 5; c.strokeRect(x + 10, y + 10, w - 20, h - 20); c.lineWidth = 12; for (const [a, b, p, q] of [[10, 10, 1, 1], [w - 10, 10, -1, 1], [10, h - 10, 1, -1], [w - 10, h - 10, -1, -1]]) { c.beginPath(); c.moveTo(x + a + p * 34, y + b); c.lineTo(x + a, y + b); c.lineTo(x + a, y + b + q * 34); c.stroke(); } };
  WIDE.forEach(([t, s, col, m], n) => {
    const x = (n % 3) * 512, y = Math.floor(n / 3) * 256; frame(x, y, 512, 256, col); c.fillStyle = '#fff'; c.textAlign = 'left'; let f = 78; do { c.font = `800 ${f}px sans-serif`; f -= 3; } while (f > 24 && c.measureText(t).width > 310);
    c.fillText(t, x + 36, y + 108); c.fillStyle = col; c.font = '700 27px sans-serif'; c.fillText(s, x + 38, y + 182); c.fillRect(x + 38, y + 206, 200, 5); motif(c, m, x + 425, y + 124, col);
  });
  TALL.forEach(([t, col], n) => { const x = n * 128, y = 512, l = [...t], step = Math.min(104, 440 / l.length); frame(x, y, 128, 512, col); c.textAlign = 'center'; c.font = `800 ${Math.min(82, Math.floor(step * 0.86))}px sans-serif`; l.forEach((ch, k) => { c.fillStyle = k % 2 ? col : '#fff'; c.fillText(ch, x + 64, y + 256 + (k - (l.length - 1) / 2) * step); }); });
}
