// 配信のコメントを選ぶ（純ロジック）: 起きた事・今の場面・常連さんの性格・コメントどうしの返事・思い出話。同じ文は、しばらく出さない
import { NAMES, nameOf } from './live-asks.js';
import { TALK } from './live-lines.js';
import { SCENE } from './live-lines-scene.js';
import { EN, EN_KILL } from './live-lines-us.js';
import { BACK, CAT, LATER, PAST, SAY, VOICE } from './live-voice.js';

const PLACE = [[/空港/, 'airport'], [/工業|工場|コンテナ/, 'factory'], [/アクア/, 'aqua'], [/遊園地|ルナ・パーク/, 'park'], [/電波塔/, 'tower'], [/フリーウェイ/, 'highway'], [/湯けむり/, 'onsen'], [/高校/, 'school'], [/フィールド/, 'field'], [/ゴルフ/, 'golf'], [/神社|寺|五重塔/, 'shrine'], [/城/, 'castle'], [/ネオン/, 'neon'], [/砂漠|キャニオン|ドライ・|赤い谷/, 'desert'], [/豪邸|ヒルズ|山手/, 'rich'], [/峠|丘|ヴァレー/, 'pass'], [/浜|ビーチ|太平洋|ベイ|オーシャン|港|ハーバー|朝市/, 'sea'], [/ニュータウン|団地|メイプル/, 'homes'], [/里|農場|平野/, 'rice'], [/森/, 'forest'], [/川|湖/, 'river'], [/駅/, 'station'], [/新都心|ダウンタウン|イースト|サンセット|旧市街/, 'center']];
/** 場所の名前 → 場面 */
export const placeKey = (name) => PLACE.find(([r]) => r.test(name || ''))?.[1] || '';
const CAR = { super: 'super', sports: 'super', muscle: 'super', royal: 'super', drift: 'drift', kei: 'kei', keitruck: 'keitruck', bike: 'bike', scooter: 'bike', chopper: 'bike', ev: 'ev', coco: 'ev', mare: 'ev', block: 'ev', police: 'cops', cruiser: 'cops', ambulance: 'rescue', fire: 'rescue', camper: 'camper', limo: 'limo', grand: 'limo', retro: 'retro', truck: 'big', bus: 'big', school: 'big', usbus: 'big', armor: 'big', pickup: 'big' };
export const carKey = (kind) => CAR[kind] || 'sedan';
export const hourKey = (h) => (h < 4 || h >= 23 ? 'late' : h < 6 ? 'dawn' : h < 10 ? 'morning' : h >= 11 && h < 13.6 ? 'noon' : h >= 16.4 && h < 18.8 ? 'evening' : h >= 18.8 ? 'night' : '');
/** 今のようす c → 合う場面 [種類, 出やすさ]。めずらしい事ほど、出やすい */
export function scenesOf(c) {
  const L = [], add = (on, k, w = 1) => { if (on && k) L.push([k, w]); }, out = !c.room, walk = c.mode === 'walk', car = c.mode === 'car';
  add(out || c.room === 'home', hourKey(c.hour), 1); add(out, c.sky === 'sunny' && (c.hour < 6 || c.hour >= 17.5) ? (c.hour >= 18.5 || c.hour < 4.5 ? 'starry' : '') : c.sky, c.sky === 'snow' ? 3 : c.sky === 'rain' || c.sky === 'mist' ? 2 : 0.7); add(out && !c.fly, placeKey(c.place), 2.6); add(!out, c.room, 4);
  if (car) { add(true, carKey(c.car), 2.6); add(c.auto, 'auto', 4); add(c.kmh > 170, 'vfast', 6); add(c.kmh > 110 && c.kmh <= 170, 'fast', 5); add(c.jam > 5, 'jam', 3); add(c.wreck, 'wreck', 3); add(c.high, 'highway', 2.6); } add(c.mode === 'train', 'train', 4); add(c.mode === 'bus', 'bus', 4);
  if (walk) { add(c.still > 22 && !c.seat && !c.fish, 'still', 3.4); add(c.run > 5, 'run', 2.6); add(c.hops > 3, 'hop', 3); add(out && c.crowd >= 12, 'crowd', 1.6); add(out && c.crowd === 0 && !c.fly, 'alone', 1.6); add(c.seat && out, 'sit', 2); add(c.basket, 'basket', 5); add(c.fish, 'fish', 5); add(c.self, 'self', 3); add(c.first && !c.self, 'first', 0.4); }
  add(c.batt < 15, 'low', 4); add(c.food < 20, 'hungry', 2.4); add(c.mood < 18, 'tired', 2.4); add(c.lv > 0 && c.lv < 3, 'wanted', 6); add(c.lv >= 3, 'wanted3', 7); add(c.heist, 'heist', 8); add(c.arm === 'gun', 'gun', 4.5); add(c.arm === 'club', 'club', 3); add(c.cash, 'cash', 4); add(c.mask, 'mask', 4); add(c.robe && !car, 'robe', 1.8); add(c.yukata, 'yukata', 3); add(!c.robe && !c.yukata && c.chic >= 45 && !car, 'chic', 1.2); add(c.bags && walk, 'bags', 2); add(c.pal, 'pal', 1.4);
  add(c.fly, 'fly', 7); add(c.size > 1.4, 'giant', 6); add(c.size < 0.7, 'tiny', 6); for (const k of ['ufo', 'festival', 'parade', 'fire']) add(c[k], k, k === 'ufo' ? 9 : 5); add(c.job, 'job', 1.6); add(c.yen >= 3e8, 'rich1', 0.5); add(c.yen < 800, 'poor', 1.4); add(c.v < 12 && c.t > 25, 'few', 1); add(c.v >= 900, 'many', 1.4); add(c.t > 420, 'long', 0.8);
  return L;
}
const HOLE = /\{(\w)\}/g;
/** 穴うめ。値が無い時は null（その文は使わない） */
export function fillLine(t, d) { let ok = true; const s = t.replace(/\{p\} (?=[ぁ-んァ-ヶ一-龠])/g, '{p}').replace(HOLE, (_, k) => { const v = d[k]; if (v === undefined || v === null || v === '') { ok = false; return ''; } return v; }); return ok ? s : null; }
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)], WHO = [...new Set([...NAMES, ...Object.values(VOICE).slice(0, 6).flat()])], VOICES = Object.keys(SAY), KEEP = 60;
export const catOf = (k) => Object.keys(CAT).find((c) => CAT[c].includes(k)) || '';
/** しばらく出していない文を選ぶ。L = 文、または [英語, 訳]。戻り値 { text, ja, raw } */
export function fresh(L, d, said, rnd) { if (!L?.length) return null; let old = null; for (let i = 0; i < 9; i++) { const q = pick(L, rnd), en = Array.isArray(q), raw = en ? q[0] : q, t = fillLine(raw, d); if (!t) continue; const o = { text: t, ja: en ? fillLine(q[1], d) : null, raw }; if (!said.includes(raw)) return o; old = o; } return old; }
/** 出来事 1 つに合うコメント（ようすを見ない、いちばん簡単な選び方） */
export function commentOf(k, rnd = Math.random, d = {}) { const o = fresh(TALK[k] || TALK.up, d, [], rnd) || { text: TALK.up[0] }; return { who: pick(NAMES, rnd), text: o.text }; }
/** R = 今の配信、k = 出来事か空気（'calm'・'up' など）、c = ようす（live-sense.js）。戻り値 { who, text, ja } */
export function chatOf(R, k, c, rnd = Math.random) {
  const said = (R.said ||= []), use = (R.used ||= {}), d = { ...c.d, ...R.info }, done = (who, o) => { said.push(o.raw); if (said.length > KEEP) said.shift(); R.who = who; R.kind = k; return { who, text: o.text, ja: o.ja }; }, say = (L, who) => { const o = fresh(L, d, said, rnd); return o && !said.includes(o.raw) ? done(who, o) : null; }, us = () => pick(VOICE.us, rnd), any = () => (R.dear ? nameOf(R, rnd) : 0) && rnd() < 0.3 ? nameOf(R, rnd) : pick(WHO, rnd);
  if (k === 'kill') return (c.us && rnd() < 0.35 && say(EN_KILL, us())) || done(any(), fresh(TALK.kill, d, said.slice(-14), rnd));   // ふざけた文・思い出話は出さない
  const quiet = k === 'calm' || k === 'up', scene = () => { const S = scenesOf(c).map(([q, w]) => [q, w * 0.72 ** (use[q] || 0)]); let n = rnd() * S.reduce((a, q) => a + q[1], 0); for (const [q, w] of S) if ((n -= w) <= 0) return q; return ''; }, q = quiet && rnd() < (k === 'calm' ? 0.86 : 0.55) ? scene() || k : k; if (SCENE[q]) use[q] = (use[q] || 0) + 1;
  if (c.us && rnd() < 0.38) { const o = say(rnd() < 0.8 ? EN[q] : EN.any, us()) || (rnd() < 0.3 && say(EN.any, us())); if (o) return o; }
  const r = rnd(); if (R.who && r < 0.1 && !said.at(-1)?.startsWith('@')) { const B = VOICE.new1.includes(R.who) ? BACK.new1 : R.kind === 'hot' || R.kind === 'late' ? BACK.bad : /[？?]$/.test(R.last || '') ? BACK.q : BACK.any, w = any(); if (w !== R.who) { d.w = R.who; const o = say(B, w); if (o) { said[said.length - 1] = '@' + o.text; return o; } } }
  if (quiet && r < 0.17) { const L = (R.past || []).filter((p) => R.t - p.t > 35 && R.t - p.t < 400 && !p.n); if (L.length) { const p = pick(L, rnd); p.n = 1; d.e = PAST[p.k]; const o = say(LATER, any()); if (o) return o; } }
  const cat = catOf(q); if (cat && r > 0.74) { const v = pick(VOICES, rnd), o = say(SAY[v][cat], pick(VOICE[v], rnd)); if (o) return o; }
  const o = say(SCENE[q] || TALK[q], any()) || say(TALK[k], any()); if (o) return o; if (quiet) { const v = pick(VOICES, rnd), z = say(SCENE[scene()], any()) || say(SAY[v][rnd() < 0.8 ? 'calm' : 'happy'], pick(VOICE[v], rnd)) || say(TALK.up, any()) || say(TALK.calm, any()); if (z) return z; }
  const L = (TALK[k] || TALK.up).map((t) => [t, fillLine(t, d), said.lastIndexOf(t)]).filter((e) => e[1]).sort((x, y) => x[2] - y[2]), e = L[Math.floor(rnd() * Math.min(3, L.length))] || [TALK.up[0], TALK.up[0]]; return done(any(), { text: e[1], raw: e[0] });   // 全部言った後は、いちばん前に言った文
}
/** 起きた事を覚えておく（あとで話に出る） */
export function recall(R, k) { if (!PAST[k]) return; const L = (R.past ||= []); L.push({ k, t: R.t }); if (L.length > 8) L.shift(); }
/** 場面のあきは、少しずつもどる */
export function coolScenes(R, dt) { for (const k in R.used) if ((R.used[k] -= dt / 45) <= 0) delete R.used[k]; }
