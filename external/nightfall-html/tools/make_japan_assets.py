#!/usr/bin/env python3
"""日本のマップの質感（Poly Haven・CC0）を、ゲームに埋め込める小さなデータに変換する。手動で使う道具（ビルドでは動かない）。
使い方: python3 -I tools/make_japan_assets.py <写真のフォルダ（<id>_diff.jpg・<id>_disp.jpg）> assets/japan
出力: surfaces.json … { names:[…], size:512, color:[webp の base64…], height:[…] }。色は「写真のまま（一部は色を抜く・明るさをそろえる）」、高さは 0..255（平均 128）"""
import base64, io, json, sys
from pathlib import Path
import numpy as np
from PIL import Image

# 名前: (Poly Haven の id, 切り出し [x0,y0,x1,y1] 0..1, 色の残し方 0..1, 明るさの平均, コントラスト, 上下左右をなじませるか)
SURF = [
    ('ishi',    'japanese_stone_wall',      (0, 0, 1, 1),       0.75, 118, 1.10, False),
    ('kawara',  'ceramic_roof_01',          (0, 0.02, 1, 0.98), 0.10, 104, 1.25, True),
    ('kaya',    'reed_roof_04',             (0, 0.12, 1, 0.98), 0.80, 120, 1.15, True),
    ('shikkui', 'white_stucco_02',          (0, 0, 1, 1),       0.30, 200, 1.00, False),
    ('ita',     'brown_planks_05',          (0, 0, 1, 1),       0.40, 150, 1.25, False),
    ('mikage',  'worn_mossy_plasterwall',   (0, 0, 1, 1),       0.80, 142, 0.80, False),
    ('ishidatami', 'seaworn_stone_tiles',   (0, 0, 1, 1),       0.55, 138, 1.20, False),
    ('kusa',    'leafy_grass',              (0, 0, 1, 1),       1.00, 116, 1.15, False),
    ('jari',    'gravel_floor_02',          (0, 0, 1, 1),       0.60, 160, 1.00, False),
    ('kawa',    'japanese_cedar_bark',      (0, 0, 1, 1),       0.80, 92,  1.30, False),
]
SIZE, HSIZE = 512, 256


def seam(a, m=0.12):
    """上下左右の端を、半分ずらした絵と混ぜてつなぎ目を消す"""
    h, w = a.shape[:2]; b = np.roll(a, (h // 2, w // 2), (0, 1))
    y, x = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(x, w - 1 - x) / w, np.minimum(y, h - 1 - y) / h); t = np.clip(e / m, 0, 1); t = t * t * (3 - 2 * t)
    return a * t[..., None] + b * (1 - t[..., None]) if a.ndim == 3 else a * t + b * (1 - t)


def rows(a, m=0.06):
    """瓦のように段のある絵: 上下の端だけ混ぜる"""
    h = a.shape[0]; n = int(h * m); out = a[: h - n].copy(); t = np.linspace(0, 1, n)[:, None]; t = t[..., None] if a.ndim == 3 else t
    out[:n] = a[:n] * t + a[h - n:] * (1 - t); return out


def crop(im, c): w, h = im.size; return im.crop((int(c[0] * w), int(c[1] * h), int(c[2] * w), int(c[3] * h)))
def webp(a, q): b = io.BytesIO(); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(b, 'WEBP', quality=q, method=6); return base64.b64encode(b.getvalue()).decode()


def main(src, out):
    d = {'names': [], 'size': SIZE, 'hsize': HSIZE, 'color': [], 'height': []}
    for name, pid, c, sat, mean, con, mix in SURF:
        a = np.asarray(crop(Image.open(src / f'{pid}_diff.jpg').convert('RGB'), c), dtype=np.float32); h = np.asarray(crop(Image.open(src / f'{pid}_disp.jpg').convert('L'), c), dtype=np.float32)
        if mix: a, h = ((rows(a), rows(h)) if name == 'kawara' else (seam(a), seam(h)))
        g = a.mean(2, keepdims=True); a = g + (a - g) * sat; a = (a - a.mean()) * con + mean
        # ゆっくりした明るさのむらを弱める（くり返しが目立たないように）
        low = np.asarray(Image.fromarray(np.clip(a.mean(2), 0, 255).astype(np.uint8)).resize((6, 6), Image.BOX).resize((a.shape[1], a.shape[0]), Image.BICUBIC), dtype=np.float32); a = a * (1 + 0.6 * (mean / np.maximum(low, 1) - 1))[..., None]
        a = np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((SIZE, SIZE), Image.LANCZOS)); lo, hi = np.percentile(h, 1), np.percentile(h, 99)
        h = np.clip((h - lo) / max(hi - lo, 1) * 255, 0, 255); h = np.asarray(Image.fromarray(h.astype(np.uint8)).resize((HSIZE, HSIZE), Image.LANCZOS))
        d['names'].append(name); d['color'].append(webp(a, 62)); d['height'].append(webp(h, 55)); print(name, len(d['color'][-1]), len(d['height'][-1]), a.reshape(-1, 3).mean(0).round())
    out.mkdir(parents=True, exist_ok=True); (out / 'surfaces.json').write_text(json.dumps(d, separators=(',', ':')) + '\n', encoding='utf-8'); print('合計', (out / 'surfaces.json').stat().st_size)


if __name__ == '__main__': main(Path(sys.argv[1]), Path(sys.argv[2]))
