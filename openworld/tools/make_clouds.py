#!/usr/bin/env python3
"""空の写真（Poly Haven・CC0 の .hdr）から、雲の形だけを取り出す。色と光はゲームが時刻に合わせて付ける。手動で使う道具。
使い方: python3 -I make_clouds.py <.hdr> <出力.webp> [太陽の周りを消す 0/1]
出力: 上半分の空（横 360°・たて 0〜90°）。R = 雲の濃さ、G = 雲の明るさ（厚み）、B = うすい雲"""
import sys
import numpy as np
from PIL import Image


def read(p):
    b = open(p, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); h, w = [int(x) for x in b[i:j].split()[1::2]]; d = np.frombuffer(b, np.uint8, offset=j + 1); o = np.zeros((h, w, 4), np.uint8); q = 0; d = d.tobytes()
    for y in range(h):
        q += 4
        for c in range(4):
            x = 0
            while x < w:
                n = d[q]; q += 1
                if n > 128: o[y, x:x + n - 128, c] = d[q]; q += 1; x += n - 128
                else: o[y, x:x + n, c] = np.frombuffer(d, np.uint8, n, q); q += n; x += n
    return o[..., :3].astype(np.float32) * np.exp2(o[..., 3:].astype(np.float32) - 136)


a = read(sys.argv[1]); h, w, _ = a.shape; a = a[: h // 2]; L = a @ np.array([.21, .72, .07], np.float32)
if len(sys.argv) > 3 and sys.argv[3] == '1':   # 太陽の周りは、反対側の空で置きかえる
    y, x = np.unravel_index(np.argmax(L), L.shape); yy, xx = np.mgrid[0:L.shape[0], 0:w]; dx = (xx - x + w // 2) % w - w // 2; r = np.hypot(dx * np.sin((yy + .5) / h * np.pi), yy - y); t = np.clip((r - w * .035) / (w * .05), 0, 1)[..., None]; a = a * t + np.roll(a, w // 2, 1) * (1 - t); L = a @ np.array([.21, .72, .07], np.float32)
blue = a[..., 2] / np.maximum(a[..., 0], 1e-4); base = np.percentile(blue, 90, axis=1, keepdims=True); k = np.arange(-24, 25); base = np.convolve(np.pad(base[:, 0], 24, 'edge'), np.ones(49) / 49, 'valid')[:, None]
den = np.clip((base - blue) / np.maximum(base - 1.02, .08), 0, 1.15); m = np.convolve(np.pad(np.median(L, 1), 40, 'edge'), np.ones(81) / 81, 'valid')[:, None]; sh = np.clip(L / np.maximum(m, 1e-4) * .5, 0, 1)
out = np.dstack([np.clip((den - .18) / .72, 0, 1), sh, np.clip(den / .5, 0, 1)]) * 255
Image.fromarray(out.astype(np.uint8)).resize((2048, 512), Image.LANCZOS).save(sys.argv[2], 'WEBP', quality=80, method=5); print(out.reshape(-1, 3).mean(0).round())
