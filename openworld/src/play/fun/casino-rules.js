// カジノの決まり（純ロジック）: スロット・ブラックジャック・ルーレット。賭けるのはゲームの中のお金だけ。1 日の負けに上限がある
export const BETS = [150, 750, 1500, 7500, 15000], DAY_LIMIT = 300_000;
/** 今日はもう賭けられないか。c = { day, net 今日の勝ち負け } */
export const stopped = (c, day, bet = 0) => !!c && c.day === day && c.net - bet < -DAY_LIMIT;
export function record(c, day, d) { if (c.day !== day) { c.day = day; c.net = 0; } c.net += d; return c; }
// ---- スロット。絵: 0 = 7・1 = BAR・2 = ベル・3 = スイカ・4 = チェリー・5 = ダイヤ
export const STRIP = [5, 4, 3, 2, 5, 4, 1, 3, 5, 2, 4, 5, 0, 3, 5, 4, 1, 2, 5, 3], THREE = [300, 60, 20, 10, 8, 3];
/** 止まった 3 つの絵 → 何倍か */
export function payout([a, b, c]) { if (a === b && b === c) return THREE[a]; const n = (a === 4) + (b === 4) + (c === 4); return n === 2 ? 2 : n === 1 ? 1 : 0; }
export const spin = (rnd = Math.random) => [0, 1, 2].map(() => Math.floor(rnd() * STRIP.length));
export const faces = (at) => at.map((i) => STRIP[i % STRIP.length]);
/** 長く遊んだ時に、もどってくる割合 */
export function slotReturn() { const n = STRIP.length; let s = 0; for (const a of STRIP) for (const b of STRIP) for (const c of STRIP) s += payout([a, b, c]); return s / n ** 3; }
// ---- ブラックジャック。札 = 0..51（数字 = n % 13 + 1、印 = n / 13）
export const numberOf = (c) => (c % 13) + 1;
export function shoe(rnd = Math.random, decks = 4) { const L = Array.from({ length: 52 * decks }, (_, i) => i % 52); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }
/** 手の合計。{ n, soft } */
export function total(h) { let n = 0, ace = 0; for (const c of h) { const v = Math.min(10, numberOf(c)); n += v; if (v === 1) ace++; } const soft = ace > 0 && n <= 11; return { n: soft ? n + 10 : n, soft }; }
export const natural = (h) => h.length === 2 && total(h).n === 21;
/** 親は 17 以上で止まる */
export const dealerHits = (h) => total(h).n < 17;
/** 結果。戻り値 = 賭け金の何倍もどるか（0 負け・1 引き分け・2 勝ち・2.5 ブラックジャック） */
export function settle(me, dealer) { const a = total(me).n, b = total(dealer).n; if (a > 21) return 0; if (natural(me)) return natural(dealer) ? 1 : 2.5; if (natural(dealer)) return 0; return b > 21 || a > b ? 2 : a === b ? 1 : 0; }
// ---- ルーレット（0〜36）
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const colorOf = (n) => (n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black');
/** 賭け方: 名前・当たる数・もどる倍 */
export const PLACES = { red: ['赤', (n) => REDS.has(n), 2], black: ['黒', (n) => n > 0 && !REDS.has(n), 2], odd: ['奇数', (n) => n % 2 === 1, 2], even: ['偶数', (n) => n > 0 && n % 2 === 0, 2], d1: ['1〜12', (n) => n >= 1 && n <= 12, 3], d2: ['13〜24', (n) => n >= 13 && n <= 24, 3], d3: ['25〜36', (n) => n >= 25, 3] };
/** at = 'red' など、または数字。戻り値 = 何倍もどるか */
export const winOf = (at, n) => (typeof at === 'number' ? (at === n ? 36 : 0) : PLACES[at][1](n) ? PLACES[at][2] : 0);
