"""道ばたの物: 本物の場所が分かる物（木・街灯・信号・自販機など）と、足りない街灯・森の木"""
import math

import numpy as np
import shapely

from shapes import plane, table

KIND = {'tree': 1, 'lamp': 2, 'signal': 3, 'vend': 4, 'busstop': 5, 'bench': 6, 'hydrant': 7, 'post': 8, 'pole': 9, 'bin': 10, 'bike': 11, 'bollard': 12, 'wood': 13, 'subway': 14}
INFRA = {'street_lamp': 'lamp', 'traffic_signals': 'signal', 'vending_machine': 'vend', 'bus_stop': 'busstop', 'bench': 'bench', 'fire_hydrant': 'hydrant', 'post_box': 'post', 'power_pole': 'pole', 'waste_basket': 'bin', 'bicycle_parking': 'bike', 'bollard': 'bollard', 'subway_station_entrance': 'subway', 'subway_entrance': 'subway'}
rnd = lambda i, j, s: (math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453) % 1


def turn(px, pz, roads, tree):
    """いちばん近い道の方を向く角度（0 = +z、π/2 = +x）と、道までの距離"""
    p = shapely.Point(px, pz)
    k = tree.nearest(p)
    q = shapely.ops.nearest_points(roads[k], p)[0]
    return math.atan2(q.x - px, q.y - pz), p.distance(q), k


def things(city, P, ground, houses, edges):
    x0, z0, x1, z1 = P.bounds
    built = shapely.STRtree(houses)
    inside = lambda x, z, m=0.0: len(built.query(shapely.Point(x, z), predicate='dwithin', distance=m)) > 0 if m else len(built.query(shapely.Point(x, z), predicate='within')) > 0
    out = []
    lines = np.array([shapely.LineString(e['pts']) for e in edges if not e['up']], object)
    wide = [e['w'] for e in edges if not e['up']]
    rt = shapely.STRtree(lines)
    road = ground['road']
    paved = shapely.STRtree(road)
    on_road = lambda x, z: len(paved.query(shapely.Point(x, z), predicate='within')) > 0
    for kind, cols in (('base_land', {'tree': 'tree'}), ('base_infrastructure', INFRA)):
        t = table(city, kind, ['geometry', 'class', 'level'])
        ok = [i for i, c in enumerate(t['class']) if c in cols and (t['level'][i] or 0) == 0]
        for i, g in zip(ok, plane([t['geometry'][i] for i in ok], P)):
            if g.geom_type != 'Point' or not (x0 < g.x < x1 and z0 < g.y < z1):
                continue
            k, x, z = cols[t['class'][i]], g.x, g.y
            if k != 'signal' and inside(x, z):
                continue
            yaw, d, e = turn(x, z, lines, rt)
            if k != 'signal' and on_road(x, z):      # 車道の上の物は、道の外へずらす
                q = shapely.ops.nearest_points(lines[e], g)[0]
                n = math.hypot(x - q.x, z - q.y) or 1
                w = wide[e] / 2 + 0.8
                x, z = q.x + (x - q.x) / n * w, q.y + (z - q.y) / n * w
                if n < 0.2 or inside(x, z) or on_road(x, z):
                    continue
            out.append([KIND[k], x, z, yaw, 0])
    # 街灯: 本物の点が無い道には、28 m ごとに置く
    have = [o[1:3] for o in out if o[0] == KIND['lamp']]
    grid = {}
    for x, z in have:
        grid.setdefault((int(x // 26), int(z // 26)), []).append((x, z))
    close = lambda x, z, m: any(math.hypot(x - a, z - b) < m for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b in grid.get((int(x // 26) + i, int(z // 26) + j), ()))
    for e in edges:
        if e['up'] or e['cls'] in ('service', 'motorway') or e['w'] < 4.4:
            continue
        L, step = shapely.LineString(e['pts']), 34 if e['w'] < 7 else 29
        n = int(L.length // step)
        for i in range(n):
            d = (i + 0.5) * L.length / n
            p, q = L.interpolate(d), L.interpolate(min(L.length, d + 0.5))
            ux, uz = q.x - p.x, q.y - p.y
            m = math.hypot(ux, uz) or 1
            for s in ((1, -1) if e['w'] > 13 else (1 if i % 2 else -1,)):
                x, z = p.x + uz / m * s * (e['w'] / 2 + 0.55), p.y - ux / m * s * (e['w'] / 2 + 0.55)
                if close(x, z, 21) or inside(x, z, 0.25) or on_road(x, z):
                    continue
                grid.setdefault((int(x // 26), int(z // 26)), []).append((x, z))
                out.append([KIND['lamp'], x, z, math.atan2(p.x - x, p.y - z), 1 if e['w'] > 11 else 0])
    # 森と公園の木
    for name, gap, k in (('wood', 8.5, 'wood'), ('grass', 21, 'tree')):
        for g in ground[name]:
            a, b, c, d = g.bounds
            pts = [((i + 0.15 + 0.7 * rnd(i, j, 1)) * gap, (j + 0.15 + 0.7 * rnd(i, j, 2)) * gap) for i in range(int(a // gap), int(c // gap) + 1) for j in range(int(b // gap), int(d // gap) + 1)]
            if not pts:
                continue
            q = shapely.points(np.array(pts))
            shapely.prepare(g)
            for (x, z), ok in zip(pts, shapely.contains(g, q)):
                if ok and not inside(x, z, 2.0):
                    out.append([KIND[k], x, z, rnd(x, z, 3) * 6.28, 0])
    return out
