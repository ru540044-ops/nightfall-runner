// お祭りとパレードの置き方（純ロジック）。道にそった長さ u と、道のまん中からの横 v で決めて、at() で街の座標に直す
/** (x, z) に近い、広い道。min = 道の広さ（3 大通り・2 ふつう） */
export function streetNear(R, x, z, reach = 260) {
  let b = null; const c = R.at(x, z), { DX, DZ } = R.dirs; for (const min of [3, 2]) { let m = reach; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const n = R.node(c.a + i, c.b + j); for (const d of [0, 1]) { if (n.arm[d] < min) continue; const L = d % 2 ? R.CZ : R.CX, u = Math.max(0, Math.min(L, (x - n.x) * DX[d] + (z - n.z) * DZ[d])), q = Math.hypot(n.x + DX[d] * u - x, n.z + DZ[d] * u - z); if (q < m) { m = q; b = { n, d, w: n.arm[d], L, u, half: R.HALF[n.arm[d]] }; } } } if (b) break; }
  if (!b) return null; const ax = DX[b.d], az = DZ[b.d]; b.yaw = Math.atan2(ax, az); b.at = (u, v) => [b.n.x + ax * u + az * v, b.n.z + az * u - ax * v]; b.of = (px, pz) => [(px - b.n.x) * ax + (pz - b.n.z) * az, (px - b.n.x) * az - (pz - b.n.z) * ax]; return b;
}
/** お祭り: 屋台・ちょうちん・やぐら・踊る人の場所 */
export function festivalPlan(S) {
  const mid = Math.max(44, Math.min(S.L - 44, S.u)), side = S.half - 1.15, big = S.half > 5.5, ring = big ? Math.min(4.7, S.half - 1.6) : 0, out = { mid, ring, stalls: [], ropes: [], folk: [], solids: [], lamps: [], u0: mid - 32, u1: mid + 32 };
  const put = (u, v) => S.at(u, v), in2 = Math.atan2; let k = 0; for (let u = mid - 27; u <= mid + 27.1; u += 5.4) for (const s of [-1, 1]) {
    if (big && Math.abs(u - mid) < 5) continue; const [x, z] = put(u, s * side), [cx, cz] = put(u, 0), yaw = in2(cx - x, cz - z); out.stalls.push({ x, z, yaw, k: k % 5 }); const A = S.d % 2; out.solids.push(x, 0.5, z, A ? 1.3 : 2.7, 1, A ? 2.7 : 1.3); out.lamps.push(x, z, 1, 0.62, 0.3, 6);
    const [kx, kz] = put(u, s * (side + 0.15)); out.folk.push({ x: kx, z: kz, yaw, clip: 'idle2', role: 'keeper', i: k }); if (k % 2) { const [bx, bz] = put(u + (k % 3 - 1) * 0.7, s * (side - 1.35)); out.folk.push({ x: bx, z: bz, yaw: yaw + Math.PI, clip: k % 4 === 1 ? 'talk' : 'idle', role: 'guest', i: k }); } k++;
  }
  for (let u = out.u0; u <= out.u1 + 0.1; u += 10.66) { out.ropes.push(put(u, 0)); for (const s of [-1, 1]) { const [x, z] = put(u, s * (S.half - 0.12)); out.solids.push(x, 2, z, 0.3, 4, 0.3); } }
  if (big) { const [x, z] = put(mid, 0); out.tower = [x, z]; out.solids.push(x, 1, z, 2.6, 2, 2.6); out.lamps.push(x, z, 1.5, 0.7, 0.36, 13); } for (const u of [out.u0, out.u1]) { const [x, z] = put(u, 0); out.lamps.push(x, z, 0.9, 0.5, 0.28, 9); } return out;
}
/** パレードの列: [前からの距離, 横, 役] */
export const TRAIN = (() => { const L = [[0, 0, 'banner'], [0, -1.9, 'walk'], [0, 1.9, 'walk']], row = (s, role, n = 3) => { for (let i = 0; i < n; i++) L.push([s + (i % 2) * 0.35, (i - (n - 1) / 2) * 1.55, role]); }; row(2.6, 'drum'); row(4.6, 'walk'); L.push([10, 0, 'float0']); row(15.2, 'spin'); row(17.4, 'spin'); L.push([23, 0, 'float1']); row(28.4, 'walk'); row(30.4, 'wave'); L.push([36, 0, 'float2']); row(41.2, 'wave'); return L; })();
export const PACE = 1.3, LONG = 42;
/** パレードが通る道のり [初め, 終わり]（u）。まっすぐ広い道が続くだけ伸ばす */
export function paradePath(R, S) { let a = 0, b = S.L, n = S.n; const min = Math.min(2, S.w); for (let i = 0; i < 2 && n.arm[(S.d + 2) % 4] >= min; i++) { n = R.to(n, (S.d + 2) % 4); a -= S.L; } n = R.to(S.n, S.d); for (let i = 0; i < 2 && n.arm[S.d] >= min; i++) { n = R.to(n, S.d); b += S.L; } return [Math.max(a, S.u - 34), Math.min(b, S.u + 120)]; }
