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
import lines as tracks
import mapimg
import net
import pack
import roads
import things
import tunnels
from common import CELL, CELL_D, CELL_W, CHUNK_D, CHUNK_W, CITY, OUT, Plane
from shapes import plane, table
from terrain import Terrain

SCRAMBLE = {'tokyo': [(139.70045, 35.65945)], 'newyork': []}      # どちらへも渡れる交差点
COVER = {'water': 0, 'grass': 1, 'court': 1, 'gravel': 1, 'sand': 1, 'wood': 2}
T0 = time.time()
log = lambda *a: print(f'[{time.time() - T0:5.0f}s]', *a, flush=True)


def save(d, name, data):
    with open(os.path.join(d, name), 'wb') as f:
        f.write(data)
    return len(data)


def raised(edges):
    """高架の道の点を、高さの決まった点に入れかえる"""
    for e in edges:
        if e['up'] and all('pts' in r for r, _ in e['parts']):
            pts, z = [], []
            for r, fwd in e['parts']:
                p, q = r['pts'] if fwd else r['pts'][::-1], r['z'] if fwd else r['z'][::-1]
                pts += [tuple(v) for v in p][1 if pts else 0:]
                z += list(q)[1 if z else 0:]
            e['pts'], e['z'] = pts, z
    return edges


def main(city):
    P = Plane(city)
    out = os.path.join(OUT, city)
    os.makedirs(out, exist_ok=True)
    x0, z0, x1, z1 = P.bounds
    log(city, 'はんい', P.bounds)
    B = (houses.tokyo if city == 'tokyo' else houses.newyork)(P, P.bounds)
    R = roads.pieces(city, P)
    cars = roads.widths(R, city)
    log('道の上の建物をくりぬいた', tunnels.open_roads(B, R))
    solidb = [b['g'] for b in B if b['y0'] < 3]
    log('建物', len(B), '段のある', sum(bool(b['parts']) for b in B), '高さ最大', max(b['h'] for b in B))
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
    E = raised(roads.network(cars))
    log('高架', len(ups), 'いちばん高い', round(max(float(max(r['z'])) for r in ups)), 'つながり', len(E))
    t = table(city, 'base_infrastructure', ['geometry', 'class', 'names'])
    spots = [(c, (n or {}).get('primary'), g) for g, c, n in zip(plane(t['geometry'], P), t['class'], t['names'])]
    sig = [g for c, _, g in spots if c == 'traffic_signals' and g.geom_type == 'Point']
    town = [r for r in R if r['kind'] == 'road' and r['cls'] == 'pedestrian' and not r['up']]
    for r in town:
        r['w'] = 5.0
    N = net.inside(raised(roads.network([r for r in cars if r['cls'] != 'service'] + town)), P.bounds)      # 車と人の道（駐車場などの道は入れない）
    ends = {k: p for e in N for k, p in ((e['a'], e['pts'][0]), (e['b'], e['pts'][-1]))}
    count = defaultdict(int)
    for e in N:
        if e['cls'] != 'pedestrian':
            count[e['a']] += 1
            count[e['b']] += 1
    tree = shapely.STRtree(sig)
    signals = {k for k, p in ends.items() if count[k] > 2 and len(tree.query(shapely.Point(p[:2]), predicate='dwithin', distance=19))}
    big = {k for e in N if roads.RANK.get(e['cls'], 0) > 2 for k in (e['a'], e['b']) if count[k] > 2}      # 広い交差点は、信号が 19 m より遠い所にある: 信号ごとに、いちばん近い大きな交差点も入れる
    keys = sorted(big, key=str)
    near = shapely.STRtree([shapely.Point(ends[k][:2]) for k in keys])
    signals |= {keys[j] for j in near.query_nearest(sig, max_distance=38, all_matches=False)[1]}
    zebra = np.array([r['line'] for r in R if r['kind'] == 'road' and r['sub'] == 'crosswalk' and not r['up'] and not r['down'] and 2.5 < r['line'].length < 60], object)
    log('幅を測れた道', net.measure(N, G['road']))
    made = net.ends(N, signals, zebra)
    node, groups, big = net.joints(N, signals, [P.to(*q) for q in SCRAMBLE[city]])
    net.beside(N, G['walk'] + G['plaza'], solidb)
    lines = roads.paint(N, list(zebra) + made, city)
    log('信号の交差点', groups, '路面の線', len(lines), '横断歩道', len(zebra), '作った', len(made), 'つながり', len(N))
    T, stops = tracks.make(city, R, H.high, P.bounds, spots)
    log('電車の線路', len(T), 'km', round(sum(float(np.hypot(*np.diff(p[:, :2], axis=0).T).sum()) for _, p in T) / 1000), '駅', sum(bool(q[3]) for q in stops))
    save(out, 'rail.bin', tracks.pack(city, T, stops))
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
    flat = [r for r in R if 'rise' in r]
    for r, high in [(r, 1) for r in ups] + [(r, 0) for r in flat]:
        kind = 'rail' if r['kind'] == 'rail' else 'road' if r['cls'] in roads.ROAD else 'foot'
        w = 3.9 if kind == 'rail' else r.get('w', 0) + 1 if kind == 'road' else 3
        rank = high * (1 + min(3, roads.RANK.get(r['cls'], 0) // 2)) if kind == 'road' else high
        p = np.column_stack([r['pts'], r['z']])
        for n, (a, b) in enumerate(zip(p, p[1:])):
            m = (a + b) / 2
            if ok(m[0], m[1]):
                C[at(m[0], m[1])]['d'].append((kind, w, max(rank, int(not high and max(r['rise'][n:n + 2]) > 0.5)), [a, b]))      # 0.5 m より上がった線路は、土手や高架にする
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
    g = save(out, 'graph.bin', net.pack(N, node, groups, big))
    m = mapimg.draw(out, P.bounds, G, B, [e for e in E if e['cls'] != 'service' or e['w'] > 4], ups)
    info = dict(v=1, bounds=P.bounds, at=[P.lon, P.lat], k=[round(P.kx, 3), round(P.kz, 3)], relief=dict(a0=H.a0, b0=H.b0, na=H.na, nb=H.nb), cover=dict(n0=n0, t0=t0, nn=nn, nt=nt), sky=len(sky), map=m, houses=len(B), cells=sorted(cells))
    save(out, 'index.json', json.dumps(info, separators=(',', ':')).encode())
    log('遠景', n, '高さ', r, '広さの割合', v, 'つながり', g, '地図', m, '全部で', round(sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) / 1e6, 2), 'MB')


if __name__ == '__main__':
    for c in sys.argv[1:] or CITY:
        main(c)
