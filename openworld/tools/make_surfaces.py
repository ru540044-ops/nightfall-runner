#!/usr/bin/env python3
"""街の質感（Poly Haven・CC0）を、ゲームが読む小さな絵に変える。手動で使う道具。
使い方: python3 -I openworld/tools/make_surfaces.py <写真のフォルダ（<id>_Diffuse.jpg など）> openworld/public/tex [作り直す名前,…]
出力: c/<大きさ>/<名前>.webp = 色（くぼみの影こみ）、n/<大きさ>/<名前>.webp = 凹凸 x・凹凸 y・粗さ、surfaces.json = 平均の色（明るさをそろえるため）"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

# 名前: (Poly Haven の id, 切り出し, 色の残し方, 明るさの平均, コントラスト, つなぎ方)。並び順は src/world/jp/layers.js と同じ
S = [
    ('ishi', 'japanese_stone_wall', None, .75, 118, 1.10, ''), ('kawara', 'ceramic_roof_01', (0, .02, 1, .98), .10, 104, 1.25, 'rows'), ('kaya', 'reed_roof_04', (0, .12, 1, .98), .80, 120, 1.15, 'seam'),
    ('shikkui', 'white_stucco_02', None, .30, 200, .55, ''), ('ita', 'brown_planks_05', None, .40, 150, 1.25, ''), ('mikage', 'worn_mossy_plasterwall', None, .80, 142, .80, ''),
    ('ishidatami', 'seaworn_stone_tiles', None, .55, 138, 1.20, ''), ('kusa', 'leafy_grass', None, 1.0, 116, 1.15, ''), ('jari', 'gravel_floor_02', None, .60, 160, 1.0, ''), ('kawa', 'japanese_cedar_bark', None, .80, 92, 1.30, ''),
    ('road', 'asphalt_04', None, .25, 128, 1.25, ''), ('roadold', 'asphalt_02', None, .30, 120, 1.0, ''), ('concrete', 'concrete_floor_worn_001', None, .3, 140, .9, ''), ('stain', 'concrete_wall_006', None, .45, 130, .75, ''),
    ('paint', 'painted_plaster_wall', None, .30, 180, .9, ''), ('pave', 'concrete_pavement_02', None, .30, 150, 1.05, ''), ('paver', 'concrete_pavers_02', None, .30, 140, 1.1, ''), ('metal', 'box_profile_metal_sheet', None, .0, 140, 1.4, ''),
    ('shutter', 'painted_metal_shutter', None, .0, 150, 1.2, ''), ('brick', 'red_brick_03', None, .95, 110, 1.05, ''), ('brickold', 'brick_wall_006', None, .9, 130, 1.0, ''), ('tile', 'rectangular_facade_tiles', None, .1, 160, 1.3, ''),
    ('granite', 'granite_tile', None, .2, 130, 1.3, ''), ('shingle', 'grey_roof_01', None, .4, 120, 1.0, ''), ('siding', 'white_planks_clean', None, .1, 190, 1.2, ''), ('sand', 'coast_sand_01', None, .9, 160, .9, ''),
    ('desert', 'dirt_aerial_03', None, .9, 135, .9, ''), ('lawn', 'sparse_grass', None, 1.0, 104, .9, ''), ('floor', 'laminate_floor_02', None, .9, 150, 1.0, ''), ('scrub', 'grass_path_2', None, .9, 130, .9, ''),
    ('cloth', 'rough_linen', None, .0, 175, 1.5, ''), ('wool', 'poly_wool_herringbone', None, .1, 150, 1.4, ''), ('tatami', 'tatami_mat', None, .95, 150, 1.05, ''),
    ('oak', 'oak_veneer_01', None, .75, 165, 1.0, 'turn'), ('marble', 'marble_01', None, .30, 185, .8, ''),
    ('party', 'mixed_brick_wall', None, .75, 120, 1.0, ''), ('ashlar', 'stone_tile_wall', None, .2, 160, 1.25, ''), ('longtile', 'long_white_tiles', None, .2, 170, 1.15, ''), ('mosaic', 'rectangular_facade_tiles_02', None, .5, 125, 1.05, ''),
]


def seam(a, m=.12):
    h, w = a.shape[:2]; b = np.roll(a, (h // 2, w // 2), (0, 1)); y, x = np.mgrid[0:h, 0:w]
    e = np.minimum(np.minimum(x, w - 1 - x) / w, np.minimum(y, h - 1 - y) / h); t = np.clip(e / m, 0, 1); t = (t * t * (3 - 2 * t))[..., None]; return a * t + b * (1 - t)


def rows(a, m=.06):
    h = a.shape[0]; n = int(h * m); out = a[: h - n].copy(); t = np.linspace(0, 1, n)[:, None, None]; out[:n] = a[:n] * t + a[h - n:] * (1 - t); return out


def load(src, pid, kind, c):
    for ext in ('jpg', 'png'):
        p = src / f'{pid}_{kind}.{ext}'
        if p.exists():
            im = Image.open(p).convert('RGB'); w, h = im.size
            return np.asarray(im.crop((int(c[0] * w), int(c[1] * h), int(c[2] * w), int(c[3] * h))) if c else im, dtype=np.float32)
    return None


def size(a, n): return np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((n, n), Image.LANCZOS), dtype=np.float32)
def lin(v): v = v / 255; return np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)


def main(src, out, only=None):
    info = json.loads((out / 'surfaces.json').read_text(encoding='utf-8'))['info'] if only else {}
    for name, pid, c, sat, mean, con, mix in S:
        if only and name not in only: continue
        f = {'seam': seam, 'rows': rows, 'turn': lambda a: np.rot90(a).copy(), '': lambda a: a}[mix]; a, n, r, ao = [load(src, pid, k, c) for k in ('Diffuse', 'nor_gl', 'Rough', 'AO')]
        a = f(a); g = a.mean(2, keepdims=True); a = g + (a - g) * sat; a = (a - a.mean()) * con + mean
        low = np.asarray(Image.fromarray(np.clip(a.mean(2), 0, 255).astype(np.uint8)).resize((6, 6), Image.BOX).resize((a.shape[1], a.shape[0]), Image.BICUBIC), dtype=np.float32); a = a * (1 + .6 * (mean / np.maximum(low, 1) - 1))[..., None]
        if ao is not None: a = a * (.35 + .65 * f(ao) / 255)
        v = f(n) / 127.5 - 1
        if mix == 'turn': v = np.dstack([-v[..., 1], v[..., 0], v[..., 2]])
        v /= np.maximum(np.linalg.norm(v, axis=2, keepdims=True), 1e-5); m = np.dstack([(v[..., 0] + 1) * 127.5, (v[..., 1] + 1) * 127.5, f(r)[..., 0] if r is not None else np.full(v.shape[:2], 220.)])
        for px, qc, qn in ((1024, 74, 82), (512, 72, 80)):
            for kind, im, q in (('c', a, qc), ('n', m, qn)):
                p = out / kind / str(px); p.mkdir(parents=True, exist_ok=True); Image.fromarray(np.clip(size(im, px), 0, 255).astype(np.uint8)).save(p / f'{name}.webp', 'WEBP', quality=q, method=5)
        L = lin(size(a, 256)).reshape(-1, 3).mean(0); info[name] = {'gain': [round(float(1 / max(1e-4, x)), 3) for x in L], 'rough': round(float(m[..., 2].mean() / 255), 3)}; print(name, end=' ')
    (out / 'surfaces.json').write_text(json.dumps({'names': [s[0] for s in S], 'info': info}, separators=(',', ':')) + '\n', encoding='utf-8')
    (out / 'LICENSE.txt').write_text('街の質感の写真: Poly Haven (https://polyhaven.com) / CC0 1.0\n' + '\n'.join(f'{s[0]}: {s[1]}' for s in S) + '\n', encoding='utf-8')


if __name__ == '__main__': main(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3].split(',') if len(sys.argv) > 3 else None)
