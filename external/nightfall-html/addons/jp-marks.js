// 日本の目印をまとめて置く（配置だけ。純ロジック）。1 か所 = 1 つの関数
import { jpAirport, jpStation, jpTower } from './jp-station.js';
import { jpCastle } from './jp-castle.js';
import { jpBamboo, jpShrine, jpTemple, jpVillage } from './jp-old.js';
import { jpDanchi, jpPort } from './jp-port.js';

const MAX = 48;   // 1 枚の長さの上限（m）。区画は近くの分だけ描くので、大きい物は切り分ける
/** 大きい箱と当たり判定を、小さく切り分ける。傾いている物は、傾いていない向きだけ切る */
export function splitBig(list) {
  const out = []; for (const p of list) {
    if ((p.t !== 'box' && p.t !== 'solid') || Math.max(p.w, p.d) <= MAX) { out.push(p); continue; } const [rx, ry, rz] = p.r || [0, 0, 0], n = ry || rz ? 1 : Math.ceil(p.w / MAX), m = ry || rx ? 1 : Math.ceil(p.d / MAX), w = p.w / n, d = p.d / m;
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) out.push({ ...p, x: p.x - p.w / 2 + w * (i + 0.5), z: p.z - p.d / 2 + d * (k + 0.5), w, d });
  }
  return out;
}
export function jpLandmarks(P) {
  for (const f of [jpAirport, jpStation, jpTower, jpCastle, jpShrine, jpTemple, jpBamboo, jpDanchi, jpVillage, jpPort]) f(P);
  const l = P.out.list, s = splitBig(l); l.length = 0; for (const p of s) l.push(p); return P;
}
