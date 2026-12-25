"""建物: 足もとの形・高さ・使いみち・段のある屋根"""
import glob
import json
import math

import numpy as np
import shapely
from shapely.geometry import Polygon

from common import cache
from shapes import plane, polys, solid, table

# 使いみち: 0 不明 1 事務所 2 店 3 ホテル 4 一戸建て 5 集合住宅 6 店つき住宅 7 公共・学校・病院 8 倉庫・工場 9 駅・交通 10 寺社・教会 11 小屋 12 橋の塔（y0 = 路面の高さ）
USE_JP = {401: 1, 402: 2, 403: 3, 404: 2, 411: 4, 412: 5, 413: 6, 414: 6, 415: 6, 421: 7, 422: 7, 431: 8, 441: 8, 451: 11, 452: 8, 453: 7, 454: 0, 461: 0}
USE_US = {'office': 1, 'commercial': 1, 'retail': 2, 'supermarket': 2, 'kiosk': 2, 'hotel': 3, 'house': 4, 'detached': 4, 'semidetached_house': 4, 'terrace': 5, 'residential': 5, 'apartments': 5, 'dormitory': 5, 'public': 7, 'civic': 7, 'government': 7, 'school': 7, 'university': 7, 'college': 7, 'hospital': 7, 'library': 7, 'museum': 7, 'warehouse': 8, 'industrial': 8, 'garage': 11, 'garages': 11, 'shed': 11, 'parking': 8, 'train_station': 9, 'transportation': 9, 'church': 10, 'cathedral': 10, 'chapel': 10, 'synagogue': 10, 'mosque': 10, 'temple': 10, 'religious': 10}


def tidy(p, m=0.18):
    q = shapely.simplify(p, m)
    return q if q.is_valid and not q.is_empty and q.geom_type == 'Polygon' else p


def roof(q, P, base):
    """屋根の面（高さつき）→ (いちばん低い屋根の高さ, [[点 [x, z, 高さ]], …])。base = 地面の高さ"""
    tops = []
    for r in q['r']:
        v = [(*P.to(a, b), c - base) for a, b, c in r]
        g = Polygon([p[:2] for p in v])
        if not g.is_valid or g.area < 5:
            continue
        z = [p[2] for p in v]
        tops.append((g, v, min(z), max(z)))
    if len(tops) < 2:
        return None
    total = sum(t[0].area for t in tops)
    flat = [t for t in tops if t[3] - t[2] < 0.7]
    tilt = [t for t in tops if t[3] - t[2] >= 0.7 and t[0].area > 8]
    out, levels = [], []
    for g, v, a, b in sorted(flat, key=lambda t: t[2]):      # 同じ高さの面は 1 つにまとめる
        if levels and b - levels[-1][0] < 0.8:
            levels[-1][1].append(g)
        else:
            levels.append([b, [g]])
    low = min([l[0] for l in levels if sum(g.area for g in l[1]) > total * 0.06] + [t[2] for t in tilt if t[0].area > total * 0.06], default=None)
    if low is None or low < 1.5:
        return None
    for h, gs in levels:
        if h - low < 0.5:
            continue
        for g in polys(shapely.buffer(shapely.union_all([shapely.buffer(g, 0.08, join_style='mitre') for g in gs]), -0.08, join_style='mitre')):
            g = tidy(Polygon(g.exterior), 0.3)
            if g.area > max(6, total * 0.012):
                out.append([[x, z, h] for x, z in list(g.exterior.coords)[:-1]])
    for g, v, a, b in tilt:
        if g.area > max(8, total * 0.012):
            keep = [v[0]]
            for p, n in zip(v[1:], v[2:] + v[:1]):      # まっすぐな所の点は省く
                o = keep[-1]
                if abs((p[0] - o[0]) * (n[1] - o[1]) - (p[1] - o[1]) * (n[0] - o[0])) > 0.25 or abs(p[2] - (o[2] + n[2]) / 2) > 0.4:
                    keep.append(p)
            if len(keep) > 2:
                out.append([list(p) for p in keep])
    return low, sorted(out, key=lambda r: -max(p[2] for p in r))[:26]


def tokyo(P, bounds):
    out, seen = [], set()
    for f in sorted(glob.glob(cache('tokyo', 'plateau', 'bldg_*.json'))):
        for q in json.load(open(f)):
            g = [p for p in solid([[P.to(*v) for v in q['f']]], 6)]
            if not g:
                continue
            g = tidy(Polygon(max(g, key=lambda p: p.area).exterior))
            c = g.centroid
            key = (round(c.x), round(c.y), round(g.area))
            if key in seen or not (bounds[0] < c.x < bounds[2] and bounds[1] < c.y < bounds[3]):
                continue
            seen.add(key)
            h = q['h'] if 1.5 < q['h'] < 700 else q['z'][1] - q['z'][0] if q['z'] else 0
            if h < 1.5:
                h = 3.2 * q['n'] + 1 if q['n'] else 6.5
            up = roof(q, P, q['z'][0]) if q['r'] and q['z'] and h > 7 else None
            out.append(dict(g=g, h=h, y0=0, use=USE_JP.get(q['u'], 0), parts=up[1] if up else [], low=min(h, up[0]) if up else h, name=''))
    return out


def newyork(P, bounds):
    t, k = table('newyork', 'buildings_building'), table('newyork', 'buildings_building_part')
    part, pg = {}, plane(k['geometry'], P)
    for i, b in enumerate(k['building_id']):
        if not k['is_underground'][i]:
            part.setdefault(b, []).append(i)
    out = []
    for i, g in enumerate(plane(t['geometry'], P)):
        c = g.centroid
        if t['is_underground'][i] or not (bounds[0] < c.x < bounds[2] and bounds[1] < c.y < bounds[3]):
            continue
        h = t['height'][i] or (t['num_floors'][i] or 0) * 3.5
        use, name = USE_US.get(t['class'][i] or '', 0), (t['names'][i] or {}).get('primary') or ''
        ps = polys(shapely.make_valid(g))
        if not ps:
            continue
        ps = [p for p in ps if p.area > 8]
        if not h:
            a = g.area
            h = 4 if use == 11 or a < 40 else 11 if a < 400 else 9
        done = False
        if t['has_parts'][i] and t['id'][i] in part:
            for j in part[t['id'][i]]:
                y0, y1 = k['min_height'][j] or (k['min_floor'][j] or 0) * 3.6, k['height'][j] or (k['num_floors'][j] or 0) * 3.6
                if y1 - y0 < 1:
                    continue
                for p in polys(shapely.make_valid(pg[j])):
                    if p.area > 3:
                        done = True
                        out.append(dict(g=tidy(p), h=y1, y0=y0, use=use, parts=[], low=y1, name=name, piece=1, tall=h))
        if not done:
            out += [dict(g=tidy(p), h=h, y0=0, use=use, parts=[], low=h, name=name) for p in ps]
    return out


def fronts(list_, road, walk):
    """建物の、道に面した壁（いちばん長くて近い辺）と、道の近さ 0..3"""
    tree = shapely.STRtree(road)
    for b in list_:
        b['front'], b['near'] = -1, 0
        c = np.array(b['g'].exterior.coords)
        if not shapely.is_ccw(b['g'].exterior):
            c = c[::-1]
        d = c[1:] - c[:-1]
        L = np.hypot(d[:, 0], d[:, 1])
        ok = np.nonzero(L > 2.2)[0]
        if not len(ok):
            continue
        mid = (c[1:] + c[:-1])[ok] / 2
        n = np.column_stack([d[ok, 1], -d[ok, 0]]) / L[ok, None]      # 外向き
        pts = shapely.points(mid + n * 1.2)
        i, dist = tree.query_nearest(pts, max_distance=14, return_distance=True, all_matches=False)
        if not i.shape[1]:
            continue
        s = L[ok][i[0]] / (3 + dist)
        k = int(np.argmax(s))
        b['front'], b['near'] = int(ok[i[0][k]]), 3 if dist[k] < 3 else 2 if dist[k] < 7 else 1


def towers(list_, ups, high, water):
    """つり橋の塔: 車の橋が中を通る、細長くて高い建物を、塔（使いみち 12）にする。道をふさがない形で描くため"""
    roads_, sea = [r for r in ups if r['kind'] == 'road' and r.get('w', 0) > 5], shapely.STRtree([g for g in water if g.area > 20000])
    tree, n = shapely.STRtree([r['line'].buffer(r['w'] / 2) for r in roads_]), 0
    for b in list_:
        if b['h'] < 25 or b['g'].area > 700 or b['parts'] or not len(sea.query(b['g'], predicate='dwithin', distance=90)):
            continue
        c = b['g'].centroid
        z = [r['z'][int(np.argmin(np.hypot(*(r['pts'] - (c.x, c.y)).T)))] - high(c.x, c.y) for r in (roads_[i] for i in tree.query(b['g'], predicate='intersects'))]
        if z and max(z) > 6 and b['h'] - max(z) > 12:
            b['use'], b['y0'], n = 12, round(float(max(z)), 2), n + 1
            print('  塔', b['name'], [round(c.x), round(c.y)], '高さ', round(b['h']), '路面', round(max(z)), '広さ', round(b['g'].area))
    return n


def bearing(g):
    """いちばん合う四角 → (中心 x, z, 幅, 奥行き, 向き)"""
    r = np.array(shapely.minimum_rotated_rectangle(g).exterior.coords) if g.area > 1 else None
    if r is None or len(r) < 5:
        a, b, c, d = g.bounds
        return (a + c) / 2, (b + d) / 2, c - a, d - b, 0.0
    u, v = r[1] - r[0], r[2] - r[1]
    m = (r[0] + r[2]) / 2
    return m[0], m[1], math.hypot(*u), math.hypot(*v), math.atan2(-u[1], u[0])
