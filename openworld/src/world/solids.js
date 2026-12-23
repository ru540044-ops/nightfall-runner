// 当たり判定（純ロジック）: 近くの区画の「固い箱」を升目に分けて、床の高さ・壁の押し返し・見通しを調べる
const G = 8, key = (i, j) => i * 73856 + j;
export function createSolids(floor = () => 0) {
  const cells = new Map(), owners = new Map(); let mark = 0;
  const each = (x0, x1, z0, z1, f) => { mark++; for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) { const c = cells.get(key(i, j)); if (c) for (const b of c) if (b.m !== mark) { b.m = mark; if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1 && f(b) === false) return; } } };
  return {
    /** 区画の箱 [x, y, z, 幅, 高さ, 奥行き]… を足す */
    add(id, arr) {
      const used = new Set(); for (let i = 0; i < arr.length; i += 6) { const w = arr[i + 3] / 2, h = arr[i + 4] / 2, d = arr[i + 5] / 2, b = { x0: arr[i] - w, x1: arr[i] + w, y0: arr[i + 1] - h, y1: arr[i + 1] + h, z0: arr[i + 2] - d, z1: arr[i + 2] + d, id, m: 0 }; for (let a = Math.floor(b.x0 / G); a <= Math.floor(b.x1 / G); a++) for (let c = Math.floor(b.z0 / G); c <= Math.floor(b.z1 / G); c++) { const k = key(a, c); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); used.add(k); } } owners.set(id, used);
    },
    remove(id) { const u = owners.get(id); if (!u) return; for (const k of u) { const q = cells.get(k); if (!q) continue; const c = q.filter((b) => b.id !== id); if (c.length) cells.set(k, c); else cells.delete(k); } owners.delete(id); },
    /** (x, z) のまわりの、車くらいの大きさの箱を消す（止まっている車に乗った時） */
    drop(x, z, r = 0.6) { for (const [k, c] of cells) { const n = c.filter((b) => !(Math.abs((b.x0 + b.x1) / 2 - x) < r && Math.abs((b.z0 + b.z1) / 2 - z) < r && b.y1 > 1.2 && b.y1 < 2.2)); if (n.length !== c.length) { if (n.length) cells.set(k, n); else cells.delete(k); } } },
    clear() { cells.clear(); owners.clear(); }, get size() { return cells.size; },
    /** (x, z) の、高さ y までで いちばん高い床 */
    ground(x, z, y, r = 0.2) { let g = floor(x, z); each(x - r, x + r, z - r, z + r, (b) => { if (b.y1 <= y && b.y1 > g) g = b.y1; }); return g; },
    /** 頭の上の天井（無ければ 1e9） */
    ceiling(x, z, y, r = 0.2) { let c = 1e9; each(x - r, x + r, z - r, z + r, (b) => { if (b.y0 >= y && b.y0 < c) c = b.y0; }); return c; },
    /** 半径 r の円（高さ y0..y1）を壁の外へ出す。p = { x, z }。当たった向きを out に入れて、当たったら true */
    push(p, r, y0, y1, out = null) {
      let hit = false; for (let k = 0; k < 3; k++) { let more = false; each(p.x - r, p.x + r, p.z - r, p.z + r, (b) => { if (b.y1 <= y0 || b.y0 >= y1) return; const qx = Math.max(b.x0, Math.min(b.x1, p.x)), qz = Math.max(b.z0, Math.min(b.z1, p.z)); let dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz); if (d >= r) return; let o = r - d; if (d < 1e-5) { const L = p.x - b.x0, R = b.x1 - p.x, N = p.z - b.z0, S = b.z1 - p.z, m = Math.min(L, R, N, S); dx = m === L ? -1 : m === R ? 1 : 0; dz = dx ? 0 : m === N ? -1 : 1; o = m + r; } else { dx /= d; dz /= d; } p.x += dx * o; p.z += dz * o; if (out) { out[0] = dx; out[1] = dz; out[2] = Math.max(out[2] || 0, o); } hit = more = true; }); if (!more) break; } return hit;
    },
    /** 点 a → b の線が箱に当たるまでの割合 0..1（当たらなければ 1） */
    ray(ax, ay, az, bx, by, bz, pad = 0) {
      let best = 1; const dx = bx - ax, dy = by - ay, dz = bz - az; each(Math.min(ax, bx) - pad, Math.max(ax, bx) + pad, Math.min(az, bz) - pad, Math.max(az, bz) + pad, (b) => { let t0 = 0, t1 = best; for (const [o, d, lo, hi] of [[ax, dx, b.x0 - pad, b.x1 + pad], [ay, dy, b.y0 - pad, b.y1 + pad], [az, dz, b.z0 - pad, b.z1 + pad]]) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return; continue; } let p = (lo - o) / d, q = (hi - o) / d; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) return; } if (t0 > 0 && t0 < best) best = t0; }); return best;
    },
    each,
  };
}
