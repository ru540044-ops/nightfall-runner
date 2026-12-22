// テスト用の道具（ゲームには入れない）
// 0.2 m のます目で歩ける所を塗りつぶす。プレイヤーの半径 0.35 m、0.4 m より低い物はまたげる
export function walk(list, x0, x1, z0, z1, y, sx, sz) {
  const S = 0.2, R = 0.35, nx = Math.ceil((x1 - x0) / S), nz = Math.ceil((z1 - z0) / S), bad = new Uint8Array(nx * nz), seen = new Uint8Array(nx * nz);
  for (const b of list) { if (b[1] + b[4] / 2 < y + 0.4 || b[1] - b[4] / 2 > y + 1.7) continue; for (let i = Math.max(0, Math.ceil((b[0] - b[3] / 2 - R - x0) / S)); i < nx && x0 + i * S < b[0] + b[3] / 2 + R; i++) for (let j = Math.max(0, Math.ceil((b[2] - b[5] / 2 - R - z0) / S)); j < nz && z0 + j * S < b[2] + b[5] / 2 + R; j++) bad[j * nx + i] = 1; }
  const at = (x, z) => Math.round((z - z0) / S) * nx + Math.round((x - x0) / S), q = [at(sx, sz)]; if (bad[q[0]]) return { ok: () => 0 }; seen[q[0]] = 1;
  while (q.length) { const k = q.pop(), i = k % nx; for (const n of [i > 0 ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (n >= 0 && n < nx * nz && !bad[n] && !seen[n]) { seen[n] = 1; q.push(n); } }
  return { ok: (r) => { let c = 0, a = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * S, z = z0 + j * S; if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) { a++; c += seen[j * nx + i]; } } return c / a; } };
}
