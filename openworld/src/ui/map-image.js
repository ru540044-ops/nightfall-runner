// 地図の絵を、街の道から自動で描く。道の曲がりも、見えるとおりに描く
import { BEND } from '../world/bend.js';

const MAX = 3072, FINE = 0.5;   // 1 辺の点の数の上限（iPhone は大きすぎる絵を描けない）、1 m あたりの点の数
export function drawLand(land) {
  if (land.real) { const { pic, info } = land.pic, b = land.bounds, PX = info.map.k; return { canvas: pic, PX, X: (x) => (x - b.x0) * PX, Z: (z) => (z - b.z0) * PX, back: (px, py) => [px / PX + b.x0, py / PX + b.z0] }; }   // 本物の街は、できている絵を使う
  BEND.use(land.id); const { x0, x1, z0, z1 } = land.bounds, W = {}, at = (x, z) => BEND.to(x, 0, z, W), box = [1e9, -1e9, 1e9, -1e9];
  for (let k = 0; k <= 40; k++) for (const [x, z] of [[x0 + ((x1 - x0) * k) / 40, z0], [x0 + ((x1 - x0) * k) / 40, z1], [x0, z0 + ((z1 - z0) * k) / 40], [x1, z0 + ((z1 - z0) * k) / 40]]) { at(x, z); box[0] = Math.min(box[0], W.x); box[1] = Math.max(box[1], W.x); box[2] = Math.min(box[2], W.z); box[3] = Math.max(box[3], W.z); }
  const w = box[1] - box[0], h = box[3] - box[2], PX = Math.min(FINE, MAX / Math.max(w, h)), c = document.createElement('canvas'), g = c.getContext('2d'), R = land.roads; c.width = Math.ceil(w * PX); c.height = Math.ceil(h * PX); const X = (x) => (x - box[0]) * PX, Z = (z) => (z - box[2]) * PX, go = (x, z, first) => { at(x, z); if (first) g.moveTo(X(W.x), Z(W.z)); else g.lineTo(X(W.x), Z(W.z)); };
  g.lineJoin = g.lineCap = 'round'; g.fillStyle = land.colors.sea; g.fillRect(0, 0, c.width, c.height);
  /** 四角い範囲を、曲がりに合わせてぬる */
  const patch = (a0, a1, b0, b1) => { const n = Math.max(1, Math.ceil((a1 - a0) / 60)), m = Math.max(1, Math.ceil((b1 - b0) / 60)); g.beginPath(); for (let i = 0; i <= n; i++) go(a0 + ((a1 - a0) * i) / n, b0, !i); for (let i = 1; i <= m; i++) go(a1, b0 + ((b1 - b0) * i) / m); for (let i = 1; i <= n; i++) go(a1 - ((a1 - a0) * i) / n, b1); for (let i = 1; i <= m; i++) go(a0, b1 - ((b1 - b0) * i) / m); g.closePath(); g.fill(); };
  g.fillStyle = land.colors.ground; patch(x0, x1, z0, z1); for (const q of land.areas) { g.fillStyle = q.color; patch(q.x0, q.x1, q.z0, q.z1); } const K = PX / FINE;
  const a0 = Math.floor(x0 / R.CX), a1 = Math.ceil(x1 / R.CX), b0 = Math.floor(z0 / R.CZ), b1 = Math.ceil(z1 / R.CZ); const E = [[], [], [], []]; for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const m = R.arms(a, b); if (m.e) E[m.e].push(a, b, 0); if (m.s) E[m.s].push(a, b, 1); } for (const s of [1, 2, 3]) { g.strokeStyle = land.colors.road[s]; g.lineWidth = Math.max(0.8, [0, 1.6, 3, 6][s] * K); g.beginPath(); const L = E[s]; for (let i = 0; i < L.length; i += 3) { const x = L[i] * R.CX, z = L[i + 1] * R.CZ; go(x, z, true); if (L[i + 2]) go(x, z + R.CZ); else go(x + R.CX, z); } g.stroke(); }
  const line = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => { if (!i) return go(x, z, true); const [u, v] = pts[i - 1], n = Math.max(1, Math.ceil(Math.hypot(x - u, z - v) / 50)); for (let k = 1; k <= n; k++) go(u + ((x - u) * k) / n, v + ((z - v) * k) / n); }); g.stroke(); };
  for (const q of land.ways || []) { g.strokeStyle = q.color; g.lineWidth = q.w * K; line(q.pts); }
  for (const [L, color] of land.tracks || []) { g.strokeStyle = color; g.lineWidth = Math.max(1.4, 2.6 * K); const P = [0, 0, 0, 0], pts = []; for (let s = 0; s <= L.len; s += 12) { L.pose(s, P); pts.push([P[0], P[1]]); } pts.push(pts[0]); line(pts); }
  return { canvas: c, PX, /** 見える座標 → 絵の点 */ X, Z, /** 絵の点 → 見える座標 */ back: (px, py) => [px / PX + box[0], py / PX + box[2]] };
}
