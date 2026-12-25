"""地面の色分け: 水・車道・歩道・線路・公園・森・運動場・広場。上の物が、下の物を切り取る。
街まるごとだと重いので、マス（480 × 520 m）ごとに、4 つ同時に計算する"""
import glob
import json
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import shapely
from shapely.geometry import box

from common import CELL, CELL_D, CELL_W, CHUNK_D, CHUNK_W, cache
from shapes import clean, cut, minus, plane, polys, solid, table, tiles, union

GRASS = {'grass', 'park', 'garden', 'recreation_ground', 'dog_park', 'village_green', 'golf_course', 'fairway', 'green', 'tee', 'rough', 'grassland', 'nature_reserve', 'greenfield', 'meadow', 'flowerbed', 'greenery', 'allotments'}
KIND = {'water': 1, 'road': 2, 'walk': 3, 'rail': 4, 'court': 5, 'grass': 6, 'wood': 7, 'plaza': 8, 'gravel': 9, 'sand': 10, 'lot': 11}


def soft(g, m):
    return shapely.simplify(shapely.buffer(shapely.buffer(g, m, join_style='mitre'), -m, join_style='mitre'), 0.12)


class Bag:
    """形の束。四角にかかる物だけを、すぐ取り出せる"""

    def __init__(self, items):
        self.a = np.array(list(items) or [box(1e9, 1e9, 1e9 + 1, 1e9 + 1)], object)
        self.tree = shapely.STRtree(self.a)

    def at(self, f):
        return [self.a[k] for k in self.tree.query(f)]


W = {}      # 材料（子の作業にも、そのまま見える）


def prepare(city, P, roads, rails, houses):
    frame = box(*P.bounds)
    want = {}

    def take(kind, name, test):
        t = table(city, kind, ['geometry', 'subtype', 'class', 'level'])
        ok = [i for i in range(len(t['class'])) if test(t['subtype'][i], t['class'][i]) and (t['level'][i] or 0) >= 0]
        for q in shapely.make_valid(plane([t['geometry'][i] for i in ok], P)):
            if q.intersects(frame):
                for p in polys(q.intersection(frame) if q.area > 4e5 else q):
                    if p.area > 6:
                        want.setdefault(name, []).extend(x for v in tiles([p], CELL_W * 2, CELL_D * 2, P.bounds).values() for x in v) if p.area > 2e5 else want.setdefault(name, []).append(p)

    take('base_water', 'water', lambda s, c: s in ('ocean', 'river', 'canal', 'water', 'pond', 'lake', 'reservoir') and c not in ('wastewater', 'fairway', 'basin') or c == 'swimming_pool')
    take('base_land', 'wood', lambda s, c: c in ('forest', 'wood', 'scrub', 'shrubbery'))
    take('base_land', 'grass', lambda s, c: c in GRASS)
    take('base_land', 'sand', lambda s, c: c in ('beach', 'sand'))
    take('base_land_use', 'grass', lambda s, c: c in GRASS)
    take('base_land_use', 'gravel', lambda s, c: c in ('cemetery', 'grave_yard', 'railway'))
    take('base_land_use', 'court', lambda s, c: c in ('pitch', 'track', 'playground', 'schoolyard'))
    take('base_land_use', 'plaza', lambda s, c: c in ('pedestrian', 'plaza'))
    W.clear()
    W.update({k: Bag(v) for k, v in want.items()}, city=city, bounds=P.bounds, houses=Bag(houses), big=Bag([h for h in houses if h.area > 3000]))
    flat = [r for r in roads if not r['up'] and not r['down'] and not r['inside'] and not r['dead'] and r['line'].intersects(frame)]
    ribbon = lambda rs, more=0: Bag(r['line'].buffer(r['w'] / 2 + (more(r) if callable(more) else more), quad_segs=3) for r in rs)
    main = [r for r in flat if r['cls'] != 'service']
    W['main'], W['lane'] = ribbon(main), ribbon([r for r in flat if r['cls'] == 'service' and (city == 'newyork' or r['sub'] != 'driveway')])
    W['rail'] = Bag(r['line'].buffer(1.9, cap_style='flat') for r in rails if not r['up'] and not r['down'] and not r['dead'] and r['line'].intersects(frame))
    if city == 'tokyo':
        area, side = [], []
        for f in glob.glob(cache('tokyo', 'plateau', 'tran_*.json')):
            for q in json.load(open(f)):
                for name, dst in (('a', area), ('w', side)):
                    dst += [p for p in solid([[P.to(*v) for v in r] for r in q[name]]) if p.intersects(frame)]
        W['area'], W['side'] = Bag(area), Bag(side)
        W['wide'], W['thin'] = ribbon([r for r in main if r['w'] >= 9]), ribbon([r for r in main if r['w'] < 9])
        W['mid'] = [r['line'].interpolate(0.5, normalized=True) for r in main]
    else:
        W['kerb'] = ribbon(main, lambda r: 0 if r['cls'] == 'motorway' else 5.2 if r['w'] > 15 else 4.2 if r['w'] > 8 else 2.2)


def one(ij):
    """マス 1 つ分 → { 区画: [(種類, 面), …] }"""
    i, j = ij
    f = box(i * CELL_W, j * CELL_D, (i + 1) * CELL_W, (j + 1) * CELL_D)
    m = f.buffer(18, join_style='mitre')
    get = lambda k: union([shapely.intersection(p, m) for p in W[k].at(m)], 0.03) if k in W else box(0, 0, 0, 0)
    if W['city'] == 'tokyo':
        whole, side = get('area'), get('side')
        core, thin = get('wide'), get('thin')
        # 広い道なのに歩道の形が無い所は、道の面のふちを歩道にする
        guess = minus(minus(clean(whole.intersection(core.buffer(9))), core.buffer(0.6)), thin)
        walk = union([side, shapely.buffer(shapely.buffer(guess, -0.7), 0.7)], 0.03)
        lane = minus(get('lane'), whole)
        rest = minus(get('main'), whole)
        rest = shapely.buffer(shapely.buffer(rest, -1.3), 1.3)      # 道の面のふちからはみ出した細い所は捨てる
        road = union([minus(whole, walk), rest, lane], 0.03)
        walk = minus(walk, road)
    else:
        road = union([get('main'), get('lane')], 0.03)
        near = union([h.buffer(2.2, join_style='mitre') for h in W['houses'].at(m)], 0.03)
        road = shapely.buffer(shapely.buffer(minus(road, near), -0.8), 0.8)
        walk = minus(get('kerb'), road)
        walk = minus(shapely.buffer(shapely.buffer(walk, 1.6, join_style='mitre'), -1.6, join_style='mitre'), road)
    road, walk = soft(road, 0.05), soft(walk, 0.05)
    water = get('water')
    if W['city'] == 'newyork':      # 桟橋の上の大きな建物は、水に沈めない
        water = minus(water, get('big'))
    road, walk = minus(road, water), minus(walk, water)      # 川をまたぐ道は橋なので、水の上の「地面の道」は消す
    done, out = None, {}
    for k, g in [('road', road), ('walk', walk), ('water', water)] + [(k, get(k)) for k in ('rail', 'court', 'plaza', 'sand', 'wood', 'grass', 'gravel')]:
        g = clean(g)
        if g.is_empty:
            continue
        g = g if done is None else minus(g, done)
        done = g if done is None else union([done, g], 0.03)
        ps = [p for p in polys(clean(shapely.simplify(g, 0.1 if k in ('road', 'walk') else 0.35))) if p.area > 0.6]
        for c, q in tiles(ps, CHUNK_W, CHUNK_D, f.bounds).items():
            out.setdefault(c, []).extend((k, p) for p in q)
    # 水のある区画だけ、残りの地面も形で持つ（ほかの区画は、ゲームの中で 1 枚の板を敷く）
    for c in [c for c, v in out.items() if any(k == 'water' for k, _ in v)]:
        b = box(c[0] * CHUNK_W, c[1] * CHUNK_D, (c[0] + 1) * CHUNK_W, (c[1] + 1) * CHUNK_D)
        rest = shapely.buffer(shapely.buffer(minus(b, done), -0.2), 0.2, join_style='mitre')
        out[c] += [('lot', q) for p in polys(clean(shapely.simplify(rest, 0.3))) if p.area > 1.5 for q in [cut(p, *b.bounds)] for q in polys(q)]
    return out


def layers(city, P, roads, rails, houses):
    """→ ({ 区画: [(種類, 面)] }, { 種類: [面] })"""
    prepare(city, P, roads, rails, houses)
    x0, z0, x1, z1 = P.bounds
    jobs = [(i, j) for i in range(round(x0 / CELL_W), round(x1 / CELL_W)) for j in range(round(z0 / CELL_D), round(z1 / CELL_D))]
    C, K = {}, {k: [] for k in KIND}
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(one, jobs, chunksize=4):
            C.update(r)
            for ps in r.values():
                for k, p in ps:
                    K[k].append(p)
    return C, K
