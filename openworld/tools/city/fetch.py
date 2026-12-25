"""Overture Maps（建物・道・水・緑）と、土地の高さ（Mapzen Terrain Tiles）を、街の範囲だけ取る。python fetch.py <tokyo|newyork>"""
import io
import math
import os
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.fs as pf
import pyarrow.parquet as pq
from PIL import Image

from common import CITY, cache

RELEASE = '2026-12-16.0'
WANT = {
    'buildings/building': ['id', 'geometry', 'height', 'num_floors', 'subtype', 'class', 'roof_shape', 'has_parts', 'is_underground', 'names', 'bbox'],
    'buildings/building_part': ['id', 'building_id', 'geometry', 'height', 'min_height', 'num_floors', 'min_floor', 'roof_shape', 'is_underground', 'bbox'],
    'transportation/segment': ['id', 'geometry', 'subtype', 'class', 'subclass', 'subclass_rules', 'connectors', 'names', 'road_flags', 'rail_flags', 'level_rules', 'width_rules', 'access_restrictions', 'road_surface', 'bbox'],
    'base/water': ['id', 'geometry', 'subtype', 'class', 'names', 'level', 'bbox'],
    'base/land': ['id', 'geometry', 'subtype', 'class', 'names', 'level', 'bbox'],
    'base/land_use': ['id', 'geometry', 'subtype', 'class', 'names', 'level', 'bbox'],
    'base/infrastructure': ['id', 'geometry', 'subtype', 'class', 'names', 'height', 'level', 'bbox'],
}


def overture(name, kind, box):
    out = cache(name, kind.replace('/', '_') + '.parquet')
    if os.path.exists(out):
        return
    fs = pf.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY') or None, tls_ca_file_path=os.environ.get('SSL_CERT_FILE') or None)
    theme, typ = kind.split('/')
    files = [f.path for f in fs.get_file_info(pf.FileSelector(f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={typ}/')) if f.path.endswith('.parquet')]
    x0, y0, x1, y1 = box

    def scan(path):
        f = pq.ParquetFile(fs.open_input_file(path))
        m = f.metadata
        at = {m.schema.column(i).path: i for i in range(m.num_columns)}
        parts = []
        for g in range(m.num_row_groups):
            s = lambda c: m.row_group(g).column(at['bbox.' + c]).statistics
            if s('xmin').min <= x1 and s('xmax').max >= x0 and s('ymin').min <= y1 and s('ymax').max >= y0:
                t = f.read_row_group(g, columns=WANT[kind])
                b = t['bbox'].combine_chunks()
                keep = pc.and_(pc.and_(pc.less(b.field('xmin'), x1), pc.greater(b.field('xmax'), x0)), pc.and_(pc.less(b.field('ymin'), y1), pc.greater(b.field('ymax'), y0)))
                parts.append(t.filter(keep).drop_columns(['bbox']))
        return parts

    with ThreadPoolExecutor(16) as ex:
        tables = [t for p in ex.map(scan, files) for t in p]
    t = pa.concat_tables(tables)
    pq.write_table(t, out)
    print(name, kind, t.num_rows, flush=True)


def terrain(name, box, z=14):
    """土地の高さ。zoom 14 の絵（1 点およそ 7 m）をつないで、緯度経度の表にする"""
    out = cache(name, 'terrain.npz')
    if os.path.exists(out):
        return
    n = 2 ** z
    tx = lambda lon: (lon + 180) / 360 * n
    ty = lambda lat: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    x0, y0, x1, y1 = box
    a, b, c, d = int(tx(x0 - 0.01)), int(ty(y1 + 0.01)), int(tx(x1 + 0.01)), int(ty(y0 - 0.01))

    def tile(p):
        u = f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{p[0]}/{p[1]}.png'
        im = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(u, timeout=40).read())).convert('RGB'), float)
        return p, im[..., 0] * 256 + im[..., 1] + im[..., 2] / 256 - 32768

    H = np.zeros(((d - b + 1) * 256, (c - a + 1) * 256), np.float32)
    with ThreadPoolExecutor(12) as ex:
        for (i, j), h in ex.map(tile, [(i, j) for i in range(a, c + 1) for j in range(b, d + 1)]):
            H[(j - b) * 256:(j - b + 1) * 256, (i - a) * 256:(i - a + 1) * 256] = h
    np.savez_compressed(out, h=H, x=a * 256, y=b * 256, n=n * 256)
    print(name, '土地の高さ', H.shape, float(H.min()), float(H.max()), flush=True)


if __name__ == '__main__':
    for city in sys.argv[1:] or CITY:
        w, s, e, n = CITY[city]['box']
        b = (w - 0.004, s - 0.004, e + 0.004, n + 0.004)
        for k in WANT:
            overture(city, k, b)
        terrain(city, b)
