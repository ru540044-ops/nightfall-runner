// 手続き生成テクスチャの元になる、Canvas に依存しない配列計算（Node で単体テストできる）。
// 返すのは RGBA の Uint8ClampedArray（ImageData にそのまま入る）。同じ種からは必ず同じ結果になる。

/** 種つきの乱数（0 以上 1 未満） */
export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const ease = (t) => t * t * (3 - 2 * t)
export const smooth = (x, e0, e1) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t) }

/** つなぎ目のないバリューノイズ（0〜1）。cx, cy は縦横の格子数 */
export function noiseField(size, cx, cy, seed) {
  const r = rng(seed), g = new Float32Array(cx * cy)
  for (let i = 0; i < g.length; i++) g[i] = r()
  const out = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * cy, y0 = Math.floor(fy), ty = ease(fy - y0), ya = y0 % cy, yb = (y0 + 1) % cy
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cx, x0 = Math.floor(fx), tx = ease(fx - x0), xa = x0 % cx, xb = (x0 + 1) % cx
      const top = g[ya * cx + xa] * (1 - tx) + g[ya * cx + xb] * tx
      const bot = g[yb * cx + xa] * (1 - tx) + g[yb * cx + xb] * tx
      out[y * size + x] = top * (1 - ty) + bot * ty
    }
  }
  return out
}

/** 細かさの違うノイズを重ねる（0〜1 に正規化） */
export function fbm(size, seed, octaves = 4, base = 4) {
  const out = new Float32Array(size * size)
  let amp = 1, total = 0
  for (let o = 0; o < octaves; o++) {
    const n = noiseField(size, base << o, base << o, seed + o * 101)
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp
    total += amp; amp *= 0.5
  }
  for (let i = 0; i < out.length; i++) out[i] /= total
  return out
}

/** 細い傷（0〜1）。端でつながるように折り返す */
export function scratchField(size, seed, count) {
  const r = rng(seed), out = new Float32Array(size * size)
  for (let k = 0; k < count; k++) {
    const len = 8 + r() * size * 0.18, ang = r() * Math.PI, dx = Math.cos(ang), dy = Math.sin(ang)
    const x0 = r() * size, y0 = r() * size, a = 0.35 + r() * 0.65
    for (let s = 0; s < len; s++) {
      const x = (Math.floor(x0 + dx * s) % size + size) % size, y = (Math.floor(y0 + dy * s) % size + size) % size
      const i = y * size + x, v = a * (1 - s / len * 0.5)
      if (out[i] < v) out[i] = v
    }
  }
  return out
}

function pack(size, fn) {
  const out = new Uint8ClampedArray(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const c = fn(i); const o = i * 4
    out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255
  }
  return out
}

/** 平均の明るさを target（0〜1）にそろえる。材質の色に掛けるので、見た目の明るさを変えないため */
export function normalizeMean(rgba, target) {
  let sum = 0
  for (let i = 0; i < rgba.length; i += 4) sum += (rgba[i] * 0.2126 + rgba[i + 1] * 0.7152 + rgba[i + 2] * 0.0722) / 255
  const mean = sum / (rgba.length / 4), k = target / Math.max(1e-6, mean)
  for (let i = 0; i < rgba.length; i += 4) { rgba[i] *= k; rgba[i + 1] *= k; rgba[i + 2] *= k }
  return rgba
}

/** 錆と傷の金属用セット: albedo（色）/ rough（G が粗さの倍率）/ bump（高さ）/ mask（錆の強さ 0〜1） */
export function rustSet(size, seed, { rust = 1, scratch = 1 } = {}) {
  const n = fbm(size, seed, 5, 4), m = fbm(size, seed + 7, 4, 8), f = fbm(size, seed + 13, 3, 24), sc = scratchField(size, seed + 29, Math.round(70 * scratch))
  const mask = new Float32Array(size * size)
  for (let i = 0; i < mask.length; i++) mask[i] = smooth(n[i] * 0.7 + m[i] * 0.3, 0.5 - 0.1 * rust, 0.74) * Math.min(1, rust)
  const albedo = pack(size, (i) => {
    const clean = 0.9 - 0.14 * f[i] - 0.1 * (1 - n[i]) * 0.5, k = mask[i], lit = sc[i] * 0.3
    const v = (_, rustC) => 255 * Math.min(1, (clean * (1 - k) + rustC * k) + lit)
    return [v(0, 0.78), v(0, 0.42), v(0, 0.22)]
  })
  const rough = pack(size, (i) => { const g = 255 * Math.min(1, Math.max(0.4, 0.74 + 0.26 * mask[i] - 0.3 * sc[i] + 0.08 * (f[i] - 0.5))); return [g, g, g] })
  const bump = pack(size, (i) => { const g = 255 * Math.min(1, Math.max(0, 0.5 + 0.32 * (n[i] - 0.5) + 0.28 * mask[i] * (f[i] - 0.3) - 0.5 * sc[i] + 0.1 * (f[i] - 0.5))); return [g, g, g] })
  return { size, albedo: normalizeMean(albedo, 0.9), rough, bump, mask }
}

/** 汚れと風化の用セット（木・ゴム・布・革）: 縦に流れるしみ */
export function grimeSet(size, seed) {
  const n = fbm(size, seed, 4, 4), st = noiseField(size, 3, 26, seed + 3), f = fbm(size, seed + 17, 3, 20)
  const dirt = new Float32Array(size * size)
  for (let i = 0; i < dirt.length; i++) dirt[i] = smooth(n[i] * 0.6 + st[i] * 0.4, 0.45, 0.8)
  const albedo = pack(size, (i) => { const v = 255 * (0.92 - 0.3 * dirt[i] - 0.06 * f[i]); return [v, v * 0.97, v * 0.92] })
  const rough = pack(size, (i) => { const g = 255 * Math.min(1, 0.86 + 0.14 * dirt[i] - 0.06 * f[i]); return [g, g, g] })
  const bump = pack(size, (i) => { const g = 255 * Math.min(1, Math.max(0, 0.5 + 0.3 * (n[i] - 0.5) + 0.2 * (f[i] - 0.5) - 0.2 * dirt[i])); return [g, g, g] })
  return { size, albedo: normalizeMean(albedo, 0.88), rough, bump, mask: dirt }
}
