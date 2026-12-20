// 部屋の効果の規則（純ロジック）。どの部屋にいるか・回復の速さ・寝てよいか。DOM・ゲームに触らない。
// ゲームの 1 日は 380 秒（0〜150 昼 / 150〜190 夕方 / 190〜340 夜 / 340〜380 夜明け）。
import { roomsOf } from './lux-layout.js';
import { tierOf } from './home-tiers.js';

export const KIND_NAME = { bedroom: 'ベッドルーム', sauna: 'サウナ', bath: '大浴場', changing: '更衣室', power: '発電所', food: '食料庫', hall: '玄関ホール', lounge: 'リビング' };
// 毎秒の回復（hp = 点、en = スタミナの割合）。家の中の基本（home-main）と同じ値が BASE
export const BASE_RATE = { hp: 2, en: 0.25 };
export const ROOM_RATE = { bedroom: { hp: 3, en: 0.35 }, sauna: { hp: 7, en: 0.6, power: true }, bath: { hp: 6, en: 0.55, power: true } };   // power = 電気が要る
export const CYCLE = 380, SLEEP_FROM = 150, WAKE_AT = 360;   // 夕方から寝られる。起きるのは夜明け（明るくなり始め）

// 階（0 始まり）。h = 家の床からの高さ。エレベーターと同じ丸め方
export const roomFloor = (id, h) => { const t = tierOf(id), fh = t.fh || 4; return Math.min((t.floors || 1) - 1, Math.max(0, Math.round((h - 0.1) / fh))); };
// 家の中心から (dx, dz)・床から h の位置にある部屋。豪華な家以外・部屋の外は null
export function roomAt(id, dx, dz, h) {
  if (!tierOf(id).lux) return null; const f = roomFloor(id, h);
  return roomsOf(id).find((r) => r.floor === f && dx >= r.x0 && dx <= r.x1 && dz >= r.z0 && dz <= r.z1) || null;
}
// いまの部屋で、基本より余計に回復する分（毎秒）。電気が要る部屋は、電気が切れていれば 0
export function bonusRate(room, powerOn) {
  const r = room && ROOM_RATE[room.kind]; if (!r || (r.power && !powerOn)) return { hp: 0, en: 0 };
  return { hp: Math.max(0, r.hp - BASE_RATE.hp), en: Math.max(0, r.en - BASE_RATE.en) };
}
// 寝る。時計（秒）が夕方〜夜なら、夜明けまで進める。昼は寝られない
export function sleepClock(t) {
  const n = ((t % CYCLE) + CYCLE) % CYCLE;
  if (n < SLEEP_FROM) return { ok: false, msg: 'まだ眠くありません（夕方から寝られます）' };
  if (n >= WAKE_AT) return { ok: false, msg: 'もうすぐ朝です' };
  return { ok: true, to: t - n + WAKE_AT };
}
