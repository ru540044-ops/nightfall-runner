// ほかの配信者の配信（純ロジック）: 時間割・見ている人の数・配信の流れ・コメントへの返事・投げ銭・なじみ度
import { RIVALS } from './live-grow.js';
import { AGAIN, ANSWER, BYE, CAST, QUIET } from './watch-cast.js';

const mix = (a, b) => { let h = (Math.imul(a + 137, 0x9e3779b1) ^ Math.imul(b + 29, 0x85ebca6b)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const pick = (a, r) => a[Math.floor(r() * a.length)], say = (t, w) => t.replace(/\{w\}/g, w);
/** 今、配信しているか。10 日に 1 日くらいは休む。夜中をまたぐ配信は、始めた日で数える */
export function onAir(i, day, hour) { const [a, b] = CAST[i].on, late = hour + 24 < b, h = late ? hour + 24 : hour, d = late ? day - 1 : day; return h >= a && h < b && mix(i, d) > 0.1; }
/** 配信中の人（見ている人が多い順）。だれもいない時は、いちばん近い時間の人が「早めに」始めている */
export function airing(day, hour) { const L = CAST.map((_, i) => i).filter((i) => onAir(i, day, hour)); if (L.length < 3) { const gap = (i) => { const a = CAST[i].on[0] % 24; return Math.min((a - hour + 24) % 24, (hour - (CAST[i].on[1] % 24) + 24) % 24); }; for (const i of CAST.map((_, i) => i).filter((i) => !L.includes(i)).sort((x, y) => gap(x) - gap(y)).slice(0, 3 - L.length)) L.push(i); } return L.sort((x, y) => viewersOf(y, day, hour) - viewersOf(x, day, hour)); }
/** 見ている人の数 */
export function viewersOf(i, day, hour) { const base = RIVALS[i][2] ** 0.74, h = Math.floor(hour * 4); return Math.max(4, Math.round(base * (0.72 + mix(i * 97 + day, h) * 0.5) * (hour >= 19 && hour < 24 ? 1.35 : hour < 6 ? 0.8 : 1))); }
export const titleOf = (i) => CAST[i].t, nextIn = (list, i) => list[(list.indexOf(i) + 1) % list.length];
/** なじみ度 { n 見た回数, y 投げ銭の合計, on フォロー } */
export const bondOf = (L, i) => ((L.fav ||= {})[i] ||= { n: 0, y: 0, on: 0 });
export const heartOf = (b) => Math.min(5, Math.floor(Math.sqrt(b.n * 0.8 + b.y / 2500 + (b.on ? 1 : 0))));
/** 配信の流れ。me = 自分の名前。step(dt) は起きた事の並び [{ say, clip, sec, chat: [種類], fan: [文], up }] を返す */
export function createShow(i, me, bond, rnd = Math.random) {
  const C = CAST[i], used = []; let wait = 0.6, stage = 'hi', acts = 0, calls = [], told = false; const fresh = (L) => { const F = L.filter((t) => !used.includes(t)), t = pick(F.length ? F : L, rnd); used.push(t); if (used.length > 9) used.shift(); return t; };
  const beat = (o) => { wait = (o.sec || 3) + 0.8 + rnd() * 1.6; if (o.up) S.hype = Math.min(1.4, S.hype + o.up); return o; };
  const S = {
    hype: 0.3, t: 0, get busy() { return calls.length; },
    /** 自分のコメント → 少し後に、読んでもらえる事がある */
    hear(text) { const q = QUIET[i], [re, L, clip] = ANSWER.find(([r]) => r.test(text)); void re; const ok = rnd() < 0.55 + heartOf(bond) * 0.09; if (ok && calls.length < 2) calls.push({ in: 1.2 + rnd() * 1.6, say: say(q ? pick(q, rnd) : pick(L, rnd), me), clip: clip === 'cheer' ? 'cheer' : clip, sec: clip === 'dance' ? 7 : clip === 'sing' ? 5 : 2.6, chat: [clip === 'dance' ? 'dance' : clip === 'sing' ? 'sing' : 'nice'], up: 0.1 }); return ok; },
    /** 投げ銭 → かならずお礼を言われる */
    tip(yen) { bond.y += yen; calls.unshift({ in: 0.7, say: say(C.thx, me), clip: yen >= 5000 ? 'cheer' : 'wave', sec: yen >= 5000 ? 3 : 2.4, chat: ['gift', 'tip'], up: Math.min(0.6, 0.1 + yen / 40_000) }); calls.length = Math.min(3, calls.length); return heartOf(bond); },
    end() { return { say: pick(BYE, rnd), clip: 'wave', sec: 3, chat: ['bye'], end: 1 }; },
    step(dt) {
      S.t += dt; S.hype = Math.max(0.12, S.hype - dt * 0.012); for (const c of calls) c.in -= dt; const c = calls.find((q) => q.in <= 0); if (c && wait < 6) { calls = calls.filter((q) => q !== c); return beat(c); } if ((wait -= dt) > 0) return null;
      if (stage === 'hi') { stage = 'on'; return beat({ say: pick(C.hi, rnd), clip: 'wave', sec: 2.6, chat: ['start'] }); } if (!told && bond.n > 1 && S.t > 7) { told = true; return beat({ say: say(i in QUIET ? pick(QUIET[i], rnd) : pick(AGAIN, rnd), me), clip: 'wave', sec: 2.4, chat: ['nice'] }); }
      const r = rnd(); if (acts >= 2 && r < 0.3) { acts = 0; const e = pick(C.ev, rnd); return beat({ say: e[0], clip: e[1], sec: e[2] + 1, chat: [e[3], e[3], e[3]], up: e[4], ev: 1 }); } if (r < 0.62) { acts++; return beat({ say: fresh(C.say), clip: 'talk', sec: 3.6, chat: rnd() < 0.3 ? ['nice'] : [], fan: rnd() < 0.5 }); }
      acts++; const a = pick(C.act, rnd); return beat({ say: a[2], clip: a[0], sec: a[1], chat: [a[3], a[3]], up: 0.12, song: a[0] === 'play' || a[0] === 'sing' });
    },
  }; return S;
}
/** フォローしている人が、配信を始めたか。told = 知らせた日 */
export function startedNow(L, day, hour) { for (const k in L.fav || {}) { const b = L.fav[k], i = +k; if (b.on && b.told !== day && onAir(i, day, hour) && Math.abs(((hour - (CAST[i].on[0] % 24) + 36) % 24) - 12) < 0.5) { b.told = day; return i; } } return -1; }
