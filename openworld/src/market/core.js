// 値動きの計算（純ロジック）。1 回 = 10 秒。
// 値段 p は「本当の値打ち」f をすぐ後ろで追う。f は少しずつ揺れ、ニュースでまとまって動き、長い時間をかけて もとの値段へ戻る（無限に上がらない・つぶれない）。
// 乱数の種も一緒に保存するので、開き直しても引き直しにはならない。
import { COMPANIES, NEWS, companyOf } from './data.js';

export const TICK = 10, HIST = 120, LONG = 6, FEE = 0.01, TICKS_HOUR = 12, LIMIT = 20_000_000;   // LIMIT = 1 社に持てる値打ちの上限（円）。グラフ: 10 秒ごと 120 点（20 分）と、1 分ごと 120 点（2 時間）
const PULL = 0.5, HOMING = 1 / 2160, JITTER = 0.0016, LOW = Math.log(0.1), HIGH = Math.log(20), GROW_T = 18000, NEWS_MIN = 9, NEWS_VAR = 13, DELAY = 3, KEEP = 24;
const next = (s) => { s.s = (s.s + 0x6d2b79f5) >>> 0; let t = s.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = (s) => Math.sqrt(-2 * Math.log(1 - next(s))) * Math.cos(6.283185307 * next(s)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function newMarket(seed) {
  const s = { v: 1, t: 0, s: seed >>> 0, p: {}, f: {}, h: {}, H: {}, open: {}, news: [], due: [], wait: 5 };
  for (const a of COMPANIES) { s.f[a.id] = clamp(gauss(s) * a.fv * 12, -0.3, 0.3); s.p[a.id] = s.f[a.id]; s.h[a.id] = []; s.H[a.id] = []; }
  for (let i = 0; i < HIST * LONG; i++) step(s, true);   // 最初からグラフが見えるように、2 時間ぶん動かしておく
  s.t = 0; dawn(s); return s;
}
/** 1 株の値段（円） */
export const priceOf = (s, id) => { const a = companyOf(id); return a ? Math.max(1, Math.round(a.base * Math.exp(s.p[id]))) : 0; };
/** 「今日」の始まりの値段をおぼえる */
export function dawn(s) { for (const a of COMPANIES) s.open[a.id] = priceOf(s, a.id); }
/** 今日、何割動いたか */
export const moveOf = (s, id) => { const o = s.open[id] || priceOf(s, id); return priceOf(s, id) / o - 1; };
/** 1 回（10 秒）進める。戻り値 = 出たニュースか null */
export function step(s, quiet = false) {
  s.t++; for (const d of s.due) if (d.at <= s.t) push(s, d.id, d.j); s.due = s.due.filter((d) => d.at > s.t);
  for (const a of COMPANIES) {
    const id = a.id, goal = a.grow ? Math.log(1 + (a.grow - 1) * (1 - Math.exp(-s.t / GROW_T))) : 0;   // 育つ会社は、長く遊ぶほど もとの値段が上がる
    s.f[id] = clamp(s.f[id] + (goal - s.f[id]) * HOMING + a.fv * gauss(s), LOW, HIGH); s.p[id] = clamp(s.p[id] + (s.f[id] - s.p[id]) * PULL + JITTER * gauss(s), LOW, HIGH);
    const v = priceOf(s, id), h = s.h[id], H = s.H[id]; h.push(v); if (h.length > HIST) h.shift(); if (s.t % LONG === 0) { H.push(v); if (H.length > HIST) H.shift(); }
  }
  if (!quiet && --s.wait <= 0) { s.wait = NEWS_MIN + Math.floor(next(s) * NEWS_VAR); return addNews(s); } return null;
}
/** 本当の値打ちを動かす（j = 割合の対数） */
export function push(s, id, j) { if (id in s.f) s.f[id] = clamp(s.f[id] + j, LOW, HIGH); }
/** ニュースを 1 つ出す。確かな知らせは必ず当たる。うわさは当たれば大きいが、半分は外れて逆へ動く。値段が動き出すのは 30 秒あと */
export function addNews(s, pick = null) {
  const c = pick || COMPANIES[Math.floor(next(s) * COMPANIES.length)], good = next(s) < 0.52, rumor = next(s) < 0.4, k = Math.floor(next(s) * 3), hit = !rumor || next(s) < 0.5, size = rumor ? 0.08 + next(s) * 0.1 : 0.05 + next(s) * 0.08, j = hit ? size : -size * 0.6;
  s.due.push({ id: c.id, at: s.t + DELAY, j: good ? j : -j }); return tell(s, { id: c.id, good, rumor, text: NEWS[c.id][good ? 'g' : 'b'][k] });
}
function tell(s, n) { n.t = s.t; s.news.unshift(n); s.news.length = Math.min(s.news.length, KEEP); return n; }
/** 街の出来事: tag を持つ会社が動く。text があれば、ニュースにもなる */
export function happen(s, tag, j, text = '') { let n = null; for (const c of COMPANIES) if (c.tags.includes(tag)) { push(s, c.id, clamp(j, -0.12, 0.12)); if (text) n = tell(s, { id: c.id, good: j > 0, rumor: false, text }); } return n; }
/** 管理者: 1 社か全部を、急に上げる・下げる */
export function shock(s, j, id = '') { for (const c of COMPANIES) if (!id || c.id === id) { push(s, c.id, j); s.p[c.id] = clamp(s.p[c.id] + j * 0.6, LOW, HIGH); } }

/* 売り買い。b = { own: { id: [株の数, 払ったお金] }, gain これまでのもうけ, div 配当の合計 }。手数料は 1% */
export const freshBook = () => ({ own: {}, gain: 0, div: 0, deals: 0 });
export const costOf = (s, id, n) => Math.ceil(priceOf(s, id) * n * (1 + FEE)), backOf = (s, id, n) => Math.floor(priceOf(s, id) * n * (1 - FEE)), mostOf = (s, id, yen, have = 0) => Math.max(0, Math.min(Math.floor(yen / (priceOf(s, id) * (1 + FEE))), Math.floor(LIMIT / priceOf(s, id)) - have));
/** 買う。戻り値 = 払うお金（買えない時は 0） */
export function buy(s, b, id, n, yen) { n = Math.floor(n); const y = costOf(s, id, n); if (!(n > 0) || !companyOf(id) || !(y <= yen) || n > mostOf(s, id, yen, b.own[id]?.[0] || 0)) return 0; const o = (b.own[id] ||= [0, 0]); o[0] += n; o[1] += y; b.deals++; return y; }
/** 売る。戻り値 = 入るお金 */
export function sell(s, b, id, n) { const o = b.own[id]; n = Math.min(Math.floor(n), o ? o[0] : 0); if (!(n > 0)) return 0; const y = backOf(s, id, n), paid = (o[1] * n) / o[0]; o[0] -= n; o[1] -= paid; b.gain += y - paid; b.deals++; if (o[0] <= 0) delete b.own[id]; return y; }
export const worthOf = (s, b) => Object.entries(b.own).reduce((a, [id, o]) => a + priceOf(s, id) * o[0], 0);
/** 1 日 1 回の配当 */
export function payday(s, b) { let y = 0; for (const [id, o] of Object.entries(b.own)) y += Math.floor(priceOf(s, id) * o[0] * (companyOf(id)?.div || 0)); b.div += y; return y; }

/** 保存から戻す。形がおかしければ null */
export function revive(d) {
  if (!d || d.v !== 1 || !Number.isInteger(d.t) || d.t < 0 || !Number.isInteger(d.s) || !d.p || !d.f) return null; const n = newMarket(d.s), arr = (a) => (Array.isArray(a) ? a.filter((v) => Number.isFinite(v) && v > 0).slice(-HIST) : []), known = (x) => x && !!companyOf(x.id);
  for (const a of COMPANIES) { const p = d.p[a.id], f = d.f[a.id]; if (!Number.isFinite(p) || !Number.isFinite(f)) continue; n.p[a.id] = clamp(p, LOW, HIGH); n.f[a.id] = clamp(f, LOW, HIGH); for (const k of ['h', 'H']) { const L = arr(d[k]?.[a.id]); if (L.length > 1) n[k][a.id] = L; } n.open[a.id] = d.open?.[a.id] > 0 ? d.open[a.id] : priceOf(n, a.id); }
  n.t = d.t; n.s = d.s >>> 0; n.wait = Number.isInteger(d.wait) ? clamp(d.wait, 1, 30) : 6; n.due = (Array.isArray(d.due) ? d.due : []).filter((x) => known(x) && Number.isInteger(x.at) && Number.isFinite(x.j)).map((x) => ({ id: x.id, at: x.at, j: clamp(x.j, -0.2, 0.2) })).slice(0, 20);
  n.news = (Array.isArray(d.news) ? d.news : []).filter((x) => known(x) && Number.isInteger(x.t) && typeof x.text === 'string').map((x) => ({ t: x.t, id: x.id, good: !!x.good, rumor: !!x.rumor, text: x.text.slice(0, 60) })).slice(0, KEEP); return n;
}
/** 持ち株の記録を直す */
export function mend(b) { const o = freshBook(); for (const [id, q] of Object.entries(b?.own || {})) if (companyOf(id) && Array.isArray(q) && Number.isInteger(q[0]) && q[0] > 0 && Number.isFinite(q[1])) o.own[id] = [q[0], Math.max(0, q[1])]; for (const k of ['gain', 'div', 'deals']) if (Number.isFinite(b?.[k])) o[k] = b[k]; return o; }
