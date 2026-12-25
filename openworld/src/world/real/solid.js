// 本物の街の当たり判定（純ロジック）: 多角形の柱（建物）・ななめの板（高架）・箱（木や街灯）。使い方は world/solids.js と同じ
// 建物と高架の高さは「見える座標」で覚え、使う時に、その場所の地面の高さ high(x, z) を引く
import { inside, nearest } from './poly.js';

const G = 12, key = (i, j) => i * 73856 + j, Q = [0, 0, 0];
/** 物 1 つ = { x0, x1, z0, z1, rings（無ければ箱）, y0, y1, abs 見える座標か, sx, sz 上の面の傾き, ox, oz, thick } */
export function createRealSolids(floor, high) {
  const cells = new Map(), owners = new Map(); let mark = 0;
  const each = (x0, x1, z0, z1, f) => { mark++; for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) { const c = cells.get(key(i, j)); if (c) for (const b of c) if (b.m !== mark) { b.m = mark; if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1 && f(b) === false) return; } } };
  const put = (b, id, used) => { b.id = id; b.m = 0; for (let a = Math.floor(b.x0 / G); a <= Math.floor(b.x1 / G); a++) for (let c = Math.floor(b.z0 / G); c <= Math.floor(b.z1 / G); c++) { const k = key(a, c); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); used.add(k); } };
  const top = (b, x, z) => (b.abs ? b.y1 + b.sx * (x - b.ox) + b.sz * (z - b.oz) - high(x, z) : b.y1), low = (b, x, z) => (b.thick ? top(b, x, z) - b.thick : b.abs ? b.y0 - high(x, z) : b.y0), over = (b, x, z, r) => (b.rings ? inside(b.rings, x, z) || (r > 0 && nearest(b.rings, x, z, Q)[2] < r) : true);
  return {
    each,
    /** arr = 箱 [x, y, z, 幅, 高さ, 奥行き]…、forms = 形 [{ rings, y0, y1, sx, sz, ox, oz, thick }] */
    add(id, arr, forms = []) { const used = new Set(); for (let i = 0; i < arr.length; i += 6) { const w = arr[i + 3] / 2, h = arr[i + 4] / 2, d = arr[i + 5] / 2; put({ x0: arr[i] - w, x1: arr[i] + w, y0: arr[i + 1] - h, y1: arr[i + 1] + h, z0: arr[i + 2] - d, z1: arr[i + 2] + d }, id, used); } for (const f of forms) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const r = f.rings[0]; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); } put({ sx: 0, sz: 0, ox: 0, oz: 0, thick: 0, abs: true, ...f, x0, x1, z0, z1 }, id, used); } owners.set(id, used); },
    remove(id) { const u = owners.get(id); if (!u) return; for (const k of u) { const q = cells.get(k); if (!q) continue; const c = q.filter((b) => b.id !== id); if (c.length) cells.set(k, c); else cells.delete(k); } owners.delete(id); },
    drop(x, z, r = 0.6) { for (const [k, c] of cells) { const n = c.filter((b) => b.rings || !(Math.abs((b.x0 + b.x1) / 2 - x) < r && Math.abs((b.z0 + b.z1) / 2 - z) < r && b.y1 > 1.2 && b.y1 < 2.2)); if (n.length !== c.length) { if (n.length) cells.set(k, n); else cells.delete(k); } } },
    clear() { cells.clear(); owners.clear(); }, get size() { return cells.size; },
    ground(x, z, y, r = 0.2) { let g = floor(x, z); each(x - r, x + r, z - r, z + r, (b) => { const t = top(b, x, z); if (t <= y && t > g && over(b, x, z, b.thick ? 0 : r)) g = t; }); return g; },
    ceiling(x, z, y, r = 0.2) { let c = 1e9; each(x - r, x + r, z - r, z + r, (b) => { const t = low(b, x, z); if (t >= y && t < c && over(b, x, z, 0)) c = t; }); return c; },
    push(p, r, y0, y1, out = null) {
      let hit = false; for (let k = 0; k < 4; k++) { let more = false; each(p.x - r, p.x + r, p.z - r, p.z + r, (b) => {
        if (top(b, p.x, p.z) <= y0 || low(b, p.x, p.z) >= y1) return; let dx, dz, o; if (!b.rings) { const qx = Math.max(b.x0, Math.min(b.x1, p.x)), qz = Math.max(b.z0, Math.min(b.z1, p.z)); dx = p.x - qx; dz = p.z - qz; const d = Math.hypot(dx, dz); if (d >= r) return; o = r - d; if (d < 1e-5) { const l = p.x - b.x0, R = b.x1 - p.x, N = p.z - b.z0, S = b.z1 - p.z, m = Math.min(l, R, N, S); dx = m === l ? -1 : m === R ? 1 : 0; dz = dx ? 0 : m === N ? -1 : 1; o = m + r; } else { dx /= d; dz /= d; } }
        else { nearest(b.rings, p.x, p.z, Q); const d = Q[2], in_ = inside(b.rings, p.x, p.z); if (!in_ && d >= r) return; const s = in_ ? -1 : 1; if (d < 1e-5) return; dx = ((p.x - Q[0]) / d) * s; dz = ((p.z - Q[1]) / d) * s; o = in_ ? d + r : r - d; if (o > 9) return; }
        o += 1e-4; p.x += dx * o; p.z += dz * o; if (out) { out[0] = dx; out[1] = dz; out[2] = Math.max(out[2] || 0, o); } hit = more = true; }); if (!more) break; } return hit;
    },
    ray(ax, ay, az, bx, by, bz, pad = 0) {
      let best = 1; const dx = bx - ax, dy = by - ay, dz = bz - az; each(Math.min(ax, bx) - pad, Math.max(ax, bx) + pad, Math.min(az, bz) - pad, Math.max(az, bz) + pad, (b) => {
        if (!b.rings) { let t0 = 0, t1 = best; for (const [o, d, lo, hi] of [[ax, dx, b.x0 - pad, b.x1 + pad], [ay, dy, b.y0 - pad, b.y1 + pad], [az, dz, b.z0 - pad, b.z1 + pad]]) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return; continue; } let p = (lo - o) / d, q = (hi - o) / d; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) return; } if (t0 > 0 && t0 < best) best = t0; return; }
        const len = Math.hypot(dx, dz) || 1, back = pad / len; for (const r of b.rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const ex = r[i] - r[j], ez = r[i + 1] - r[j + 1], q = dx * ez - dz * ex; if (Math.abs(q) < 1e-9) continue; const t = ((r[j] - ax) * ez - (r[j + 1] - az) * ex) / q, s = ((r[j] - ax) * dz - (r[j + 1] - az) * dx) / q; if (s < -0.001 || s > 1.001 || t < 0 || t - back >= best) continue; const x = ax + dx * t, z = az + dz * t, y = ay + dy * t; if (y > top(b, x, z) + pad || y < low(b, x, z) - pad) continue; best = Math.max(0, t - back); }
        if (Math.abs(dy) > 0.01) { const mx = (ax + bx) / 2, mz = (az + bz) / 2, h = dy < 0 ? top(b, mx, mz) + pad : low(b, mx, mz) - pad, t = (h - ay) / dy; if (t > 0 && t < best && inside(b.rings, ax + dx * t, az + dz * t)) best = t; } }); return best;
    },
  };
}
