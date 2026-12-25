// 街全体の長い影（純ロジック）: 上から見た升目に建物の高さを置き、太陽の側から 1 列ずつ「影の天井」を送っていく。1 回の計算は軽く、何こまにも分けられる
//   ある場所の影の天井 = その場所が、何 m の高さまで影の中か。壁や屋上の点は、自分の高さと比べるだけでよい
export const CELLS = 384, CELL = 8, TOP = 561;
export function createShade(n = CELLS, cell = CELL) {
  const H = new Float32Array(n * n), S = new Float32Array(n * n), out = new Uint8Array(n * n); let job = null, at = [1e9, 1e9];
  /** 建物の箱 i を、升目に置く */
  const plot = (b, i, x0, z0) => {
    const o = i * 4, x = b.at[o], z = b.at[o + 2], w = b.size[o] / 2, d = b.size[o + 2] / 2, r = Math.hypot(w, d) + cell, L = n * cell; if (x + r < x0 || z + r < z0 || x - r > x0 + L || z - r > z0 + L) return; const y = b.at[o + 1] + b.size[o + 1] * (b.info && b.info[o + 3] < 0.5 ? 0.4 : 1), C = Math.cos(b.at[o + 3]), N = Math.sin(b.at[o + 3]), m = cell * 0.3;
    const a0 = Math.max(0, Math.floor((x - r - x0) / cell)), a1 = Math.min(n - 1, Math.floor((x + r - x0) / cell)), c0 = Math.max(0, Math.floor((z - r - z0) / cell)), c1 = Math.min(n - 1, Math.floor((z + r - z0) / cell));
    for (let c = c0; c <= c1; c++) for (let a = a0; a <= a1; a++) { const px = x0 + (a + 0.5) * cell - x, pz = z0 + (c + 0.5) * cell - z; if (Math.abs(px * C - pz * N) > w + m || Math.abs(px * N + pz * C) > d + m) continue; const k = c * n + a; if (H[k] < y) H[k] = y; }
  };
  return {
    out, get busy() { return !!job; }, /** できあがった升目の、左上 x, z */ get origin() { return at; },
    /** box = 建物の箱の表、cx cz = まん中、sun = 太陽の向き [x, 上, z]、same = 建物の置き場所は前と同じ */
    start(box, cx, cz, sun, same = false) {
      const x0 = same ? at[0] : Math.round(cx / cell - n / 2) * cell, z0 = same ? at[1] : Math.round(cz / cell - n / 2) * cell, h = Math.hypot(sun[0], sun[2]) || 1, sx = sun[0] / h, sz = sun[2] / h, tan = Math.max(0.05, sun[1] / h), rows = Math.abs(sz) >= Math.abs(sx), main = rows ? sz : sx, side = rows ? sx : sz;
      if (!same) H.fill(0); job = { box, x0, z0, i: same ? box.n : 0, row: 0, rows, dir: Math.sign(main) || 1, shift: side / Math.abs(main || 1), dec: (cell / Math.abs(main || 1)) * tan };
    },
    /** work = 1 回に進める量（1 列 = 1、箱 150 個 = 1）。できあがったら true */
    step(work = 48) {
      if (!job) return false; const j = job; while (work > 0 && j.i < j.box.n) { const e = Math.min(j.box.n, j.i + 150); for (; j.i < e; j.i++) plot(j.box, j.i, j.x0, j.z0); work--; }
      while (work-- > 0 && j.row < n) {   // 太陽に近い列から。前の列を、日ざしの向きにずらして読む
        const q = j.dir > 0 ? n - 1 - j.row : j.row, p = q + j.dir, off = Math.round((j.row + 1) * j.shift) - Math.round(j.row * j.shift); for (let u = 0; u < n; u++) { const k = j.rows ? q * n + u : u * n + q, v = u + off; let s = 0; if (j.row && v >= 0 && v < n) s = S[j.rows ? p * n + v : v * n + p] - j.dec; if (s < H[k]) s = H[k]; S[k] = s; out[k] = s > 0 ? Math.min(255, (s / TOP) * 255 + 0.5) : 0; } j.row++;
      }
      if (j.i < j.box.n || j.row < n) return false; at = [j.x0, j.z0]; job = null; return true;
    },
  };
}
