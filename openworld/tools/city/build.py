"""街 1 つ分のデータを作って external/nightfall-html/release/city/<街>/ に書き出す。python build.py <tokyo|newyork>"""
import gzip
import json
import math
import os
import pickle
import sys
import time
from collections import defaultdict

import numpy as np
import shapely

import ground
import houses
import mapimg
import pack
import roads
import things
from common import CELL, CELL_D, CELL_W, CHUNK_D, CHUNK_W, CITY, OUT, Plane
from shapes import plane, table
from terrain import Terrain

COVER = {'water': 0, 'grass': 1, 'court': 1, 'gravel': 1, 'sand': 1, 'wood': 2}
T0 = time.time()
log = lambda *a: print(f'[{time.time() - T0:5.0f}s]', *a, flush=True)


def save(d, name, data):
    with open(os.path.join(d, name), 'wb') as f:
        f.write(data)
    return len(data)


def graph(edges, signals, P):
    """車の道のつながり（段階 2 の車・道案内で使う）。1 行ずつの JSON を gzip"""
    ids, nodes, names, E = {}, [], {'': 0}, []
    for e in edges:
        for k, p in ((e['a'], e['pts'][0]), (e['b'], e['pts'][-1])):
            if k not in ids:
                ids[k] = len(nodes)
                nodes += [round(p[0] * 4), round(p[1] * 4), 1 if k in signals else 0]
        n = names.setdefault(e['name'], len(names))
        flat, x, z = [], 0, 0
        for p in e['pts']:
            a, b = round(p[0] * 4), round(p[1] * 4)
            flat += [a - x, b - z]
            x, z = a, b
        rise = [round(v * 10) for v in e['z']] if e.get('z') is not None else 0
        E.append([ids[e['a']], ids[e['b']], roads.RANK[e['cls']], e['way'], round(e['w'] * 10), 1 if e['link'] else 0, n, flat, rise])
    return dict(nodes=nodes, names=list(names), edges=E)


def main(city):
    P = Plane(city)
    out = os.path.join(OUT, city)
    os.makedirs(out, exist_ok=True)
    x0, z0, x1, z1 = P.bounds
    log(city, 'はんい', P.bounds)
    B = (houses.tokyo if city == 'tokyo' else houses.newyork)(P, P.bounds)
    solidb = [b['g'] for b in B if b['y0'] < 3]
    log('建物', len(B), '段のある', sum(bool(b['parts']) for b in B), '高さ最大', max(b['h'] for b in B))
    R = roads.pieces(city, P)
    cars = roads.widths(R, city)
    log('道と線路', len(R))
    keep = os.environ.get('CITY_KEEP')      # 作り直しを早くする時だけ: 地面の計算を、このフォルダに取っておく
    f = keep and os.path.join(keep, city + '_ground.pkl')
    if f and os.path.exists(f):
        GC, G = pickle.load(open(f, 'rb'))
    else:
        GC, G = ground.layers(city, P, cars, [r for r in R if r['kind'] == 'rail'], solidb)
        if f:
            pickle.dump((GC, G), open(f, 'wb'))
    log('地面 [km²]', {k: round(sum(p.area for p in v) / 1e6, 2) for k, v in G.items()})
    H = Terrain(city, P)
    sea = [g for g in shapely.get_parts(shapely.union_all(G['water'], grid_size=0.02)) if g.geom_type == 'Polygon']      # G は区画ごとに切ってあるので、つなげる
    log('水の面', len(sea), 'いちばん広い [km²]', round(max(g.area for g in sea) / 1e6, 1))
    H.settle(sea)
    ups = roads.heights(R, H.high, sea)
    log('橋の塔', houses.towers(B, ups, H.high, sea))
    E = roads.network(cars)
    for e in E:
        if e['up']:
            pts, z = [], []
            for r, fwd in e['parts']:
                p, q = r['pts'] if fwd else r['pts'][::-1], r['z'] if fwd else r['z'][::-1]
                pts += [tuple(v) for v in p][1 if pts else 0:]
                z += list(q)[1 if z else 0:]
            e['pts'], e['z'] = pts, z
    log('高架', len(ups), 'いちばん高い', round(max(float(max(r['z'])) for r in ups)), 'つながり', len(E))
    t = table(city, 'base_infrastructure', ['geometry', 'class'])
    sig = [g for g, c in zip(plane(t['geometry'], P), t['class']) if c == 'traffic_signals' and g.geom_type == 'Point']
    ends = {k: p for e in E for k, p in ((e['a'], e['pts'][0]), (e['b'], e['pts'][-1]))}
    count = defaultdict(int)
    for e in E:
        if e['cls'] != 'service':
            count[e['a']] += 1
            count[e['b']] += 1
    tree = shapely.STRtree(sig)
    signals = {k for k, p in ends.items() if count[k] > 2 and len(tree.query(shapely.Point(p), predicate='dwithin', distance=19))}
    zebra = [r['line'] for r in R if r['kind'] == 'road' and r['sub'] == 'crosswalk' and not r['up'] and not r['down'] and 2.5 < r['line'].length < 60]
    lines = roads.paint(E, signals, np.array(zebra, object), city)
    log('信号の交差点', len(signals), '路面の線', len(lines), '横断歩道', len(zebra))
    houses.fronts(B, G['road'], G['walk'])
    S = things.things(city, P, G, solidb, E)
    log('道ばたの物', len(S))

    C = defaultdict(lambda: dict(g=[], b=[], p=[], d=[], t=[]))
    at = lambda x, z: (math.floor(x / CHUNK_W), math.floor(z / CHUNK_D))
    ok = lambda x, z: x0 < x < x1 and z0 < z < z1
    for c, g in GC.items():
        C[c]['g'] = g
    for b in B:
        c = b['g'].centroid
        C[at(c.x, c.y)]['b'].append(b)
    for k, w, pts in lines:      # 長い線は区画くらいの長さに切る
        g = shapely.LineString(pts)
        n = 1 if k in ('zebra', 'stop') else max(1, math.ceil(g.length / 40))
        for i in range(n):
            q = g if n == 1 else shapely.ops.substring(g, i / n, (i + 1) / n, normalized=True)
            m = q.interpolate(0.5, normalized=True)
            if ok(m.x, m.y) and q.geom_type == 'LineString':
                C[at(m.x, m.y)]['p'].append((k, w, list(q.coords)))
    flat = [dict(r, pts=np.array(shapely.segmentize(r['line'], 24).coords)) for r in R if r['kind'] == 'rail' and not r['up'] and not r['down'] and not r['dead']]
    for r in flat:
        r['z'] = np.array([H.high(*p) for p in r['pts']])
    for r, high in [(r, 1) for r in ups] + [(r, 0) for r in flat]:
        kind = 'rail' if r['kind'] == 'rail' else 'road' if r['cls'] in roads.ROAD else 'foot'
        w = 3.9 if kind == 'rail' else r.get('w', 0) + 1 if kind == 'road' else 3
        rank = high * (1 + min(3, roads.RANK.get(r['cls'], 0) // 2)) if kind == 'road' else high
        p = np.column_stack([r['pts'], r['z']])
        for a, b in zip(p, p[1:]):
            m = (a + b) / 2
            if ok(m[0], m[1]):
                C[at(m[0], m[1])]['d'].append((kind, w, rank, [a, b]))
    for s in S:
        if ok(s[1], s[2]):
            C[at(s[1], s[2])]['t'].append(s)
    cells, total = {}, 0
    for i in range(round(x0 / CELL_W), round(x1 / CELL_W)):
        for j in range(round(z0 / CELL_D), round(z1 / CELL_D)):
            if any((i * CELL + a, j * CELL + b) in C for a in range(CELL) for b in range(CELL)):
                data = pack.cell(i, j, lambda n, t: C.get((n, t)))
                if len(data) > 60:
                    cells[f'{i},{j}'] = save(out, f'{i}_{j}.bin', data)
    log('マス', len(cells), 'MB', round(sum(cells.values()) / 1e6, 2), 'いちばん大きい', max(cells.values()))

    sky = []
    for b in B:
        if b['h'] - b['y0'] < 3 or b['g'].area < 60:
            continue
        x, z, w, d, yaw = houses.bearing(b['g'])
        sky.append((b['h'] ** 1.15 * math.sqrt(b['g'].area), x, z, w * min(1, b['g'].area / (w * d) * 1.06), d, b['h'], yaw, b['use']))
    sky.sort(reverse=True)
    sky = sky[:42000]
    a = np.array([[round(s[1] * 2), round(s[2] * 2), round(s[3] * 10), round(s[4] * 10), round(s[5] * 10), round((s[6] % math.pi) / math.pi * 1000), s[7]] for s in sky])
    # 区画ごとの広さの割合 [水, 芝生と運動場, 森, 建物]（遠くの景色用）
    n0, t0, nn, nt = round(x0 / CHUNK_W), round(z0 / CHUNK_D), round((x1 - x0) / CHUNK_W), round((z1 - z0) / CHUNK_D)
    cover = np.zeros((4, nt, nn))
    for (n, t), c in C.items():
        if 0 <= n - n0 < nn and 0 <= t - t0 < nt:
            for k, p in c['g']:
                if k in COVER:
                    cover[COVER[k], t - t0, n - n0] += p.area
            cover[3, t - t0, n - n0] = sum(b['g'].area for b in c['b'])
    v = save(out, 'cover.bin', gzip.compress(np.minimum(255, cover / (CHUNK_W * CHUNK_D) * 255).astype('u1').tobytes(), 9, mtime=0))
    n = save(out, 'skyline.bin', gzip.compress(a.astype('<i2').T.tobytes(), 9, mtime=0))
    r = save(out, 'relief.bin', gzip.compress(np.diff(np.round(H.h * 10).astype('<i2'), axis=1, prepend=0).astype('<i2').tobytes(), 9, mtime=0))
    g = save(out, 'graph.bin', gzip.compress(json.dumps(graph(E, signals, P), ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))
    m = mapimg.draw(out, P.bounds, G, B, [e for e in E if e['cls'] != 'service' or e['w'] > 4], ups)
    info = dict(v=1, bounds=P.bounds, at=[P.lon, P.lat], k=[round(P.kx, 3), round(P.kz, 3)], relief=dict(a0=H.a0, b0=H.b0, na=H.na, nb=H.nb), cover=dict(n0=n0, t0=t0, nn=nn, nt=nt), sky=len(sky), map=m, houses=len(B), cells=sorted(cells))
    save(out, 'index.json', json.dumps(info, separators=(',', ':')).encode())
    log('遠景', n, '高さ', r, '広さの割合', v, 'つながり', g, '地図', m, '全部で', round(sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) / 1e6, 2), 'MB')


if __name__ == '__main__':
    for c in sys.argv[1:] or CITY:
        main(c)
