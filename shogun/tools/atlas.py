"""bake-trees.mjs が撮った絵を 1 枚（横 8 × 縦 6 マス）にまとめる。使い方: python3 -I atlas.py <絵のフォルダ> <出力>"""
import os, sys
import numpy as np
from PIL import Image
CELLS, OUT = sys.argv[1:3]
ROWS = ['firA', 'firB', 'matsu', 'leaf', 'sakura', 'grass']; C = 256

def blur(w, r=3):
    q = np.pad(w, ((r, r), (r, r), (0, 0)))
    return sum(np.roll(np.roll(q, i, 0), j, 1) for i in range(-r, r + 1) for j in range(-r, r + 1))[r:-r, r:-r] / (2 * r + 1) ** 2

atlas = Image.new('RGBA', (C * 8, C * len(ROWS)))
for row, name in enumerate(ROWS):
    for k in range(8):
        a = np.asarray(Image.open(os.path.join(CELLS, f'{name}-{k}.png')).convert('RGBA')).astype(np.float32) / 255
        al = a[..., 3:4]
        h = np.concatenate([a[..., :3] * al, al], 2).reshape(C, 3, C, 3, 4).mean((1, 3))
        f, w = h.copy(), h.copy()
        for _ in range(5):  # 透明な所へ葉の色をにじませて、ふちが黒くならないようにする
            b = blur(w); f = np.where(f[..., 3:4] > .02, f, b); w = np.where(w[..., 3:4] > .02, w, b)
        rgb = np.where(f[..., 3:4] > 1e-4, f[..., :3] / np.maximum(f[..., 3:4], 1e-4), h[..., :3].sum((0, 1)) / max(h[..., 3].sum(), 1))
        out = np.concatenate([rgb, np.clip(h[..., 3:4] * 1.25, 0, 1)], 2)
        atlas.paste(Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8), 'RGBA'), (k * C, row * C))
atlas.save(OUT, quality=86, method=6, exact=True)
