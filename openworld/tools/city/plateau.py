"""東京の建物と道の面を、国土交通省 PLATEAU（CityGML）から読む。1 km のマスごとに小さい JSON にして CITY_CACHE に置く。python plateau.py"""
import json
import os
import sys
import urllib.request
import xml.etree.ElementTree as ET
import zlib
from concurrent.futures import ProcessPoolExecutor

from common import CITY, cache

WARDS = ['13101', '13102', '13103', '13104', '13105', '13106', '13107', '13108', '13109', '13110', '13112', '13113', '13114', '13115', '13116', '13118']
API = 'https://api.plateauview.mlit.go.jp/datacatalog/citygml/'


def corner(code):
    """3 次メッシュの番号 → 南西の角（経度・緯度）と大きさ"""
    a, b, c, d, e, f = int(code[:2]), int(code[2:4]), *map(int, code[4:8])
    return b + 100 + d / 8 + f / 80, a / 1.5 + c / 12 + e / 120, 1 / 80, 1 / 120


def stream(url):
    r = urllib.request.urlopen(urllib.request.Request(url, headers={'Accept-Encoding': 'gzip'}), timeout=90)
    z = zlib.decompressobj(31) if r.headers.get('Content-Encoding') == 'gzip' else None

    class Body:
        def read(self, k=-1):
            while True:
                b = r.read(1 << 18)
                o = z.decompress(b) if z and b else b
                if o or not b:
                    return o
    return Body()


tag = lambda e: e.tag.rsplit('}', 1)[-1]


def rings(e):
    """要素の中の多角形（外側だけ）[[lon, lat, z], …]"""
    out = []
    for p in e.iter():
        if tag(p) == 'exterior':
            for q in p.iter():
                if tag(q) == 'posList':
                    v = [float(w) for w in q.text.split()]
                    out.append([[round(v[i + 1], 7), round(v[i], 7), round(v[i + 2], 2)] for i in range(0, len(v) - 3, 3)])
    return out


def houses(url):
    out = []
    for _, e in ET.iterparse(stream(url), ('end',)):
        if tag(e) != 'Building':
            continue
        q = {'h': 0, 'n': 0, 'u': 0, 'f': None, 'z': None, 'r': []}
        for c in e:
            k = tag(c)
            if k == 'measuredHeight':
                q['h'] = float(c.text)
            elif k == 'storeysAboveGround':
                n = int(c.text)
                q['n'] = n if n < 200 else 0
            elif k == 'usage' and not q['u']:
                q['u'] = int(c.text) if c.text.isdigit() else 0
            elif k in ('lod0RoofEdge', 'lod0FootPrint'):
                g = rings(c)
                q['f'] = [p[:2] for p in max(g, key=len)] if g else None
            elif k == 'lod1Solid':
                z = [p[2] for g in rings(c) for p in g]
                q['z'] = [min(z), max(z)] if z else None
            elif k == 'boundedBy' and len(c) and tag(c[0]) == 'RoofSurface':
                q['r'] += rings(c[0])
        if q['f']:
            out.append(q)
        e.clear()
    return out


def roads(url):
    out = []
    for _, e in ET.iterparse(stream(url), ('end',)):
        if tag(e) != 'Road':
            continue
        q = {'a': [], 'w': []}      # a = 道の全体の面、w = そのうちの歩道・島
        for c in e:
            if tag(c) == 'lod1MultiSurface':
                q['a'] += [[p[:2] for p in g] for g in rings(c)]
            elif tag(c) == 'trafficArea' and len(c):
                f = next((x.text for x in c[0] if tag(x) == 'function'), '')
                s = next((x for x in c[0] if tag(x) == 'lod2MultiSurface'), None)
                if f in ('2000', '2010', '2020', '3000', '4000', '6000') and s is not None:
                    q['w'] += [[p[:2] for p in g] for g in rings(s)]
        out.append(q)
        e.clear()
    return out


def job(a):
    kind, code, ward, url = a
    f = cache('tokyo', 'plateau', f'{kind}_{code}_{ward}.json')
    if os.path.exists(f):
        return a[:3], -1
    try:
        d = (houses if kind == 'bldg' else roads)(url)
    except Exception as e:      # あとでもう一度走らせると、足りない分だけ取り直す
        return a[:3], repr(e)[:120]
    with open(f + '.tmp', 'w') as o:
        json.dump(d, o, separators=(',', ':'))
    os.replace(f + '.tmp', f)
    return a[:3], len(d)


if __name__ == '__main__':
    w, s, e, n = CITY['tokyo']['box']
    jobs = []
    for ward in WARDS:
        files = json.load(urllib.request.urlopen(API + ward, timeout=40))['cities'][0]['files']
        for kind in ('bldg', 'tran'):
            for x in files.get(kind, []):
                a, b, dx, dy = corner(x['code'])
                if len(x['code']) == 8 and a < e and a + dx > w and b < n and b + dy > s:
                    jobs.append((kind, x['code'], ward, x['url']))
    print('読むファイル', len(jobs), flush=True)
    bad = 0
    with ProcessPoolExecutor(4) as ex:
        for i, (k, r) in enumerate(ex.map(job, jobs)):
            if isinstance(r, str):
                bad += 1
                print('失敗', k, r, flush=True)
            if i % 40 == 0:
                print(i, k, r, flush=True)
    print('おわり 失敗', bad)
    sys.exit(bad > 0)
