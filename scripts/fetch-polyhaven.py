#!/usr/bin/env python3
"""Poly Haven (CC0) から質感と空を取得して public/tex/ に webp で出力する（再現用）。
使い方: python3 -I scripts/fetch-polyhaven.py   （ネットワークと numpy / Pillow が必要。出力は git に含める）
出典は docs/THIRD_PARTY.md。ダウンロードは curl（Python 標準の urllib は dl.polyhaven.org に 403 される）"""
import json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'tex')
CACHE = os.environ.get('PH_CACHE') or tempfile.mkdtemp(prefix='ph-')
# name(ゲーム内の名前): Poly Haven の ID
SETS = {'ground': 'concrete_floor_01', 'concrete': 'asphalt_04', 'panel': 'concrete_wall_008', 'brick': 'brick_wall_001',
        'plaster': 'damaged_plaster', 'rust': 'rusty_metal_02', 'planks': 'weathered_planks', 'tin': 'corrugated_iron_02'}
SKY_ID, SIZE = 'belfast_sunset_puresky', 512

def sh(*a): return subprocess.run(a, capture_output=True, check=True).stdout
def fetch(url, name):
    p = os.path.join(CACHE, name)
    if not os.path.exists(p): sh('curl', '-s', '-m', '180', '-o', p, url)
    return p
def files(i): return json.loads(sh('curl', '-s', '-m', '30', f'https://api.polyhaven.com/files/{i}'))

def readhdr(path):  # Radiance RGBE (RLE) → float32 RGB
    f = open(path, 'rb')
    while f.readline().strip() != b'': pass
    res = f.readline().split(); h, w = int(res[1]), int(res[3]); out = np.zeros((h, w, 4), np.uint8)
    for y in range(h):
        a, b, _, _ = f.read(4); assert a == 2 and b == 2
        for ch in range(4):
            x = 0
            while x < w:
                n = f.read(1)[0]
                if n > 128: n -= 128; out[y, x:x + n, ch] = f.read(1)[0]
                else: out[y, x:x + n, ch] = np.frombuffer(f.read(n), np.uint8)
                x += n
    return out[..., :3].astype(np.float32) * np.power(2.0, out[..., 3].astype(np.int32) - 136)[..., None]

def sky():
    d = files(SKY_ID)['hdri']['2k']['hdr']; img = readhdr(fetch(d['url'], f'{SKY_ID}_2k.hdr')); h, w = img.shape[:2]
    lum = img @ np.array([0.2126, 0.7152, 0.0722], np.float32); y, x = np.unravel_index(np.argmax(lum), lum.shape)
    lon, lat = (x / w - 0.5) * 2 * np.pi, (0.5 - y / h) * np.pi  # three の equirect: u=atan(z,x)/2π+0.5, v=asin(y)/π+0.5（画像の上が v=1）
    sun = [float(np.cos(lat) * np.cos(lon)), float(np.sin(lat)), float(np.cos(lat) * np.sin(lon))]
    t = 1 - np.exp(-img * 0.9); t = np.power(np.clip(t, 0, 1), 1 / 2.2)  # 太陽の白飛びを抑える簡易トーンマップ → sRGB
    Image.fromarray((t * 255).astype(np.uint8)).save(os.path.join(OUT, 'sky-sunset.webp'), quality=88, method=6)
    print('sky sunDir', [round(v, 3) for v in sun], 'peak', float(lum.max()))

def texset(name, pid):
    d = files(pid)
    for tag, key, q in (('d', 'Diffuse', 82), ('n', 'nor_gl', 86), ('a', 'arm', 82)):
        p = fetch(d[key]['1k']['jpg']['url'], f'{pid}_{tag}.jpg')
        Image.open(p).convert('RGB').resize((SIZE, SIZE), Image.LANCZOS).save(os.path.join(OUT, f'{name}_{tag}.webp'), quality=q, method=6)
    print('set', name, pid)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    if '--sky-only' not in sys.argv:
        for n, i in SETS.items(): texset(n, i)
    sky()
    print('done; total KB', sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) // 1024)
