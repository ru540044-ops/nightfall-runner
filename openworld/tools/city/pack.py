"""区画ごとの一覧を、小さいファイルに詰める（読む方は src/world/real/cell.js。並びを変える時は両方直す）"""
import gzip

import shapely

from common import CELL, CHUNK_D, CHUNK_W, Q
from ground import KIND as GROUND

PAINT = {'solid': 1, 'dash': 2, 'double': 3, 'edge': 4, 'stop': 5, 'zebra': 6}
DECK = {'road': 1, 'rail': 2, 'foot': 3}


class Out:
    """数を短く書く: 小さい数ほど短い。点は、前の点との差で書く"""

    def __init__(self, ox, oz):
        self.b, self.ox, self.oz, self.x, self.z = bytearray(), ox, oz, 0, 0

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

    def p(self, x, z):
        a, b = round((x - self.ox) * Q), round((z - self.oz) * Q)
        self.s(a - self.x)
        self.s(b - self.z)
        self.x, self.z = a, b

    def ring(self, pts):
        self.u(len(pts))
        for q in pts:
            self.p(q[0], q[1])


def ccw(r):
    c = list(r.coords)[:-1]
    return c if shapely.is_ccw(r) else c[::-1]


def chunk(o, c):
    o.u(len(c['g']))
    for k, p in c['g']:
        o.u(GROUND[k])
        o.u(1 + len(p.interiors))
        for r in (p.exterior, *p.interiors):
            o.ring(ccw(r))
    o.u(len(c['b']))
    for b in c['b']:
        parts = b['parts']
        o.u(b['use'] | (16 if parts else 0) | (32 if b['y0'] else 0) | (64 if b.get('piece') else 0))
        o.u(round(b['low'] * 4))
        o.u(round(b['h'] * 4))
        if b['y0']:
            o.u(round(b['y0'] * 4))
        o.u((b['front'] + 1) * 4 + b['near'])
        rings = (b['g'].exterior, *[r for r in b['g'].interiors if shapely.Polygon(r).area > 12])
        o.u(len(rings))
        for r in rings:
            o.ring(ccw(r))
        if parts:
            o.u(len(parts))
            for r in parts:
                hs = [round(p[2] * 4) for p in r]
                same = min(hs) == max(hs)
                if not shapely.is_ccw(shapely.LinearRing([p[:2] for p in r])):
                    r, hs = r[::-1], hs[::-1]
                o.u(hs[0] * 2 + same)
                o.ring(r)
                if not same:
                    for a, b_ in zip(hs, hs[1:]):
                        o.s(b_ - a)
    o.u(len(c['p']))
    for k, w, pts in c['p']:
        o.u(PAINT[k])
        o.u(round(w * 20))
        o.ring(pts)
    o.u(len(c['d']))
    for k, w, rank, pts in c['d']:
        o.u(DECK[k] + rank * 4)
        o.u(round(w * 10))
        o.ring(pts)
        last = 0
        for q in pts:
            v = round(q[2] * 10)
            o.s(v - last)
            last = v
    o.u(len(c['t']))
    for k, x, z, yaw, size in c['t']:
        o.u(k * 2 + size)
        o.p(x, z)
        o.u(round((yaw % 6.283185) / 6.283185 * 64) % 64)


def cell(i, j, get):
    """i, j = マスの番号。get(n, t) → 区画の中身（無ければ None）"""
    o = Out(i * CELL * CHUNK_W, j * CELL * CHUNK_D)
    empty = dict(g=[], b=[], p=[], d=[], t=[])
    for b in range(CELL):
        for a in range(CELL):
            chunk(o, get(i * CELL + a, j * CELL + b) or empty)
    return gzip.compress(bytes(o.b), 9, mtime=0)
