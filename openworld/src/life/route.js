// 道案内（純ロジック）: 道路の地図で、いちばん早い道すじを探す。広い道ほど早い。パトカーと、地図の案内線が使う
const COST = [0, 1.7, 1.15, 0.8];
/** (x0, z0) → (x1, z1) の交差点の並び。見つからなければ、いちばん近くまで */
export function findRoute(roads, x0, z0, x1, z1, max = 1600) {
  const { DX, DZ } = roads.dirs, near = (x, z) => { const n = roads.nearest(x, z); if (n.arm.some(Boolean)) return n; let b = null, m = 1e9; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const q = roads.node(n.a + i, n.b + j); if (!q.arm.some(Boolean)) continue; const d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; b = q; } } return b; }, A = near(x0, z0), B = near(x1, z1); if (!A || !B) return [];
  const H = (n) => (Math.abs(n.x - B.x) + Math.abs(n.z - B.z)) * 0.8, open = [[H(A), A.k]], info = new Map([[A.k, { n: A, g: 0, p: null, d: -1 }]]), done = new Set(); let best = A.k, bh = H(A), steps = 0;
  const push = (f, k) => { let i = open.length; open.push([f, k]); while (i) { const q = (i - 1) >> 1; if (open[q][0] <= open[i][0]) break; [open[q], open[i]] = [open[i], open[q]]; i = q; } }, pop = () => { const r = open[0], l = open.pop(); if (open.length) { open[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++; if (open[i][0] <= open[c][0]) break; [open[i], open[c]] = [open[c], open[i]]; i = c; } } return r; };
  while (open.length && steps++ < max) { const [, k] = pop(); if (done.has(k)) continue; done.add(k); const c = info.get(k); if (k === B.k) { best = k; break; } const h = H(c.n); if (h < bh) { bh = h; best = k; } for (let d = 0; d < 4; d++) { const w = c.n.arm[d]; if (!w) continue; const m = roads.to(c.n, d), g = c.g + (d % 2 ? roads.CZ : roads.CX) * COST[w] + (c.d >= 0 && c.d !== d ? 9 : 0), o = info.get(m.k); if (!o || g < o.g) { info.set(m.k, { n: m, g, p: k, d }); push(g + H(m), m.k); } } }
  const out = []; for (let k = best; k; k = info.get(k).p) out.push(info.get(k).n); return out.reverse(); void DX; void DZ;
}
/** まっすぐの途中の点を省いた、曲がり角だけの線 */
export function simplify(nodes) { return nodes.filter((n, i) => { const a = nodes[i - 1], b = nodes[i + 1]; return !a || !b || (a.x - n.x) * (b.z - n.z) !== (a.z - n.z) * (b.x - n.x); }); }
