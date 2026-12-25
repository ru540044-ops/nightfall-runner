"""車と人の道のつながり: 交差点・信号・止まる線・横断歩道・歩く線。src/world/real/net.js が読む形に詰める（並びを変える時は両方直す）"""
import gzip
import math
from collections import defaultdict

import numpy as np
import shapely
from shapely.geometry import LineString, Point

from roads import RANK, lines

NEAR = 30          # この近さの信号の交差点は、1 つの大きな交差点として、いっしょに変わる
INNER = 48         # 1 つの大きな交差点の中の道（この長さまで）では、止まらない
BESIDE = (3.2, 2.5, 1.9, 1.4, 0.9, 4.2, 5.4, 6.8, 8.4)      # 歩道の、車道のふちからの遠さ [m]

WALL = 0.6         # 歩く線から、建物の壁までのすき間 [m]


def inside(edges, bounds, over=60):
    """街の外の道を捨てる"""
    x0, z0, x1, z1 = bounds
    ok = lambda p: x0 - over < p[0] < x1 + over and z0 - over < p[1] < z1 + over
    return [e for e in edges if ok(e['pts'][0]) or ok(e['pts'][-1])]


def ends(edges, signals, cross):
    """道の両はしの、車が止まる所。e['ends'] = [(交差点からの遠さ, 横断歩道の遠さ か None, 止まる線があるか)] × 2。
    信号があるのに、データに横断歩道が無い所には作る。戻り値 = 作った横断歩道の線"""
    made = []
    arms = defaultdict(list)
    for e in edges:
        if RANK.get(e['cls'], 0):
            arms[e['a']].append(e)
            arms[e['b']].append(e)
    walk = shapely.STRtree(cross) if len(cross) else None
    for e in edges:
        L = LineString(e['pts'])
        e['len'], e['ends'] = L.length, []
        for node, at_end in ((e['a'], 0), (e['b'], 1)):
            other = [o for o in arms[node] if o is not e]
            cut = max((o['w'] / 2 for o in other), default=0) + 1.2 if len(other) > 1 else 0
            z = mid = None
            if walk is not None and other and not e['up']:
                for k in walk.query(L, predicate='intersects'):
                    q = shapely.intersection(L, cross[k])
                    d = L.project(q if q.geom_type == 'Point' else q.centroid)
                    d = L.length - d if at_end else d
                    if d < cut + 16 and d + 2.4 > (z or 0):
                        z, mid = d + 2.4, d
            big = RANK.get(e['cls'], 0)
            if z is None and node in signals and len(other) > 1 and 2 <= big < 7 and not e['up'] and not e['link'] and e['w'] > 3.6 and e['len'] > cut + 14 and not (e['len'] < INNER and e['a'] in signals and e['b'] in signals):
                mid, z = cut + 2.0, cut + 4.4
                p, q = (L.interpolate(L.length - v if at_end else v) for v in (mid, mid + 0.5))
                n = math.hypot(q.x - p.x, q.y - p.y) or 1
                g = -1 if at_end else 1         # 線の向きの左が +
                lx, lz = (q.y - p.y) / n * g, -(q.x - p.x) / n * g
                a, b = e['mid'] + e['w'] / 2, e['mid'] - e['w'] / 2
                made.append(LineString([(p.x + lx * a, p.y + lz * a), (p.x + lx * b, p.y + lz * b)]))
            e['ends'].append((max(cut, z or 0), mid, len(other) > 1 and (z is not None or node in signals)))
    return made


def joints(edges, signals, scramble=()):
    """信号の交差点を、大きな交差点にまとめて、道の向きを 2 つの組に分ける。e['axis'] = [はしの組] × 2、e['inner'] = 中の道"""
    at = {k: p for e in edges for k, p in ((e['a'], e['pts'][0]), (e['b'], e['pts'][-1])) if k in signals}
    keys = list(at)
    up = {k: k for k in keys}

    def top(k):
        while up[k] != k:
            up[k] = up[up[k]]
            k = up[k]
        return k
    for e in edges:
        if e['a'] in up and e['b'] in up and e['len'] < INNER and not e['up'] and RANK.get(e['cls'], 0):
            up[top(e['a'])] = top(e['b'])
    if keys:
        P = [Point(at[k][:2]) for k in keys]
        for i, j in shapely.STRtree(P).query(P, predicate='dwithin', distance=NEAR).T:
            up[top(keys[i])] = top(keys[j])
    ids, node = {}, {}
    for k in keys:
        node[k] = ids.setdefault(top(k), len(ids))
    group = defaultdict(list)
    for e in edges:
        e['inner'] = e['a'] in node and e['b'] in node and node[e['a']] == node[e['b']] and e['len'] < INNER * 1.6
        e['axis'] = [0, 0]
        for i, k in enumerate((e['a'], e['b'])):
            if k in node and not e['inner'] and RANK.get(e['cls'], 0):
                p = e['pts'] if not i else e['pts'][::-1]
                L = LineString([q[:2] for q in p])
                q = L.interpolate(min(L.length, e['ends'][i][0] + 6))
                group[node[k]].append((math.atan2(q.y - p[0][1], q.x - p[0][0]), e, i))
    for g in group.values():
        base = max(g, key=lambda t: (RANK[t[1]['cls']], t[1]['w']))[0]
        for a, e, i in g:
            d = abs((a - base + math.pi / 2) % math.pi - math.pi / 2)
            e['axis'][i] = 1 if d > math.pi / 4 else 0
    big = set()
    for x, z in scramble:
        k = min(keys, key=lambda q: math.hypot(at[q][0] - x, at[q][1] - z))
        big.add(node[k])
    return node, len(ids), big


def samples(use, gap, most):
    """道の上の点 [x, z, 向き x, 向き z] と、その道の番号。交差点の中は避ける"""
    pts, own = [], []
    for i, e in enumerate(use):
        L = LineString([p[:2] for p in e['pts']])
        a, b = (e['ends'][0][0], L.length - e['ends'][1][0]) if 'ends' in e else (min(9, L.length / 3), L.length - min(9, L.length / 3))
        if b - a < 2:
            a, b = L.length * 0.3, L.length * 0.7
        n = max(2, min(most, round((b - a) / gap)))
        for k in range(n):
            s = a + (b - a) * (k + 0.5) / n
            p, q = L.interpolate(max(0, s - 0.6)), L.interpolate(min(L.length, s + 0.6))
            m = math.hypot(q.x - p.x, q.y - p.y) or 1
            pts.append(((p.x + q.x) / 2, (p.y + q.y) / 2, (q.x - p.x) / m, (q.y - p.y) / m))
            own.append(i)
    return np.array(pts), np.array(own)


def hits(tree, pts, d, side):
    """線から side（1 左・-1 右）へ d m の点が、tree の形の中にあるか"""
    x, z = pts[:, 0] + pts[:, 3] * d * side, pts[:, 1] - pts[:, 2] * d * side
    out = np.zeros(len(pts), bool)
    out[np.unique(tree.query(shapely.points(x, z), predicate='within')[0])] = True
    return out


def measure(edges, road, step=0.6, far=12):
    """描いた車道の形から、道の本当の幅を測る。e['w'] = 幅、e['mid'] = まん中のずれ（左が +）"""
    use = [e for e in edges if not e['up'] and RANK.get(e['cls'], 0)]
    for e in edges:
        e['mid'] = 0.0
    pts, own = samples(use, 14, 5)
    T, reach = shapely.STRtree(road), np.zeros((2, len(pts)))
    for k, side in ((0, 1), (1, -1)):
        live = np.arange(len(pts))
        for d in np.arange(step, far, step):
            live = live[hits(T, pts[live], d, side)]
            reach[k, live] = d + step / 2
    n = 0
    order = np.argsort(own, kind='stable')
    cut = np.searchsorted(own[order], np.arange(len(use) + 1))
    for i, e in enumerate(use):
        q = order[cut[i]:cut[i + 1]]
        l, r = np.median(reach[0, q]), np.median(reach[1, q])
        if min(l, r) > 1 and 0.45 * e['w'] < l + r < 1.4 * e['w']:
            e['w'], e['mid'] = float(l + r), float(l - r) / 2
            n += 1
    return n, len(use)


def beside(edges, walk, solid):
    """歩く線: 道の両がわの、中心線からの遠さ [m]。e['side'] = [左, 右]（線の進む向きから見て。0 = 歩けない）"""
    use = [e for e in edges if not e['up'] and not e['link'] and RANK.get(e['cls'], 0) < 7]
    for e in edges:
        e['side'] = [0, 0]
    pts, own = samples(use, 9, 10)
    half, mid = np.array([e['w'] / 2 for e in use]), np.array([e['mid'] for e in use])
    count = np.bincount(own, minlength=len(use))
    W, S = shapely.STRtree(walk), shapely.STRtree(solid)
    share = lambda tree, d, side: np.bincount(own, hits(tree, pts, d, side), minlength=len(use)) / count
    for k, side in ((0, 1), (1, -1)):
        best, edge = np.zeros(len(use)), half + mid * side
        for out in BESIDE:
            d = edge[own] + out
            ok = (best == 0) & (share(W, d, side) > 0.72) & (share(S, d + WALL, side) < 0.03)
            best[ok] = edge[ok] + out
        for out in (-0.55, -0.9, -1.4, -1.9):       # 歩道が無い道: 車道の端を歩く。せまい商店街では、まん中寄り
            d = np.maximum(0.7, edge[own] + out)
            ok = (best == 0) & (half < (5.2 if out > -1 else 2.7)) & (share(S, d + WALL, side) < 0.12)
            best[ok] = np.maximum(0.7, edge[ok] + out)
        for e, v in zip(use, best):
            e['side'][k] = float(v)


class Bits:
    def __init__(self):
        self.b = bytearray()

    def u(self, v):
        v = int(v)
        assert v >= 0, v
        while v > 127:
            self.b.append(v & 127 | 128)
            v >>= 7
        self.b.append(v)

    def s(self, v):
        v = int(v)
        self.u(v * 2 if v >= 0 else -v * 2 - 1)


def pack(edges, node, joints_, big):
    """つながりを詰める。位置は 1/4 m、高さは 10 cm きざみ"""
    o, ids, first, names = Bits(), {}, [], {'': 0}
    edges = sorted(edges, key=lambda e: (math.floor(e['pts'][0][0] / 400), math.floor(e['pts'][0][1] / 400), e['pts'][0][1]))
    for e in edges:
        for k, p in ((e['a'], e['pts'][0]), (e['b'], e['pts'][-1])):
            if k not in ids:
                ids[k] = len(first)
                first.append((k, round(p[0] * 4), round(p[1] * 4)))
        names.setdefault(e['name'], len(names))
    o.u(2)
    o.u(joints_)
    o.u(len(big))
    for j in sorted(big):
        o.u(j)
    o.u(len(names))
    for n in names:
        t = n.encode()
        o.u(len(t))
        o.b += t
    o.u(len(first))
    x = z = 0
    for k, a, b in first:
        o.s(a - x)
        o.s(b - z)
        o.u(node.get(k, -1) + 1)
        x, z = a, b
    o.u(len(edges))
    last = 0
    for e in edges:
        a, b = ids[e['a']], ids[e['b']]
        o.s(a - last)
        o.s(b - a)
        last = a
        high = bool(e['up'] and e.get('z') is not None)
        o.u(RANK.get(e['cls'], 0) | {0: 0, 1: 1, -1: 2}[e['way']] << 3 | bool(e['link']) << 5 | high << 6 | bool(e['inner']) << 7)
        o.u(round(e['w'] * 10))
        o.s(round(e['mid'] * 10))
        o.u(names[e['name']])
        mid = [(round(p[0] * 4), round(p[1] * 4)) for p in e['pts'][1:-1]]
        o.u(len(mid))
        x, z = first[a][1:]
        for p, q in mid:
            o.s(p - x)
            o.s(q - z)
            x, z = p, q
        if high:
            v = 0
            for h in e['z']:
                h = round(h * 10)
                o.s(h - v)
                v = h
        for (cut, zebra, stop), axis in zip(e['ends'], e['axis']):
            o.u(round(cut * 4) * 4 + bool(stop and not e['inner']) * 2 + axis)
            o.u(0 if zebra is None else round(zebra * 4) + 1)
        for v in e['side']:
            o.u(round(v * 10))
    return gzip.compress(bytes(o.b), 9, mtime=0)
