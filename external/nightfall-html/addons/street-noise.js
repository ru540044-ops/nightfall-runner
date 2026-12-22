// 街の部品に使う、汚れ・木目の元の絵（つなぎ目なし・1 枚だけ・起動後に 1 回作る）。R = 横に伸びた筋（木目）、G = 大きなしみ、B = 細かいざらつき。
// どれも 0〜1 にほぼ均等に散らばるようにしてある（しきい値で「何割が汚れるか」を決められる）。
export const SIZE = 256;
const noiseRng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const ease = (t) => t * t * (3 - 2 * t);

/** 格子 cx×cy のなめらかな乱数を、細かくしながら oct 回重ねる。端と端がつながる */
export function field(cx, cy, oct, seed, n = SIZE) {
  const out = new Float32Array(n * n); let amp = 1;
  for (let o = 0; o < oct; o++, amp *= 0.55) {
    const gx = cx << o, gy = cy << o, r = noiseRng(seed + o * 101), g = Float32Array.from({ length: gx * gy }, r);
    for (let y = 0; y < n; y++) { const v = (y / n) * gy, y0 = Math.floor(v), fy = ease(v - y0), a = (y0 % gy) * gx, b = ((y0 + 1) % gy) * gx; for (let x = 0; x < n; x++) { const u = (x / n) * gx, x0 = Math.floor(u), fx = ease(u - x0), x1 = (x0 + 1) % gx, i = x0 % gx; const p = g[a + i] + (g[a + x1] - g[a + i]) * fx, q = g[b + i] + (g[b + x1] - g[b + i]) * fx; out[y * n + x] += (p + (q - p) * fy) * amp; } }
  }
  return spread(out);
}
/** 値の順位で 0〜1 に並べ直す（明るさが偏らない） */
export function spread(a) { const B = 1024; let lo = Infinity, hi = -Infinity; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; } const k = (B - 1) / (hi - lo || 1), h = new Uint32Array(B); for (const v of a) h[((v - lo) * k) | 0]++; let c = 0; const cum = h.map((v) => (c += v)); return a.map((v) => cum[((v - lo) * k) | 0] / a.length); }
export function paint() { const R = field(3, 40, 3, 11), G = field(4, 4, 5, 23), B = field(24, 24, 3, 37), px = new Uint8ClampedArray(SIZE * SIZE * 4); for (let i = 0; i < R.length; i++) { px[i * 4] = R[i] * 255; px[i * 4 + 1] = G[i] * 255; px[i * 4 + 2] = B[i] * 255; px[i * 4 + 3] = 255; } return px; }
export function createNoise(Texture, doc) { const c = doc.createElement('canvas'); c.width = c.height = SIZE; c.getContext('2d').putImageData(new ImageData(paint(), SIZE, SIZE), 0, 0); const t = new Texture(c); t.wrapS = t.wrapT = 1000; t.anisotropy = 4; return t; }   // 1000 = 繰り返し
