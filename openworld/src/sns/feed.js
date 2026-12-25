// SNS の中身（純ロジック）: 流れる投稿・いいね・コメント・フォロー・ストーリー・メッセージ・お知らせ。全部この端末の中だけで動く
import * as JP from './lines-jp.js';
import * as US from './lines-us.js';
import { BRANDS } from '../world/shop/brands.js';
import { STOCK } from '../play/goods.js';
import { castOf, whoIs } from './people.js';
import { dealFor, fansFrom, grown, levelOf, likesFor } from './fame.js';
import { groupOf, isGroup } from './circle.js';
import { HARSH, PARDON, POLLS, SEEN } from './lines-more.js';
import { SCENE } from './lines-scene.js';
import { OK_FANS, adPay, leaving, pardon, trendBoost, trendsOf } from './trend.js';

export const freshSns = () => ({ on: 0, name: '', at: '', fans: 0, follow: [], posts: [], notes: [], dm: {}, deal: null, unread: 0, next: 1, places: [], hot: [], bad: 0, sorry: 0, kept: [], re: [], got: 0, ok: 0, inv: null });
const SHOT = { cafe: 'food', meal: 'food', home: 'food', self: 'self', city: 'city', desert: 'city', car: 'car', train: 'city', run: 'self', item: 'item', talk: 'card', fun: 'card', news: 'card', sky: 'card' }, KEEP = 34;
/** w = { now() ゲームの時間（通算）, land(), hour(), rain(), friends(), day(), burn() 炎上の強さ, rnd } */
export function createFeed(S, w) {
  const rnd = w.rnd || Math.random, pick = (a) => a[Math.floor(rnd() * a.length)], cast = () => castOf(w.land(), w.friends()), known = (id) => { if (isGroup(id)) { const g = groupOf(id); return g && { id, name: g.n, at: g.n, group: 1, fans: 0, topics: [] }; } return whoIs(id, w.friends()); }, burnNow = () => w.burn?.() || 0, trends = () => trendsOf(S, w.land(), w.day?.() ?? 1, w.now()), abouts = new Map(), us = (p) => p.land === 'us' || (!p.land && w.land() === 'us'); let list = [], shorts = [], stories = [], used = [], wait = 0, tell = null, uid = 1; const later = [];
  const now = () => w.now(), slot = () => { const h = w.hour(); return w.rain() > 0.4 && rnd() < 0.55 ? 'r' : h < 5 || h >= 19 ? 'k' : h < 10 ? 'm' : h < 15.5 ? 'n' : 'e'; };
  const note = (k, who, text, post = null) => { S.notes.unshift({ k, who, text, post, t: now() }); S.notes.length = Math.min(S.notes.length, 40); S.unread++; tell?.(k, who, text); };
  /** 1 人の、新しい投稿を作る */
  function make(p, t = now()) {
    if (p.brand) { const n = Math.floor(rnd() * 2); return { id: 'n' + uid++, who: p.id, t, text: JP.BRAND[p.brand][n], shot: { k: 'poster', n: p.art }, likes: Math.round(p.fans * (0.01 + rnd() * 0.02)), cm: [], topic: 'item' }; }
    const D = us(p) ? US : JP, topic = pick(p.topics), G = D.POSTS[topic] || D.POSTS.city, s = slot(), pool = [...(G[s] || []), ...(G[s] || []), ...G.a], fit = pool.filter((l) => !used.includes(l[0])), l = pick(fit.length ? fit : pool); used.push(l[0]); if (used.length > 40) used.shift();
    const en = us(p), what = en ? l[2] : l[1], k = SHOT[topic] || 'city', V = k === 'card' && topic !== 'news' && topic !== 'sky' && rnd() < 0.3 ? pick(POLLS[en ? 'us' : 'jp']) : null, tag = k !== 'card' && rnd() < 0.3 ? trends().find((q) => q.topic === topic && !q.mine)?.tag : ''; if (V) return { id: 'n' + uid++, who: p.id, t, text: V[0], ja: V[3] || null, shot: { k, text: V[0], who: p.id, seed: rnd() }, poll: { o: [V[1], V[2]], lean: 0.2 + rnd() * 0.6, mine: -1 }, likes: Math.round(p.fans * (0.02 + rnd() * 0.05) + rnd() * 9), cm: [], topic }; return { id: 'n' + uid++, who: p.id, t, text: l[0] + (tag ? ' ' + tag : ''), ja: en ? l[1] : null, shot: { k, what, text: k === 'card' ? l[0] : '', who: p.id, seed: rnd() }, likes: Math.round(p.fans * (0.02 + rnd() * 0.07) + rnd() * 9), cm: talk(p, k, Math.min(4, Math.floor(rnd() * 5))), topic };
  }
  function talk(p, k, n) { const D = us(p) ? US : JP, R = [...(D.REPLY[k] || D.REPLY.any), ...D.REPLY.any], C = cast().filter((q) => q.id !== p.id && q.kind && us(q) === us(p)), out = []; for (let i = 0; i < n && C.length; i++) { const q = pick(C), l = pick(R), text = Array.isArray(l) ? l[0] : l; if (!out.some((o) => o.text === text || o.who === q.id)) out.push({ who: q.id, text, ja: Array.isArray(l) ? l[1] : null }); } return out; }
  /** 自分の投稿へのコメント: 写った時のようす（q.sc = 場面）に合う文を、半分より多く */
  function voiceOf(q) { const en = w.land() === 'us', c = talk({ id: 'me', land: w.land() }, q.kind, 1)[0], K = (q.sc || []).filter((k) => SCENE[en ? 'us' : 'jp'][k]); if (!c || !K.length || rnd() > 0.68) return c; const l = pick(SCENE[en ? 'us' : 'jp'][pick(K)]), t = (en ? l[0] : l).replace('{p}', q.place || 'ここ'); return q.cm.some((o) => o.text === t) ? c : { who: c.who, text: t, ja: en ? l[1] : null }; }
  /** 近ごろ見ていない人から選ぶ。フォローしている人は、出やすい */
  function next(t) { const C = cast(), recent = list.slice(0, 6).map((q) => q.who), pool = C.filter((p) => !recent.includes(p.id)); const L = pool.flatMap((p) => (S.follow.includes(p.id) || p.friend ? [p, p, p, p] : p.brand && rnd() < 0.55 ? [] : [p])); return make(pick(L.length ? L : C), t); }
  const add = (q) => { list.unshift(q); if (list.length > KEEP) list.length = KEEP; return q; }, clip = () => { const C = cast().filter((p) => p.kind && !p.topics.every((t) => t === 'talk' || t === 'fun' || t === 'home')), p = pick(C); let q = make(p); for (let i = 0; i < 8 && q.shot.k === 'card'; i++) q = make(p); q.shot = { k: 'clip', what: q.shot.k === 'self' ? 'dance' : q.shot.k === 'car' ? 'pass' : q.shot.k === 'food' ? 'turn' : pick(['walk', 'pass']), dish: q.shot.what, who: p.id, seed: rnd() }; return q; };
  /** きびしいコメント・あやまった時の返事（子どもは書かない） */
  const voice = (T) => { const en = w.land() === 'us', l = pick(T[en ? 'us' : 'jp']), c = pick(cast().filter((p) => p.kind && !p.kind.startsWith('kid') && !p.friend)); return { who: c.id, text: Array.isArray(l) ? l[0] : l, ja: Array.isArray(l) ? l[1] : null }; };
  const copy = (q) => ({ id: 'k' + S.next++, from: q.id, who: q.who, t: q.t, text: q.text, ja: q.ja || null, shot: { ...q.shot }, likes: q.likes, cm: q.cm.slice(0, 3), topic: q.topic, ...(q.poll ? { poll: q.poll } : 0) }), put = (key, max) => (q, on) => { const L = (S[key] ||= []), i = L.findIndex((o) => o.from === q.id || o.id === q.id); if (on && i < 0) { L.unshift(copy(q)); L.length = Math.min(L.length, max); } else if (!on && i >= 0) L.splice(i, 1); }, has = (key) => (q) => !!S[key]?.some((o) => o.from === q.id || o.id === q.id);
  const F = {
    trends, keep: put('kept', 30), kept: has('kept'), again: put('re', 24), shared: has('re'),
    /** その話題の投稿 8 つ（自分の投稿は、別に足す） */
    about(t) { let L = abouts.get(t.tag); if (L) return L; const en = w.land() === 'us', E = t.k ? [...((en ? US : JP).EVENT[t.k] || []).map((l) => (en ? [l[0], l[1]] : [l[0], null])), ...SEEN[en ? 'us' : 'jp'].map((l) => (en ? l : [l, null]))] : null, C = cast().filter((p) => p.kind && !p.brand && (E ? !p.kind.startsWith('kid') : p.topics.includes(t.topic))), P = C.length ? C : cast().filter((p) => !p.brand); L = []; for (let i = 0; i < 8; i++) { const p = P[i % P.length], q = make({ ...p, topics: [t.topic], brand: null }, now() - 0.2 - i * 0.7); if (E) { const l = E[i % E.length]; q.text = l[0]; q.ja = l[1]; q.poll = undefined; q.shot = { k: 'card', text: l[0], who: p.id, seed: rnd() }; } if (!q.text.includes(t.tag)) q.text += ' ' + t.tag; L.push(q); } abouts.set(t.tag, L); if (abouts.size > 14) abouts.delete(abouts.keys().next().value); return L; },
    S, get list() { return list; }, get shorts() { return shorts; }, get stories() { return stories; }, set onTell(f) { tell = f; }, known, cast, level: () => levelOf(S.fans),
    /** 街に着いた時: 前の数時間分の投稿・ストーリー・ショートを用意する */
    fill() { list = []; const t = now(); for (let i = 11; i >= 0; i--) add(next(t - 0.25 - i * (0.3 + rnd() * 0.5))); stories = cast().filter((p) => p.kind || p.brand).sort((a, b) => (S.follow.includes(b.id) || b.friend ? 1 : 0) - (S.follow.includes(a.id) || a.friend ? 1 : 0) || rnd() - 0.5).slice(0, 9).map((p) => ({ who: p.id, seen: 0, parts: [make(p, t - rnd() * 9), ...(rnd() < 0.4 ? [make(p, t - rnd() * 3)] : [])] })); shorts = [clip(), clip(), clip(), clip()]; },
    moreShorts() { shorts.push(clip(), clip()); }, more() { const t = (list[list.length - 1]?.t ?? now()) - 0.5; for (let i = 0; i < 4 && list.length < KEEP; i++) list.push(next(t - i * 0.6)); },
    /** その人の投稿を 6 つ見せる */
    wall(id) { const p = known(id); if (!p) return []; const have = list.filter((q) => q.who === id); if (!p.wall) while (have.length < 6) have.push(make(p, now() - 4 - have.length * 9 - rnd() * 5)); return have; },
    join(name, at) { S.on = 1; S.name = name; S.at = at; for (const p of cast()) if (p.friend) F.follow(p.id, true); if (!S.fans) S.fans = Object.keys(w.friends()).length; for (const id of w.land() === 'us' ? ['emily', 'slnews'] : ['hinata', 'news']) F.follow(id, true); note('hi', w.land() === 'us' ? 'slnews' : 'news', 'hitokoma へようこそ！ 最初の 1 枚を投稿してみましょう。'); },
    follow(id, quiet = false) { const i = S.follow.indexOf(id); if (i >= 0) { S.follow.splice(i, 1); return false; } S.follow.push(id); const p = known(id); if (!quiet && p && (p.friend || rnd() < Math.max(0.1, 0.6 - p.fans / 30000))) later.push({ t: now() + 0.05 + rnd() * 0.4, f: () => { S.fans++; note('fan', id, 'さんが、あなたをフォローしました。'); } }); return true; },
    like(q, on = !q.mine) { if (!!q.mine === on) return; q.mine = on; q.likes += on ? 1 : -1; },
    comment(q, text) { text = text.trim().slice(0, 120); if (!text) return false; q.cm.push({ who: 'me', text }); const p = known(q.who); if (p && !p.brand && rnd() < (p.friend ? 0.95 : p.fans > 100000 ? 0.12 : 0.6)) later.push({ t: now() + 0.02 + rnd() * 0.1, f: () => { const l = pick(us(p) ? US.BACK : JP.BACK); q.cm.push({ who: p.id, text: Array.isArray(l) ? l[0] : l, ja: Array.isArray(l) ? l[1] : null }); note('back', p.id, `さんが返信しました:「${Array.isArray(l) ? l[0] : l}」`); } }); return true; },
    /** 自分の投稿。o = { img 絵の番号, text, place, kind, score, brand 店の近く, story } */
    post(o) {
      const t = now(), q = { id: S.next++, t, img: o.img, ...(o.clip ? { clip: 1 } : 0), text: (o.text || '').trim().slice(0, 200), place: o.place || '', kind: o.kind || 'city', ...(o.sc?.length ? { sc: o.sc.slice(0, 6) } : 0), score: o.score, likes: 0, got: 0, goal: Math.round(likesFor(S.fans, o.score, w.hour(), Object.keys(w.friends()).length, rnd()) * trendBoost(o.text || '', trends())), ...(o.card ? { shot: { k: 'card', seed: rnd() }, topic: 'talk' } : 0), ...(o.poll ? { poll: { o: o.poll, lean: 0.25 + rnd() * 0.5, mine: -1 } } : 0), ...(o.sorry ? { sorry: 1 } : 0), cm: [], say: Math.min(9, 1 + Math.floor(o.score / 22 + Math.log10(S.fans + 1))) }; if (burnNow() > 35) q.say += 4; q.plan = q.say; S.posts.unshift(q); const gone = S.posts.splice(24); if (q.place && !S.places.includes(q.place)) S.places = [q.place, ...S.places].slice(0, 30);
      let paid = 0; if (S.deal?.ok && o.brand === S.deal.brand) { paid = S.deal.pay; (S.dm['b:' + o.brand] ||= []).push({ me: 0, text: `すてきな投稿を、ありがとうございました。お約束の報酬をお送りしました。`, t }); note('pay', 'b:' + o.brand, 'から、報酬がとどきました。'); S.deal = null; } return { q, paid, gone: gone.map((g) => g.img).filter(Boolean) };
    },
    /** 自分のストーリー（24 時間で消える） */
    story(img, text = '') { let s = stories.find((q) => q.who === 'me'); if (!s) stories.unshift((s = { who: 'me', seen: 1, parts: [] })); s.parts.push({ id: 's' + uid++, t: now(), text, img }); },
    /** あやまる投稿（1 日 1 回）→ 効き目 0〜1 */
    sorry(day, text) { const k = pardon(S, day); if (k) F.post({ img: null, card: 1, text, score: 40, kind: 'talk', sorry: 1 }); return k; },
    erase(id) { const i = S.posts.findIndex((q) => q.id === id); return i < 0 ? null : S.posts.splice(i, 1)[0].img; },
    /** メッセージを送る */
    send(id, text) {
      text = text.trim().slice(0, 120); if (!text) return; const L = (S.dm[id] ||= []), p = known(id); L.push({ me: 1, text, t: now() }); if (L.length > 30) L.splice(0, L.length - 30); if (!p || p.brand) return; const D = JP.DM;
      if (p.friend || S.fans > p.fans || rnd() < 0.5) later.push({ t: now() + 0.02 + rnd() * 0.06, f: () => { const a = p.friend ? pick(D.ans[text] || D.any) : pick(D.fan); L.push({ me: 0, text: a, t: now() }); note('dm', id, `「${a}」`); } });
    },
    /** お店の依頼に返事をする */
    deal(ok) { const d = S.deal; if (!d) return; const L = (S.dm['b:' + d.brand] ||= []); L.push({ me: 1, text: ok ? 'ぜひ、お受けします。' : '今回は、見送らせてください。', t: now() }); if (ok) { d.ok = 1; d.t = now(); L.push({ me: 0, text: `ありがとうございます。2 日以内に、${BRANDS[d.brand].name}の店の中か、店の前で撮った写真を投稿してください。`, t: now() }); } else S.deal = null; },
    /** 街で起きたこと: 近くの人が投稿する。say(q) で、広がった投稿を知らせる */
    event(k) { const C = cast(), L = (w.land() === 'us' ? US : JP).EVENT[k]; if (!L || !S.on) return; const l = pick(L), en = w.land() === 'us', topic = l[en ? 2 : 1], P = C.filter((p) => p.topics.includes(topic) && !p.brand); if (!P.length) return; const p = pick(P); later.push({ t: now() + 0.08 + rnd() * 0.3, f: () => { const kk = SHOT[topic]; add({ id: 'n' + uid++, who: p.id, t: now(), text: l[0], ja: en ? l[1] : null, shot: { k: kk, text: l[0], who: p.id, seed: rnd() }, likes: Math.round(p.fans * (0.03 + rnd() * 0.08)), cm: talk(p, kk, 3), topic, hot: 1 }); } }); },
    /** dh = たったゲームの時間、open = アプリを見ている */
    step(dh, open) {
      if (!S.on) return; const t = now(); for (let i = later.length - 1; i >= 0; i--) if (later[i].t <= t) later.splice(i, 1)[0].f(); wait -= dh; if (wait <= 0) { wait = open ? 0.14 + rnd() * 0.2 : 0.7 + rnd(); if (list.length) add(next(t)); for (const q of list) if (t - q.t < 6) q.likes += Math.round((known(q.who)?.fans || 50) * 0.002 * rnd()); }
      const burn = burnNow(); S.lose = (S.lose || 0) + leaving(S.fans, burn) * dh; if (S.lose >= 1) { const k = Math.floor(S.lose); S.lose -= k; S.fans = Math.max(0, S.fans - k); } if (!S.ok && S.fans >= OK_FANS) { S.ok = 1; note('ok', w.land() === 'us' ? 'slnews' : 'news', '公式マークがつきました！ 明日から、広告のお金が入ります。'); }
      for (const q of S.posts) { const age = t - q.t; if (age > 30 || q.likes >= q.goal) continue; const n = Math.min(q.goal, Math.round(q.goal * grown(age))); if (n > q.likes) { S.got = (S.got || 0) + n - q.likes; const g = fansFrom(n, q.score), add0 = Math.floor(g) - q.got; q.likes = n; if (add0 > 0) { q.got += add0; S.fans += add0; } } if (!q.told && q.likes >= 10) { q.told = 1; const p = pick(cast().filter((c) => c.kind)); note('like', p.id, `さん、ほか ${q.likes - 1} 人が「いいね」しました。`, q.id); } while (q.say > 0 && q.likes >= (q.goal * (q.plan - q.say + 0.4)) / (q.plan + 0.6)) { q.say--; if (q.shut) continue; const bad = !q.sorry && rnd() < (burn - 18) / 70, c = q.sorry ? voice(PARDON) : bad ? voice(HARSH) : voiceOf(q); if (bad && !q.burn) { q.burn = 1; note('burn', c.who, 'さんほか、きびしいコメントが付いています。プロフィールから、あやまれます。', q.id); } if (c && !q.cm.some((o) => o.who === c.who)) { q.cm.push(c); if (q.say % 2 === 0) note('talk', c.who, `さんがコメントしました:「${c.text}」`, q.id); } } }
      if (S.deal?.ok && t - S.deal.t > 48) { note('late', 'b:' + S.deal.brand, 'の依頼は、期限が過ぎました。'); S.deal = null; } stories = stories.filter((s) => (s.parts = s.parts.filter((q) => t - q.t < 24)).length);
    },
    /** お店からの依頼がとどく */
    offer(d) { if (!d) return; S.deal = { ...d, ok: 0 }; (S.dm['b:' + d.brand] ||= []).push({ me: 0, text: `はじめまして、${BRANDS[d.brand].name}です。いつも投稿を拝見しています。当店の写真を、1 枚投稿していただけませんか？`, t: now(), deal: d.pay }); note('dm', 'b:' + d.brand, 'から、お仕事の相談がとどきました。'); },
    /** 自分の投稿に、コメントを n 件まで付ける。harsh = きびしい → 付いた数 */
    cheer(q, harsh, n) { let k = 0; for (let i = 0; i < n * 6 && k < n; i++) { const c = harsh ? voice(HARSH) : voiceOf(q); if (!c || q.cm.some((o) => o.who === c.who || o.text === c.text)) continue; q.cm.push(c); if (!k) note('talk', c.who, `さんがコメントしました:「${c.text}」`, q.id); k++; } return k; },
    /** 1 日に 1 回: お店からの依頼や、友だちのひとこと → 広告の収入 */
    day() { if (!S.on) return 0; const pay = S.ok ? adPay(S.fans, S.got || 0) : 0; S.got = 0; if (!S.deal && rnd() < 0.7) F.offer(dealFor(S.fans, rnd)); const f = cast().filter((p) => p.friend); if (f.length && rnd() < 0.6) { const p = pick(f), L = (S.dm[p.id] ||= []), last = L[L.length - 1], a = pick(JP.DM.hi.filter((t) => !L.slice(-4).some((m) => m.text === t))); if (a && (!last || last.me || now() - last.t > 60)) { L.push({ me: 0, text: a, t: now() }); note('dm', p.id, `「${a}」`); } } return pay; },
    voiceOf, read() { S.unread = 0; }, quick: () => JP.DM.pick, priceOf: (k) => STOCK[k]?.yen || 0,
  }; return F;
}
