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
    size = np.array([b['g'].area for b in B])
    wide = shapely.buffer(lines, np.maximum(0.5, np.array([r['w'] for r in use]) / 2 - 0.9), cap_style='flat')
    bi, ri = shapely.STRtree(wide).query(np.array([b['g'] for b in B], object), predicate='intersects')
    g = np.array([B[i]['g'] for i in bi], object)
    run = shapely.length(shapely.intersection(g, lines[ri]))
    long = run > np.minimum(7, 0.35 * np.sqrt(size[bi]))
    on = np.bincount(bi, weights=shapely.area(shapely.intersection(g, wide[ri])), minlength=len(B))
    long |= (on > np.maximum(12, 0.3 * size))[bi]      # 道の片がわにかぶさる物（高架の駅など）
    cut = {i for i in bi[long] if B[i]['y0'] < 3}
    over = defaultdict(list)
    for i, j in zip(bi[long | (run > 0.5)], ri[long | (run > 0.5)]):      # くりぬく建物は、つづきの短い道の所も、ぜんぶあける
        if i in cut:
            over[i].append(j)
    new = []
    for i, hit in over.items():
        b = B[i]
        g = b['g']
        lane = shapely.union_all([LineString(lines[j]).buffer(use[j]['w'] / 2 + BESIDE) for j in hit])
        for p in solid(shapely.make_valid(shapely.difference(g, lane))):
            new.append({**b, 'g': p, 'parts': [], 'low': b['h']})
        if b['h'] > HIGH + 3 and g.area > 160:      # 小さい建物は、道にかかる所をけずるだけ
            new += [{**b, 'g': p, 'y0': HIGH, 'parts': [], 'low': b['h'], 'piece': 1, 'tall': b['h']} for p in solid(shapely.make_valid(shapely.intersection(g, lane)))]
    B[:] = [b for i, b in enumerate(B) if i not in over] + new
    return len(over)
