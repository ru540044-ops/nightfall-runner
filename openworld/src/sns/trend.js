// SNS の話題（純ロジック）: 今日の話題 10 個・タグの広がり・公式マーク・広告の収入・投稿の炎上
import { HOT, TAGS } from './lines-more.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (n) => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const OK_FANS = 10_000, TOP = 10;
/** 今日の話題 [{ tag, topic, n 投稿の数, mine 自分のした事 }]。S.hot = 自分のした事の勢い */
export function trendsOf(S, land, day, now) {
  const base = TAGS[land].map(([tag, topic], i) => ({ tag, topic, n: Math.round(600 + mix(day * 97 + i * 31 + (land === 'us' ? 7 : 0)) ** 2 * 42_000), mine: 0 }));
  for (const h of S.hot || []) { const v = heatOf(h, now); if (h.land === land && v > 0.35) base.push({ tag: h.tag, topic: 'talk', k: h.k, n: Math.round(v * 9000), mine: 1 }); }
  return base.sort((a, b) => b.n - a.n).slice(0, TOP);
}
/** 話題の勢い。10 時間で半分 */
export const heatOf = (h, now) => h.v * 0.5 ** (Math.max(0, now - h.t) / 10);
/** 自分のした事が、話題にのる */
export function stirUp(S, k, land, now) { const q = HOT[k]; if (!q) return null; const L = (S.hot ||= []), tag = q[land === 'us' ? 1 : 0]; let h = L.find((o) => o.tag === tag); if (h) h.v = Math.min(12, heatOf(h, now) + q[2]); else L.push((h = { tag, land, k, v: q[2] })); h.t = now; L.sort((a, b) => heatOf(b, now) - heatOf(a, now)); L.length = Math.min(L.length, 8); return h; }
export const tagsIn = (text) => [...new Set(text.match(/[#＃][^\s#＃、。！？!?]+(?: \d+ km)?/g) || [])].map((t) => t.replace('＃', '#'));
/** 話題のタグを付けた投稿の、広まりやすさ 1〜1.8。付けすぎは、きらわれる */
export function trendBoost(text, L) { const T = tagsIn(text), hit = L.filter((q) => T.includes(q.tag)).length; return hit ? clamp(1 + 0.35 * Math.min(2, hit) + (L.slice(0, 3).some((q) => T.includes(q.tag)) ? 0.15 : 0) - Math.max(0, T.length - 4) * 0.12, 0.9, 1.8) : clamp(1 - Math.max(0, T.length - 5) * 0.06, 0.7, 1); }
/** 広告の収入: 公式マークのある人だけ。got = きのうから増えた、いいねの数 */
export const adPay = (fans, got) => (fans < OK_FANS ? 0 : Math.round(clamp(fans * 0.05 + got * 1.6, 0, 60_000) / 10) * 10);
/** 迷惑な事をした時の、投稿の荒れやすさ（S.bad 0..100） */
export const BAD = { kill: 60, shoot: 16, mug: 14, hurt: 8, fight: 4, tease: 7, road: 7, shop: 12 };
export const addBad = (S, k) => { S.bad = clamp((S.bad || 0) + (BAD[k] || 0), 0, 100); }, coolBad = (S, dh) => { S.bad = Math.max(0, (S.bad || 0) - dh * 2.2); };
/** 炎上の強さ 0..100。heat = 配信の炎上 */
export const burnOf = (S, heat = 0) => Math.max(S.bad || 0, heat * 0.8);
/** 1 時間でへるフォロワー */
export const leaving = (fans, burn) => (burn < 35 ? 0 : fans * 0.0022 * ((burn - 25) / 40));
/** あやまる投稿: 1 日 1 回。だんだん効かなくなる */
export function pardon(S, day) { if (S.sorry === day) return 0; const n = S.sorry && day - S.sorry < 4 ? 0.5 : 1; S.sorry = day; S.bad = (S.bad || 0) * (1 - 0.6 * n); return n; }
/** アンケートの票: 投稿の人気から決める。lean 0..1 = 左が選ばれやすさ */
export const votesOf = (likes, lean) => { const n = Math.round(likes * 0.8) + 3, a = Math.round(n * clamp(lean, 0.08, 0.92)); return [a, n - a]; };
