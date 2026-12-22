// 値動きの計算（純ロジック。画面・ゲーム・時計に触らない）。1 回 = 10 秒。
// 値段 p は「本当の値打ち」f をすぐ後ろで追う（遅すぎると、上がっている株を追うだけでもうかってしまう）。f は少しずつ揺れ、ニュースでまとまって動き、長い時間をかけて もとの値段へ戻る（無限に上がらない・つぶれない）。
// 乱数の種も一緒に保存するので、開き直しても引き直しにはならない。
import { ASSETS, COMPANIES, assetOf } from './market-data.js';
import { NEWS } from './market-news.js';

export const TICK_MS = 10000, DAY_TICKS = 38, HIST = 120, LONG = 6;   // ゲームの 1 日 = 380 秒。グラフは 10 秒ごと 120 点と、1 分ごと 120 点
const PULL = 0.5, HOMING = 1 / 2160, JITTER = 0.0016, LOW = Math.log(0.1), HIGH = Math.log(20), GROW_T = 18000;
const NEWS_MIN = 14, NEWS_VAR = 17, DELAY = 3, KEEP = 24;

const next = (s) => { s.s = (s.s + 0x6D2B79F5) >>> 0; let t = s.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = (s) => Math.sqrt(-2 * Math.log(1 - next(s))) * Math.cos(6.283185307 * next(s));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function newMarket(seed) {
  const s = { v: 1, t: 0, s: seed >>> 0, p: {}, f: {}, h: {}, H: {}, news: [], due: [], wait: 8, cool: 0 };
  for (const a of ASSETS) { s.f[a.id] = clamp(gauss(s) * a.fv * 12, -0.3, 0.3); s.p[a.id] = s.f[a.id]; s.h[a.id] = []; s.H[a.id] = []; }
  for (let i = 0; i < HIST; i++) step(s, true);   // 最初からグラフが見えるように、20 分ぶん動かしておく
  s.t = 0; s.news = []; s.due = []; return s;
}
/** 画面に出す値段・売り買いする値段（yen）。通貨は小数 1 桁まで */
export function rateOf(s, id) { const a = assetOf(id); if (!a) return 0; const v = a.base * Math.exp(s.p[id]); return a.dec ? Math.max(0.1, Math.round(v * 10) / 10) : Math.max(1, Math.round(v)); }

/** 1 回（10 秒）進める。返り値 = { day: 配当の日か, news: 出たニュース } */
export function step(s, quiet = false) {
  s.t++; const out = { day: !quiet && s.t % DAY_TICKS === 0, news: null };
  for (const d of s.due) if (d.at === s.t) push(s, d.id, d.j);
  s.due = s.due.filter((d) => d.at > s.t);
  for (const a of ASSETS) {
    const id = a.id, goal = a.grow ? Math.log(1 + (a.grow - 1) * (1 - Math.exp(-s.t / GROW_T))) : 0;   // 育つ会社は、長く遊ぶほど もとの値段が上がる
    s.f[id] = clamp(s.f[id] + (goal - s.f[id]) * HOMING + a.fv * gauss(s), LOW, HIGH);
    s.p[id] = clamp(s.p[id] + (s.f[id] - s.p[id]) * PULL + JITTER * gauss(s), LOW, HIGH);
    const v = rateOf(s, id), h = s.h[id], H = s.H[id]; h.push(v); if (h.length > HIST) h.shift(); if (s.t % LONG === 0) { H.push(v); if (H.length > HIST) H.shift(); }
  }
  if (s.cool > 0) s.cool--;
  if (!quiet && --s.wait <= 0) { s.wait = NEWS_MIN + Math.floor(next(s) * NEWS_VAR); out.news = addNews(s); }
  return out;
}
/** 本当の値打ちを動かす（j = 割合の対数） */
export function push(s, id, j) { if (id in s.f) s.f[id] = clamp(s.f[id] + j, LOW, HIGH); }

/** ニュースを 1 つ出す。確かな知らせは必ず当たる。うわさは当たれば大きいが、半分は外れて逆へ動く。値段が動き出すのは 30 秒あと */
export function addNews(s, pick = null) {
  const c = pick || COMPANIES[Math.floor(next(s) * COMPANIES.length)], good = next(s) < 0.52, rumor = next(s) < 0.4, k = Math.floor(next(s) * 3), hit = !rumor || next(s) < 0.5;
  const size = rumor ? 0.08 + next(s) * 0.1 : 0.05 + next(s) * 0.08, j = hit ? size : -size * 0.6; s.due.push({ id: c.id, at: s.t + DELAY, j: good ? j : -j });
  const n = { t: s.t, id: c.id, good, rumor, text: NEWS[c.id][good ? 'g' : 'b'][k] }; s.news.unshift(n); s.news.length = Math.min(s.news.length, KEEP); return n;
}
/** ゲームの出来事。手数料（往復 2%）より小さいので、これだけを狙って売り買いしても、もうからない */
export function gameEvent(s, tag, j) {
  if (tag === 'boss' && s.cool > 0) return false; if (tag === 'boss') s.cool = 60;
  for (const c of COMPANIES) if (c.tags.includes(tag)) push(s, c.id, clamp(j, -0.015, 0.015)); return true;
}
/** 管理者の命令: 全部の株を急に上げる・下げる */
export function shock(s, j) { for (const c of COMPANIES) { push(s, c.id, j); s.p[c.id] = clamp(s.p[c.id] + j * 0.6, LOW, HIGH); } }

/** 保存から戻す。形がおかしければ null */
export function reviveMarket(d) {
  if (!d || d.v !== 1 || !Number.isInteger(d.t) || d.t < 0 || !Number.isInteger(d.s) || !d.p || !d.f) return null; const n = newMarket(d.s), arr = (a) => (Array.isArray(a) ? a.filter((v) => Number.isFinite(v) && v > 0).slice(-HIST) : []);
  for (const a of ASSETS) { const p = d.p[a.id], f = d.f[a.id]; if (Number.isFinite(p) && Number.isFinite(f)) { n.p[a.id] = clamp(p, LOW, HIGH); n.f[a.id] = clamp(f, LOW, HIGH); const h = arr(d.h && d.h[a.id]), H = arr(d.H && d.H[a.id]); if (h.length) n.h[a.id] = h; n.H[a.id] = H; } }
  const known = (x) => x && COMPANIES.some((c) => c.id === x.id);
  n.t = d.t; n.s = d.s >>> 0; n.wait = Number.isInteger(d.wait) ? clamp(d.wait, 1, 40) : 10; n.cool = Number.isInteger(d.cool) ? clamp(d.cool, 0, 60) : 0;
  n.due = (Array.isArray(d.due) ? d.due : []).filter((x) => known(x) && Number.isInteger(x.at) && Number.isFinite(x.j)).map((x) => ({ id: x.id, at: x.at, j: clamp(x.j, -0.2, 0.2) })).slice(0, 20);
  n.news = (Array.isArray(d.news) ? d.news : []).filter((x) => known(x) && Number.isInteger(x.t) && typeof x.text === 'string').map((x) => ({ t: x.t, id: x.id, good: !!x.good, rumor: !!x.rumor, text: x.text.slice(0, 60) })).slice(0, KEEP); return n;
}
