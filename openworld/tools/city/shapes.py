"""形の下ごしらえ: 表を読んで街の座標にする・面をまとめる・区画で切る"""
import numpy as np
import pyarrow.parquet as pq
import shapely
from shapely.geometry import MultiPolygon, Polygon, box

from common import cache


def table(city, kind, cols=None):
    return pq.read_table(cache(city, kind + '.parquet'), columns=cols).to_pydict()


def plane(geoms, P):
    """緯度経度の形 → 街の座標"""
    g = shapely.from_wkb(geoms) if len(geoms) and isinstance(geoms[0], (bytes, bytearray)) else np.asarray(geoms, object)
    return shapely.transform(g, lambda a: np.column_stack([(a[:, 0] - P.lon) * P.kx, (P.lat - a[:, 1]) * P.kz]))


def polys(g):
    """面だけを取り出す"""
    if g is None or g.is_empty:
        return []
    if g.geom_type == 'Polygon':
        return [g]
    if g.geom_type in ('MultiPolygon', 'GeometryCollection'):
        return [q for p in g.geoms for q in polys(p)]
    return []


def solid(rings, least=0.4):
    """点の列（外側）→ 正しい面の一覧"""
    out = []
    for r in rings:
        if len(r) < 3:
            continue
        p = Polygon(r)
        if not p.is_valid:
            p = shapely.make_valid(p)
        out += [q for q in polys(p) if q.area > least]
    return out


def clean(g):
    """線や点を捨てて、正しい面だけにする"""
    if g.geom_type in ('Polygon', 'MultiPolygon') and g.is_valid:
        return g
    return MultiPolygon(polys(shapely.make_valid(g)))


def minus(a, b, grid=0.03):
    a, b = clean(a), clean(b)
    return a if a.is_empty or b.is_empty else clean(shapely.difference(a, b, grid_size=grid))


def union(ps, grid=0.05):
    ps = [q for p in ps if p is not None and not p.is_empty for q in polys(p)]
    if not ps:
        return MultiPolygon()
    return shapely.union_all(np.array(ps, object), grid_size=grid)


def cut(p, a, b, c, d):
    try:
        return clean(shapely.clip_by_rect(p, a, b, c, d))
    except shapely.errors.GEOSException:      # まれに、つぶれた輪ができて失敗する。その時は、ていねいに切る
        return clean(shapely.intersection(clean(shapely.set_precision(p, 0.01)), box(a, b, c, d)))


def tiles(ps, w, d, bounds):
    """面の一覧を w × d のマスごとに分ける → { (i, j): [面, …] }"""
    out = {}
    x0, z0, x1, z1 = bounds
    for p in ps:
        a, b, c, e = p.bounds
        for i in range(int(np.floor(max(a, x0) / w)), int(np.ceil(min(c, x1) / w))):
            row = p if a >= i * w and c <= (i + 1) * w else cut(p, i * w, b - 1, (i + 1) * w, e + 1)
            if row.is_empty:
                continue
            for j in range(int(np.floor(max(b, z0) / d)), int(np.ceil(min(e, z1) / d))):
                q = cut(row, i * w, j * d, (i + 1) * w, (j + 1) * d)
                k = [r for r in polys(q) if r.area > 0.05]
                if k:
                    out.setdefault((i, j), []).extend(k)
    return out
