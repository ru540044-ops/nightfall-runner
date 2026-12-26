// 地面の高さ。遊びの計算は平らなマス目のまま、見た目だけに使う（DOM・three に依存しない）
import { SIZE, CENTER, RIVER, ROCK } from './map.js';
const hash = (x, z) => { const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); };
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** なめらかな乱れ（0〜1） */
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
/** 川のまん中（地図の外へも続く） */
export const riverX = (z) => 5 + Math.sin(z / 5) * 2;
const clampTile = (v) => Math.min(SIZE - 1, Math.max(0, v));
/** マスの種類が、その場所をどれだけおおうか（0〜1、となりとなめらかに混ぜる） */
export function cover(test, x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j;
  const at = (a, b) => (test(clampTile(a), clampTile(b)) ? 1 : 0);
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
}
let moats = { s: null, version: -1, set: new Set() };
/** 堀のマスの集まり */
export function moatSet(s) {
  if (moats.s !== s || moats.version !== s.version) moats = { s, version: s.version, set: new Set(s.buildings.filter((b) => b.type === 'moat').map((b) => b.z * SIZE + b.x)) };
  return moats.set;
}
export const outside = (x, z) => Math.hypot(Math.max(0, -x, x - SIZE + 1), Math.max(0, -z, z - SIZE + 1));
/** 川の幅（0 = 岸、1 = まん中） */
export function riverAt(s, x, z) {
  if (outside(x, z) > 0.5) return 1 - smooth(0.35, 1.3, Math.abs(x - riverX(z)));
  return cover((a, b) => s.map.tiles[b * SIZE + a] === RIVER, x, z);
}
export function moatAt(s, x, z) {
  const set = moatSet(s);
  return set.size && outside(x, z) === 0 ? cover((a, b) => set.has(b * SIZE + a), x, z) : 0;
}
export const WATER = -0.17;
export function heightAt(s, x, z) {
  const out = outside(x, z), far = Math.hypot(x - CENTER, z - CENTER);
  let h = (noise(x * 0.35, z * 0.35) - 0.45) * 0.35 * smooth(7, 14, far);
  if (out > 0) {
    const valley = smooth(1.5, 16, Math.abs(x - riverX(z)));
    const ridge = noise(x * 0.045 + 9, z * 0.045) * 0.65 + noise(x * 0.11, z * 0.11 + 5) * 0.28 + noise(x * 0.3, z * 0.3) * 0.07;
    h += smooth(0, 46, out) * (6 + ridge * 26) * (0.12 + valley * 0.88);
  } else {
    const rock = cover((a, b) => s.map.tiles[b * SIZE + a] === ROCK, x, z);
    h += rock * (0.18 + noise(x * 1.7, z * 1.7) * 0.42);
    h -= smooth(0.3, 0.62, moatAt(s, x, z)) * 0.62;
  }
  return h - smooth(0.12, 0.8, riverAt(s, x, z)) * 0.52;
}
