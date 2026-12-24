// 天狗峠の道を計算する（1 回だけ使う道具）: 坂がゆるい所をたどって、温泉 → 見はらし台 → ニュータウン。結果を world/jp/pass-line.js に貼る
import { armsAt } from '../src/world/jp/plan.js';
import { typeAt } from '../src/world/jp/wide.js';
import { reliefAt } from '../src/world/relief.js';
const o = [0, 0, 0], M = new Map(), H = (a, b) => { const k = a * 1000 + b; if (!M.has(k)) M.set(k, reliefAt('jp', a * 24, b * 26, o)[2]); return M.get(k); };
const D = [[1, 0, 24], [0, 1, 26], [-1, 0, 24], [0, -1, 26]], used = new Set();
const heap = () => { const h = []; return { n: () => h.length, push(v) { let i = h.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (h[p][0] <= v[0]) break; h[i] = h[p]; i = p; } h[i] = v; }, pop() { const r = h[0], v = h.pop(); if (h.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[c][0] >= v[0]) break; h[i] = h[c]; i = c; } h[i] = v; } return r; } }; };
function path(from, to, lim = 0.11) {
  const best = new Map(), open = heap(); open.push([0, from[0], from[1], -1, null]); let end = null;
  while (open.n()) { const [c, a, b, d, prev, g0 = 0] = open.pop(), k = a + ',' + b + ',' + d; if (best.has(k)) continue; const me = { a, b, d, prev, c: g0 }; void c; best.set(k, me); if (a === to[0] && b === to[1]) { end = me; break; }
    D.forEach(([x, z, l], e) => { if (d >= 0 && e === (d + 2) % 4) return; const p = a + x, q = b + z; if (Math.abs(p) > 200 || q < -222 || q > -108) return; const g = Math.abs(H(a, b) - H(p, q)) / l; if (g > lim) return; const w = l * (1 + (g / 0.06) ** 2) * (used.has(p + ',' + q) && used.has(a + ',' + b) ? 0.6 : 1) + (d >= 0 && d !== e ? 16 : 0), t = me.c + w; if (!best.has(p + ',' + q + ',' + e)) open.push([t + Math.abs(p - to[0]) * 24 + Math.abs(q - to[1]) * 26, p, q, e, me, t]); }); }
  if (!end) return null; const pts = []; for (let n = end; n; n = n.prev) pts.push([n.a, n.b]); return pts.reverse();
}
const road = (a, b, r) => { for (let i = 0; i <= r; i++) for (let x = -i; x <= i; x++) for (let y = -i; y <= i; y++) { const m = armsAt(a + x, b + y); if (m.n || m.s || m.e || m.w) return [a + x, b + y]; } return null; };
const legs = process.argv.slice(2).map((s) => s.split(',').map(Number)), out = []; let climb = 0;
for (let i = 1; i < legs.length; i++) { const p = i === 1 ? road(...legs[0], 14) : legs[i - 1], q = i === legs.length - 1 ? road(...legs[i], 14) : legs[i]; let r = null; for (const lim of [0.1, 0.12, 0.14, 0.16]) { r = path(p, q, lim); if (r) { console.error('区間', p, '→', q, '坂', lim, 'マス', r.length); break; } } if (!r) { console.error('道が無い', p, q); process.exit(1); } r.forEach((v) => used.add(v[0] + ',' + v[1])); out.push(r); }
// てっぺん（2 番目の点）は、一回りして戻れる輪にする
const [ta, tb] = legs[1], ok = (a, b, c, d) => Math.abs(H(a, b) - H(c, d)) / (a === c ? 26 : 24) <= 0.17; let ring = null;
for (const [w, d] of [[4, 3], [4, 2], [3, 3], [3, 2], [2, 2], [2, 1], [1, 1]]) for (const [x, y] of [[0, 0], [-w, 0], [0, -d], [-w, -d]]) { if (ring) continue; const a = ta + x, b = tb + y, c = []; for (let k = 0; k < w; k++) c.push([a + k, b]); for (let k = 0; k < d; k++) c.push([a + w, b + k]); for (let k = w; k > 0; k--) c.push([a + k, b + d]); for (let k = d; k > 0; k--) c.push([a, b + k]); c.push(c[0]); if (c.every((v, i) => !i || ok(...c[i - 1], ...v)) && new Set(out.flat().map(String)).size + c.length - 3 >= new Set([...out.flat(), ...c].map(String)).size) ring = c; }
console.error('輪', ring && ring.length - 1); if (ring) out.push(ring);
const E = new Set(); let turn = 0, n = 0; for (const r of out) for (let i = 1; i < r.length; i++) { const [a, b] = r[i - 1], [c, d] = r[i]; E.add([a === c ? 1 : 0, Math.min(a, c), Math.min(b, d)].join(',')); climb = Math.max(climb, H(c, d)); n++; if (i > 1 && (r[i - 2][0] === a) !== (a === c)) turn++; }
const seg = []; for (const k of [...E].sort((p, q) => { const [a, b, c] = p.split(',').map(Number), [x, y, z] = q.split(',').map(Number); return a - x || (a ? b - y || c - z : c - z || b - y); })) { const [v, a, b] = k.split(',').map(Number), L = seg[seg.length - 1]; if (L && L[0] === v && (v ? L[1] === a && L[2] + L[3] === b : L[2] === b && L[1] + L[3] === a)) L[3]++; else seg.push([v, a, b, 1]); }
console.error('道 km', (E.size * 0.025).toFixed(1), '曲がり', turn, 'いちばん高い所', climb.toFixed(0) + 'm'); console.log(JSON.stringify(seg));
