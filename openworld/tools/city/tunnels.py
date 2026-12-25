"""道の上に建っている建物（駅ビル・大きな商業ビルなど）を、道の所だけくりぬく: 上はビルのまま、下は車と人が通れる"""
from collections import defaultdict

import numpy as np
import shapely
from shapely.geometry import LineString

from roads import RANK

HIGH = 5.4          # くりぬく高さ [m]
BESIDE = 2.0        # 車道の横に残す、人の通り道 [m]


def solid(g):
    return [p for p in shapely.get_parts(g) if p.geom_type == 'Polygon' and p.area > 9]


def open_roads(B, R):
    """B = 建物の一覧（書きかえる）、R = 道と線路。戻り値 = くりぬいた数"""
    use = [r for r in R if r['kind'] == 'road' and RANK.get(r['cls'], 0) >= 1 and not r['up'] and not r['down'] and not r['inside'] and not r['dead'] and r['line'].length > 3]
    lines = np.array([r['line'] for r in use], object)
    bi, ri = shapely.STRtree(lines).query(np.array([b['g'] for b in B], object), predicate='intersects')
    size = np.array([b['g'].area for b in B])
    long = shapely.length(shapely.intersection(np.array([B[i]['g'] for i in bi], object), lines[ri])) > np.minimum(7, 0.35 * np.sqrt(size[bi]))
    over = defaultdict(list)
    for i, j in zip(bi[long], ri[long]):
        if B[i]['y0'] < 3:
            over[i].append(j)
    new = []
    for i, hit in over.items():
        b = B[i]
        g = b['g']
        lane = shapely.union_all([LineString(lines[j]).buffer(use[j]['w'] / 2 + BESIDE, cap_style='flat', join_style='mitre', mitre_limit=2) for j in hit])
        for p in solid(shapely.make_valid(shapely.difference(g, lane))):
            new.append({**b, 'g': p, 'parts': [], 'low': b['h']})
        if b['h'] > HIGH + 3 and g.area > 160:      # 小さい建物は、道にかかる所をけずるだけ
            new += [{**b, 'g': p, 'y0': HIGH, 'parts': [], 'low': b['h'], 'piece': 1, 'tall': b['h']} for p in solid(shapely.make_valid(shapely.intersection(g, lane)))]
    B[:] = [b for i, b in enumerate(B) if i not in over] + new
    return len(over)
