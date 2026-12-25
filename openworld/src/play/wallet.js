// 暮らしの数字（純ロジック）: 持ち物・おなか・元気・家賃とローン・仲よし度
import { LOAN, daily, homeOf } from './data.js';
import { freshDev } from './devices.js';
import { freshArms } from './fight-rules.js';
import { freshLive } from './stream-rules.js';
import { freshHeist } from './heist-rules.js';
import { freshCook } from './recipes.js';
import { freshCivic } from './civic-rules.js';
import { freshMap } from './guide-rules.js';

export const FULL = { food: 80, mood: 80, fit: 0, bag: {}, skill: { deliver: 0, taxi: 0, race: 0, till: 0, quiz: 0, fish: 0, desk: 0 }, friends: {}, closet: ['manA'], paid: 1, miss: 0, caught: 0, dev: freshDev(), hand: '', bags: [], ticket: 0, sns: {}, heist: freshHeist(), plug: 0, arms: freshArms(), live: freshLive(), pantry: {}, cook: freshCook(), inn: {}, robe: 1, calm: 0, civic: freshCivic(), map: freshMap(), cmd: { fav: [], last: [] }, cash: 0 };
/** 古いセーブや、足りない所をうめる */
export function fill(s) { for (const k in FULL) { const v = s[k], d = FULL[k]; if (v === undefined || v === null || typeof v !== typeof d || Array.isArray(v) !== Array.isArray(d)) s[k] = structuredClone(d); else if (k === 'skill' || k === 'heist' || k === 'arms' || k === 'live' || k === 'cook' || k === 'civic' || k === 'map' || k === 'cmd') s[k] = { ...structuredClone(d), ...v }; } s.cash = Number.isInteger(s.cash) && s.cash >= 0 && s.cash < 6 ? s.cash : 0; for (const k of ['fav', 'last']) s.cmd[k] = Array.isArray(s.cmd[k]) ? s.cmd[k].filter((q) => typeof q === 'string') : []; for (const h of s.homes) if (!homeOf(h.id)) s.homes = s.homes.filter((q) => q !== h); return s; }
export const add = (s, id, n = 1) => { const v = (s.bag[id] || 0) + n; if (v > 0) s.bag[id] = v; else delete s.bag[id]; return s.bag[id] || 0; };
export const count = (s) => Object.values(s.bag).reduce((a, b) => a + b, 0);
/** おなかと元気は、ゆっくり減る。0 になっても倒れない（走ると早く疲れるだけ） */
export function live(s, dt, busy = 1) { s.food = Math.max(0, s.food - (dt / 2400) * 100 * busy); s.mood = Math.max(0, s.mood - (dt / 4200) * 100); return s; }
export const eat = (s, it) => { s.food = Math.min(100, s.food + (it.food || 0)); s.mood = Math.min(100, s.mood + (it.mood || 0)); return s; };
/** 体力の倍率: 走れる長さ */
export const vigor = (s) => (0.55 + 0.45 * Math.min(1, s.food / 30)) * (0.75 + 0.25 * Math.min(1, s.mood / 40)) * (1 + Math.min(20, s.fit) * 0.05);
/** 1 日分の支払い（家賃とローン）。戻り値 { due, paid, lost: 手ばなした家 } */
export function settle(s) {
  let due = 0; for (const h of s.homes) due += dueOf(h); if (!due) { s.miss = 0; return { due: 0, paid: true, lost: [] }; } if (s.yen >= due) { s.yen -= due; s.miss = 0; for (const h of s.homes) if (h.left > 0) h.left = Math.max(0, h.left - 1); return { due, paid: true, lost: [] }; }
  s.miss++; if (s.miss < 4) return { due, paid: false, lost: [] }; const lost = s.homes.filter((h) => dueOf(h) > 0); s.homes = s.homes.filter((h) => !dueOf(h)); s.miss = 0; return { due, paid: false, lost };
}
export const dueOf = (h) => { const o = homeOf(h.id); return !o ? 0 : o.rent ? o.rent : h.left > 0 ? daily(o.yen) : 0; };
/** 家を手に入れる。how = 'rent' | 'cash' | 'loan' */
export function getHome(s, id, how) { const o = homeOf(id); if (!o || s.homes.some((h) => h.id === id)) return false; const now = how === 'rent' ? o.rent * 5 : how === 'cash' ? o.yen : Math.round(o.yen * LOAN.down); if (s.yen < now) return false; s.yen -= now; s.homes.push({ id, left: how === 'loan' ? LOAN.days : 0 }); return true; }
/** 手ばなす。買った家は 9 割で売れる（ローンの残りを引く） */
export function leaveHome(s, id) { const h = s.homes.find((q) => q.id === id), o = homeOf(id); if (!h) return 0; s.homes = s.homes.filter((q) => q !== h); const back = o.rent ? 0 : Math.max(0, Math.round(o.yen * 0.9 - h.left * daily(o.yen))); s.yen += back; return back; }
export const garage = (s) => 1 + s.homes.reduce((a, h) => a + (homeOf(h.id)?.park || 0), 0);
/** 仲よし度を上げる。1 日に上がる分には限りがある */
export function warm(f, n, day) { if (f.day !== day) { f.day = day; f.up = 0; } const k = Math.max(0, Math.min(n, 24 - f.up)); f.up += k; f.v = Math.min(100, f.v + k); return k; }
