// 道からの駅の入口（純ロジック）: 小さな建物。場所は gate-list.js の GATES。日本 = ガラスの駅口、アメリカ = 高架へ上がる鉄の階段口
import { layerOf } from '../jp/layers.js';
import { GATES } from './gate-list.js';

const L = Object.fromEntries(['concrete', 'metal', 'gloss', 'flat', 'lamp', 'granite', 'tile', 'window', 'siding'].map((k) => [k, layerOf(k)])), LONG = 5.2, WIDE = 3.6;
/** 街 id の入口 [{ i, name, x, z, yaw, on つながるホームの番号, front 入口の前の点 }] */
export const gatesOf = (id) => (GATES[id] || []).map(([name, x, z, yaw, ...on], i) => ({ i, name, x, z, yaw, on, front: [x + Math.sin(yaw) * 3.5, z + Math.cos(yaw) * 3.5] }));
/** 入口の大きな看板 */
export const gateBoard = (g, us) => { const o = us ? 2.64 : 2.8; return { t: 'gate', x: g.x + Math.sin(g.yaw) * o, z: g.z + Math.cos(g.yaw) * o, up: us ? 2.88 : 3.24, yaw: g.yaw, w: 3.3, h: 0.46 }; };
/** S = 書きためる入れ物、color = 路線の色 */
export function buildGate(S, g, us, high, light, color = 0x7fb93a) {
  const C = Math.cos(g.yaw), N = Math.sin(g.yaw), y = high(g.x, g.z) + 0.14, B = (a, h, b, w, t, d, c, l, k = 1) => S.box(g.x + C * a + N * b, y + h, g.z - N * a + C * b, w, t, d, g.yaw, c, l, k), H = LONG / 2, V = WIDE / 2;
  B(0, -0.3, 0, WIDE, 0.32, LONG, us ? 0x8a877e : 0xc4bfb2, us ? L.concrete : L.granite); for (let i = 0; i < 12; i++) B(0, 0.02, 0.9 - i * 0.28, WIDE - 0.5, 0.17 * (i + 1), 0.28, us ? 0x7a7f78 : 0xb8b6ae, L.concrete, 1 - i * 0.05); B(0, 0.02, -H + 0.12, WIDE - 0.3, us ? 2.7 : 2.9, 0.1, 0x101214, L.flat);
  if (us) { const G = 0x35523f; for (const s of [-1, 1]) { B(s * (V - 0.06), 0, 0, 0.1, 1.15, LONG, G, L.siding); B(s * (V - 0.06), 1.15, 0, 0.14, 0.08, LONG, G, L.gloss); for (const b of [-H + 0.1, 0, H - 0.1]) B(s * (V - 0.08), 0, b, 0.16, 2.6, 0.16, G, L.metal); B(s * (V - 0.08), 2.6, H - 0.1, 0.34, 0.34, 0.34, 0x5fd08a, L.lamp); } B(0, 2.6, -0.1, WIDE + 0.3, 0.14, LONG + 0.1, 0x59665c, L.metal); B(0, 2.6, H - 0.04, WIDE, 0.56, 0.12, 0x15181a, L.gloss); }
  else { for (const s of [-1, 1]) { B(s * (V - 0.05), 0, 0, 0.08, 2.75, LONG, 0x9ec2cc, L.window); for (const b of [-H + 0.08, -0.9, 0.9, H - 0.08]) B(s * (V - 0.04), 0, b, 0.14, 2.75, 0.12, 0xd3d7d6, L.gloss); } B(0, 2.72, 0, WIDE + 0.5, 0.16, LONG + 0.7, 0xe2e4e1, L.gloss); B(0, 2.88, 0, WIDE + 0.3, 0.6, LONG + 0.3, 0xf0f1ee, L.gloss); B(0, 2.88, 0, WIDE + 0.34, 0.12, LONG + 0.34, color, L.gloss); B(0, 2.6, 1, 2.4, 0.06, 0.24, 0xf4f8ff, L.lamp); }
  light(g.x + N * 1.6, g.z + C * 1.6, us ? [1, 0.84, 0.6] : [0.94, 0.97, 1], 1, 9);
}
/** 当たり判定（回った長方形） */
export function gateForm(g, high) { const C = Math.cos(g.yaw), N = Math.sin(g.yaw), P = (a, b) => [g.x + C * a + N * b, g.z - N * a + C * b], v = WIDE / 2, h = LONG / 2, y = high(g.x, g.z); return { rings: [[...P(-v, -h), ...P(-v, h - 0.7), ...P(v, h - 0.7), ...P(v, -h)]], y0: y - 1, y1: y + 3.5 }; }
