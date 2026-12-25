// 本物の街の、車と人の道のつながり（純ロジック）。詰める方は tools/city/net.py（並びを変える時は両方直す）
// 道 e は 1 本の線。進む向きを入れた番号 h = e × 2 + 向き（0 = 線の向き、1 = 逆）で呼ぶ。左がわを + とする
const CELL = 96, rot = (v) => v - Math.round(v / 6.283185) * 6.283185, utf = new TextDecoder();
/** 道の格: 0 歩く人だけの道 … 2 住宅の道・3 ふつう・4〜6 大通り・7 高速 */
export const WALK_ONLY = 0, FAST = 7;

/** bytes（伸ばした後）→ つながりの表 */
export function readNet(b) {
  let i = 0; const u = () => { let v = 0, s = 1, c; do { c = b[i++]; v += (c & 127) * s; s *= 128; } while (c > 127); return v; }, sg = () => { const v = u(); return v & 1 ? -(v + 1) / 2 : v / 2; };
  if (u() !== 2) throw new Error('道のデータの形がちがいます'); const joints = u(), all = new Set(Array.from({ length: u() }, u)), names = Array.from({ length: u() }, () => { const n = u(); i += n; return utf.decode(b.subarray(i - n, i)); });
  const n = u(), X = new Float32Array(n), Z = new Float32Array(n), J = new Int32Array(n); let x = 0, z = 0; for (let k = 0; k < n; k++) { X[k] = (x += sg()) / 4; Z[k] = (z += sg()) / 4; J[k] = u() - 1; }
  const m = u(), A = new Int32Array(m), B = new Int32Array(m), rank = new Uint8Array(m), way = new Uint8Array(m), link = new Uint8Array(m), up = new Uint8Array(m), inner = new Uint8Array(m), W = new Float32Array(m), mid = new Float32Array(m), name = new Uint16Array(m), P0 = new Int32Array(m + 1), len = new Float32Array(m), cut = new Float32Array(m * 2), zebra = new Float32Array(m * 2), stop = new Uint8Array(m * 2), axis = new Uint8Array(m * 2), side = new Float32Array(m * 2), pts = [], high = new Map(); let last = 0;
  for (let e = 0; e < m; e++) {
    A[e] = last += sg(); B[e] = A[e] + sg(); const f = u(); rank[e] = f & 7; way[e] = (f >> 3) & 3; link[e] = (f >> 5) & 1; up[e] = (f >> 6) & 1; inner[e] = (f >> 7) & 1; W[e] = u() / 10; mid[e] = sg() / 10; name[e] = u(); const q = u(); let a = Math.round(X[A[e]] * 4), c = Math.round(Z[A[e]] * 4); P0[e] = pts.length / 2; pts.push(a / 4, c / 4); for (let k = 0; k < q; k++) pts.push((a += sg()) / 4, (c += sg()) / 4); pts.push(X[B[e]], Z[B[e]]);
    let L = 0; for (let k = P0[e] * 2 + 2; k < pts.length; k += 2) L += Math.hypot(pts[k] - pts[k - 2], pts[k + 1] - pts[k - 1]); len[e] = Math.max(0.1, L); if (up[e]) { let v = 0; high.set(e, Float32Array.from({ length: q + 2 }, () => (v += sg()) / 10)); }
    for (const k of [0, 1]) { const v = u(); cut[e * 2 + k] = (v >> 2) / 4; stop[e * 2 + k] = (v >> 1) & 1; axis[e * 2 + k] = v & 1; const g = u(); zebra[e * 2 + k] = g ? (g - 1) / 4 + 0.01 : 0; } side[e * 2] = u() / 10; side[e * 2 + 1] = u() / 10;
    const s = cut[e * 2] + cut[e * 2 + 1], room = L * 0.86; if (s > room) { cut[e * 2] *= room / s; cut[e * 2 + 1] *= room / s; }
  }
  P0[m] = pts.length / 2; const N = { end: i, n, m, joints, all, names, X, Z, J, A, B, rank, way, link, up, inner, W, mid, name, P0, pts: Float32Array.from(pts), len, cut, zebra, stop, axis, side, high }; Object.assign(N, tools(N)); return Object.assign(N, index(N));
}
/** 点の並びの上を測る道具 */
function tools(N) {
  const { A, B, P0, pts, len, way, rank, high } = N, from = (h) => (h & 1 ? B[h >> 1] : A[h >> 1]), to = (h) => (h & 1 ? A[h >> 1] : B[h >> 1]);
  /** 道 h の始まりから s m の所 → out = [x, z, 向き x, 向き z, 海からの高さ（地面の道は NaN）]。off = 左へずらす幅 */
  function at(h, s, off, out) {
    const e = h >> 1, back = h & 1, a = P0[e] * 2, b = (P0[e + 1] - 1) * 2; let t = Math.max(0, Math.min(len[e], back ? len[e] - s : s)), i = a; for (; i < b - 2; i += 2) { const l = Math.hypot(pts[i + 2] - pts[i], pts[i + 3] - pts[i + 1]); if (t <= l) break; t -= l; }
    const dx = pts[i + 2] - pts[i], dz = pts[i + 3] - pts[i + 1], l = Math.hypot(dx, dz) || 1, g = back ? -1 : 1, hx = (dx / l) * g, hz = (dz / l) * g, k = Math.min(1, t / l), H = high.get(e), j = (i - a) / 2; out[0] = pts[i] + dx * k + hz * off; out[1] = pts[i + 1] + dz * k - hx * off; out[2] = hx; out[3] = hz; out[4] = H ? H[j] + (H[j + 1] - H[j]) * k : NaN; return out;
  }
  /** 車がその向きに走れるか */
  const drive = (h) => rank[h >> 1] > WALK_ONLY && (way[h >> 1] === 0 || way[h >> 1] === 1 + (h & 1));
  /** 道の中の、s0..s1 の部分を、角を丸めて、左へ off ずらした点の並び [[x, z, 高さ]…] */
  function trail(h, s0, s1, off) {
    const e = h >> 1, back = h & 1, a = P0[e], c = P0[e + 1], n = c - a, H = high.get(e), C = [], T = [0, 0, 0, 0, 0]; let s = 0; const add = (p, t) => C.push([p[0], p[1], p[4], t]); add(at(h, s0, 0, T), s0);
    for (let k = 1; k < n - 1; k++) { const i = back ? c - 1 - k : a + k, q = back ? i + 1 : i - 1; s += Math.hypot(pts[i * 2] - pts[q * 2], pts[i * 2 + 1] - pts[q * 2 + 1]); if (s > s0 + 0.3 && s < s1 - 0.3 && s - C[C.length - 1][3] > 0.2) C.push([pts[i * 2], pts[i * 2 + 1], H ? H[i - a] : NaN, s]); } add(at(h, s1, 0, T), s1);
    const R = [C[0]]; for (let k = 1; k < C.length - 1; k++) { const p = C[k - 1], q = C[k], r = C[k + 1], a0 = Math.atan2(q[1] - p[1], q[0] - p[0]), a1 = Math.atan2(r[1] - q[1], r[0] - q[0]), t = Math.abs(rot(a1 - a0)); if (t < 0.1) { R.push(q); continue; } const l0 = Math.hypot(q[0] - p[0], q[1] - p[1]), l1 = Math.hypot(r[0] - q[0], r[1] - q[1]), d = Math.min(1.5 + t * 5, l0 * 0.48, l1 * 0.48), u = [q[0] - ((q[0] - p[0]) / l0) * d, q[1] - ((q[1] - p[1]) / l0) * d], v = [q[0] + ((r[0] - q[0]) / l1) * d, q[1] + ((r[1] - q[1]) / l1) * d], m = Math.max(2, Math.ceil(t * 4)); for (let g = 0; g <= m; g++) { const w = g / m, o = 1 - w; R.push([o * o * u[0] + 2 * o * w * q[0] + w * w * v[0], o * o * u[1] + 2 * o * w * q[1] + w * w * v[1], q[2]]); } } if (C.length > 1) R.push(C[C.length - 1]);
    return off ? R.map((p, k) => { const a = R[Math.max(0, k - 1)], b = R[Math.min(R.length - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [p[0] + (dz / l) * off, p[1] - (dx / l) * off, p[2]]; }) : R.map((p) => [p[0], p[1], p[2]]);
  }
  return { from, to, at, drive, trail };
}
/** 交差点から出る道の表（向きの順 = 東から右回り）と、場所から道を探す升目 */
function index(N) {
  const { n, m, A, B, len, at, drive, to, from, pts, P0 } = N, O0 = new Int32Array(n + 1), T = [0, 0, 0, 0, 0]; for (let e = 0; e < m; e++) { O0[A[e] + 1]++; O0[B[e] + 1]++; } for (let k = 0; k < n; k++) O0[k + 1] += O0[k]; const O = new Int32Array(m * 2), fill = O0.slice(), ang = new Float32Array(m * 2);
  for (let h = 0; h < m * 2; h++) { O[fill[from(h)]++] = h; at(h, Math.min(8, len[h >> 1] * 0.7), 0, T); const a = from(h); ang[h] = Math.atan2(T[1] - N.Z[a], T[0] - N.X[a]); } for (let k = 0; k < n; k++) if (O0[k + 1] - O0[k] > 1) O.subarray(O0[k], O0[k + 1]).sort((p, q) => ang[p] - ang[q]);
  // 先がいつか行き止まりになる向きを、外からけずって見つける
  const good = new Uint8Array(m * 2), left = new Uint16Array(m * 2), dead = []; for (let h = 0; h < m * 2; h++) good[h] = drive(h) ? 1 : 0; for (let h = 0; h < m * 2; h++) if (good[h]) { const k = to(h); for (let i = O0[k]; i < O0[k + 1]; i++) if (O[i] !== (h ^ 1) && good[O[i]]) left[h]++; if (!left[h]) dead.push(h); } while (dead.length) { const h = dead.pop(); if (!good[h]) continue; good[h] = 0; const k = from(h); for (let i = O0[k]; i < O0[k + 1]; i++) { const q = O[i] ^ 1; if (q !== (h ^ 1) && good[q] && !--left[q]) dead.push(q); } }
  const cells = new Map(), key = (a, b) => a * 4096 + b, put = (x, z, e) => { const k = key(Math.floor(x / CELL), Math.floor(z / CELL)); let c = cells.get(k); if (!c) cells.set(k, (c = [])); if (c[c.length - 1] !== e) c.push(e); };
  for (let e = 0; e < m; e++) for (let i = P0[e]; i < P0[e + 1] - 1; i++) { const ax = pts[i * 2], az = pts[i * 2 + 1], dx = pts[i * 2 + 2] - ax, dz = pts[i * 2 + 3] - az, k = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 40)); for (let t = 0; t <= k; t++) put(ax + (dx * t) / k, az + (dz * t) / k, e); }
  /** (x, z) のまわりの升目の道 */
  const around = (x, z) => cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [];
  /** いちばん近い道 { e, s 始まりから, d 遠さ, off 左へのずれ }。ok(e) = 使ってよいか */
  function nearest(x, z, ok = () => true, far = 400) {
    let b = null, best = far; const a = Math.floor(x / CELL), c = Math.floor(z / CELL), R = Math.ceil(far / CELL); for (let r = 0; r <= R && (r - 1) * CELL < best; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j += Math.abs(i) === r ? 1 : 2 * r || 1) for (const e of cells.get(key(a + i, c + j)) || []) { if (!ok(e)) continue; let s = 0; for (let k = P0[e]; k < P0[e + 1] - 1; k++) { const px = pts[k * 2], pz = pts[k * 2 + 1], dx = pts[k * 2 + 2] - px, dz = pts[k * 2 + 3] - pz, l = Math.hypot(dx, dz) || 1e-6, t = Math.max(0, Math.min(l, ((x - px) * dx + (z - pz) * dz) / l)), ux = x - px - (dx / l) * t, uz = z - pz - (dz / l) * t, d = Math.hypot(ux, uz); if (d < best) { best = d; b = { e, s: s + t, d, off: (ux * dz - uz * dx) / l }; } s += l; } }
    return b;
  }
  return { O0, O, ang, good, around, nearest, arms: (k) => O.subarray(O0[k], O0[k + 1]) };
}
/** 車線の分け方 { n 1 方向の数, off(k) 進む向きの左へのずれ }。k = 0 がまん中寄り。tools/city/roads.py の layout と同じ決まり */
export function lanesOf(N, h, us) {
  const e = h >> 1, w = N.W[e], one = N.way[e] !== 0, edge = us ? ((w >= 8.5 && one) || w >= 11 ? 2.45 : 0.5) : 0.5, room = one ? w - edge * 2 : w / 2 - edge, n = Math.max(1, Math.floor(room / 2.8)), lane = room / n, side = us ? -1 : 1, m = N.mid[e] * (h & 1 ? -1 : 1); return { n, off: (k) => m + side * ((one ? -room / 2 : 0) + lane * (k + 0.5)) };
}
