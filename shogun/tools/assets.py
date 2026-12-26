#!/usr/bin/env python3
"""Poly Haven (CC0) の写真から、質感の束と空を作って shogun/public/ に出す（出力は git に含める）。
使い方: python3 -I shogun/tools/assets.py   （curl・numpy・Pillow が必要）。出典は docs/THIRD_PARTY.md"""
import json, os, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'public')
CACHE = os.environ.get('PH_CACHE') or tempfile.mkdtemp(prefix='ph-')
# 順番 = src/render/kit.js の LAYER。(ID, 平均の色 0-255, 彩度を残す割合, むらの強さ)
LAYERS = [
    ('japanese_stone_wall', (132, 130, 124), .6, 1.25), ('grey_roof_tiles', (74, 80, 88), .18, 1.15), ('white_plaster_02', (226, 221, 209), .5, .55),
    ('dark_wooden_planks', (62, 49, 40), .7, 1.2), ('japanese_cedar_planks', (128, 94, 62), .35, 1.0), ('thatch_roof_angled', (120, 101, 74), .5, 1.2),
    ('rocky_terrain_02', (96, 102, 60), .42, 1.0), ('park_dirt', (134, 113, 82), .6, 1.0), ('forest_ground_04', (84, 76, 52), .8, 1.1),
    ('rock_face_04', (112, 107, 99), .5, 1.1), ('pebble_ground_01', (118, 112, 100), .8, 1.1),
]
SKY = 'kloofendal_48d_partly_cloudy_puresky'

def sh(*a): return subprocess.run(a, capture_output=True, check=True).stdout
def fetch(url, name):
    p = os.path.join(CACHE, name)
    if not os.path.exists(p): sh('curl', '-s', '-m', '180', '-o', p, url)
    return p
def files(i): return json.loads(sh('curl', '-s', '-m', '40', f'https://api.polyhaven.com/files/{i}'))

def layer(spec):
    pid, mean, sat, contrast = spec
    d = files(pid)
    c = np.asarray(Image.open(fetch(d['Diffuse']['1k']['jpg']['url'], pid + '_c.jpg')).convert('RGB').resize((512, 512), Image.LANCZOS), np.float32)
    n = Image.open(fetch(d['nor_gl']['1k']['jpg']['url'], pid + '_n.jpg')).convert('RGB').resize((256, 256), Image.LANCZOS)
    avg = c.reshape(-1, 3).mean(0); dev = c - avg; grey = dev.mean(2, keepdims=True)
    dev = grey + (dev - grey) * sat
    out = np.array(mean, np.float32) + dev * contrast * (np.mean(mean) / max(1, avg.mean())) ** .5
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)), n

def readhdr(path):  # Radiance RGBE (RLE) → float32 RGB
    f = open(path, 'rb')
    while f.readline().strip() != b'': pass
    r = f.readline().split(); h, w = int(r[1]), int(r[3]); out = np.zeros((h, w, 4), np.uint8)
    for y in range(h):
        f.read(4)
        for ch in range(4):
            x = 0
            while x < w:
                n = f.read(1)[0]
                if n > 128: n -= 128; out[y, x:x + n, ch] = f.read(1)[0]
                else: out[y, x:x + n, ch] = np.frombuffer(f.read(n), np.uint8)
                x += n
    return out[..., :3].astype(np.float32) * np.power(2.0, out[..., 3].astype(np.int32) - 136)[..., None]

def sky():
    img = readhdr(fetch(files(SKY)['hdri']['2k']['hdr']['url'], SKY + '.hdr')); h, w = img.shape[:2]
    lum = img.mean(2); y, x = np.unravel_index(np.argmax(lum), lum.shape)
    lon, lat = (x / w - .5) * 2 * np.pi, (.5 - y / h) * np.pi
    t = np.power(np.clip(1 - np.exp(-img * 1.1), 0, 1), 1 / 2.2)
    Image.fromarray((t * 255).astype(np.uint8)).save(os.path.join(OUT, 'sky.webp'), quality=86, method=6)
    print('sun', [round(float(v), 3) for v in (np.cos(lat) * np.cos(lon), np.sin(lat), np.cos(lat) * np.sin(lon))])

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    with ThreadPoolExecutor(8) as ex: done = list(ex.map(layer, LAYERS))
    color, normal = Image.new('RGB', (512, 512 * len(done))), Image.new('RGB', (256, 256 * len(done)))
    for i, (c, n) in enumerate(done): color.paste(c, (0, 512 * i)); normal.paste(n, (0, 256 * i))
    color.save(os.path.join(OUT, 'layers.webp'), quality=84, method=6); normal.save(os.path.join(OUT, 'layers-n.webp'), quality=88, method=6)
    sky()
    print({f: os.path.getsize(os.path.join(OUT, f)) // 1024 for f in os.listdir(OUT)})
