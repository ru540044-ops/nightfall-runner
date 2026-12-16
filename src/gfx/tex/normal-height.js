// 高さマップ(RGBA の R=高さ) → 接空間の法線マップ(RGBA)。端は折り返し（タイルが継ぎ目なく繋がる）。純関数
export function normalFromHeight(src, w, h, strength) {
  const out = new Uint8ClampedArray(w * h * 4);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1), k = (y * w + x) * 4;
      out[k] = (-dx / l * 0.5 + 0.5) * 255; out[k + 1] = (dy / l * 0.5 + 0.5) * 255; out[k + 2] = (1 / l * 0.5 + 0.5) * 255; out[k + 3] = 255;
    }
  }
  return out;
}
