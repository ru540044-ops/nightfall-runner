"""電車が走る線路: 地上と高架の線路を、路線ごとの長い 1 本につなぐ。駅の場所も調べる。src/world/real/tracks.js が読む"""
import gzip
import json
import math
import re
from collections import defaultdict

import numpy as np
import shapely
from shapely.geometry import LineString, Point

# (名前, 路線の色, データの中の名前)。会社の印は使わない
ROUTES = {
    'tokyo': [
        ('山手線', 0x9acd32, r'Yamanote|山手線'), ('京浜東北線', 0x3fb4e8, r'Keihin|京浜東北'), ('中央・総武線', 0xf2d048, r'総武緩行|中央緩行'), ('中央線', 0xe8662a, r'中央本線'),
        ('東海道線', 0xe88a3a, r'東海道本線'), ('湘南新宿・埼京線', 0x3a9a6a, r'山手貨物|赤羽線'), ('常磐線', 0x2f9a8a, r'常磐線|Joban'), ('総武線快速', 0x2f5fae, r'総武本線'),
        ('新幹線', 0xe8eef2, r'新幹線'), ('ゆりかもめ', 0x2f6fae, r'ゆりかもめ'), ('モノレール', 0x4a9ad0, r'モノレール'), ('東横線', 0xd0402a, r'東急東横'), ('目黒線', 0x3a8ad0, r'東急目黒'), ('池上線', 0xd07aa8, r'東急池上'),
        ('井の頭線', 0x3a5aa0, r'Inokashira|井の頭'), ('京王線', 0xc83a8a, r'京王線|Keio Line|Línea Keio$'), ('小田急線', 0x2f7ac8, r'小田急|Odakyu'), ('西武線', 0xe8c83a, r'西武'), ('東武線', 0x2f6ad0, r'東武'), ('京成線', 0x2a5fb0, r'京成'), ('舎人ライナー', 0xc83a7a, r'舎人'), ('荒川線', 0xd87aa8, r'荒川線'),
    ],
    'newyork': [
        ('Broadway Local', 0xd8402a, r'Broadway–Seventh'), ('Flushing Line', 0x9a4aa8, r'Flushing'), ('Astoria Line', 0xf0c83a, r'Astoria'), ('Jamaica Line', 0x9a6a3a, r'Jamaica Line'), ('Jerome Avenue Line', 0x3a9a5a, r'Jerome'), ('White Plains Road Line', 0xd8402a, r'White Plains'), ('Pelham Line', 0x3a9a5a, r'Pelham'), ('Myrtle Avenue Line', 0xe88a3a, r'Myrtle'), ('Brighton Line', 0xe8a03a, r'Brighton'), ('Canarsie Line', 0x9aa0a4, r'Canarsie'), ('Culver Line', 0xe8762a, r'Culver'),
        ('Hudson Line', 0x3a6ab0, r'Hudson Line'), ('Harlem Line', 0x3a5a9a, r'Harlem Line'), ('Northeast Corridor', 0x5a6a7a, r'Northeast Corridor|Hell Gate|New York Connecting'), ('Port Washington Branch', 0xc83a3a, r'Port Washington'), ('Main Line', 0x4a6a9a, r'^Main Line$'), ('Light Rail', 0x3a8ab0, r'Hudson-Bergen'),
    ],
}


def bend(a, b):
    return abs((b - a + math.pi) % (2 * math.pi) - math.pi)


def tracks(city, rails, bounds, shortest=1500):
    """rails = [{'name', 'a', 'b', 'pts', 'z', 'sub'}]。戻り値 [(路線の番号, 点 [x, z, 高さ])]"""
    x0, z0, x1, z1 = bounds
    at = defaultdict(list)
    for i, r in enumerate(rails):
        p = r['pts']
        r['len'] = float(np.hypot(*np.diff(p, axis=0).T).sum())
        r['out'] = [math.atan2(*(p[min(len(p) - 1, 1)] - p[0])[::-1]), math.atan2(*(p[-min(2, len(p))] - p[-1])[::-1])]      # はしから中へ向く向き
        at[r['a']].append((i, 0))
        at[r['b']].append((i, 1))
    used, out = set(), []
    for n, (_, _, rule) in enumerate(ROUTES[city]):
        mine = {i for i, r in enumerate(rails) if re.search(rule, r['name'])}
        for start in sorted(mine, key=lambda i: -rails[i]['len']):
            if start in used:
                continue
            chain = [(start, 1)]        # (線路, 向き 1 = a から b)
            seen = {start}
            for back in (0, 1):
                while True:
                    i, way = chain[0] if back else chain[-1]
                    r = rails[i]
                    end = (way == 1) != bool(back)      # b のはしから先へ伸ばすか
                    node, go = r['b' if end else 'a'], r['out'][1 if end else 0] + math.pi
                    best = None
                    for j, e in at[node]:
                        if j in seen or (rails[j]['name'] and j not in mine) or rails[j]['sub'] in ('yard', 'spur', 'siding') and j not in mine:
                            continue
                        d = bend(go, rails[j]['out'][e]) + (0 if j in mine else 0.12) + (0.3 if j in used else 0)
                        if d < 0.5 and (best is None or d < best[0]):
                            best = (d, j, e)
                    if not best:
                        break
                    _, j, e = best
                    seen.add(j)
                    if back:
                        chain.insert(0, (j, 1 if e == 1 else 0))
                    else:
                        chain.append((j, 1 if e == 0 else 0))
            pts = []
            for i, way in chain:
                p = np.column_stack([rails[i]['pts'], rails[i]['z']])
                p = p if way else p[::-1]
                pts += list(p[1 if pts else 0:])
            used |= {i for i, _ in chain}
            p = np.array(pts)
            ok = (p[:, 0] > x0 - 40) & (p[:, 0] < x1 + 40) & (p[:, 1] > z0 - 40) & (p[:, 1] < z1 + 40)
            for run in np.split(np.arange(len(p)), np.nonzero(np.diff(ok.astype(int)))[0] + 1):
                if ok[run[0]] and len(run) > 2 and np.hypot(*np.diff(p[run, :2], axis=0).T).sum() > shortest:
                    out.append((n, p[run]))
    return out


def tidy(p, step=18):
    """点を減らして、高さをなめらかにする"""
    L = LineString(p[:, :2])
    n = max(2, round(L.length / step) + 1)
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T))])
    t = np.linspace(0, s[-1], n)
    q = np.column_stack([np.interp(t, s, p[:, k]) for k in range(3)])
    z = q[:, 2].copy()
    for _ in range(12):
        z[1:-1] = (z[:-2] + z[1:-1] * 2 + z[2:]) / 4
    q[:, 2] = np.clip(z, q[:, 2] - 0.5, q[:, 2] + 0.5)      # 描いた線路から、はなれすぎない
    return q


def split(p, steep=0.09, shortest=1200):
    """トンネルから急に橋へ出る所など、電車が登れない坂で切る"""
    L = np.hypot(*np.diff(p[:, :2], axis=0).T)
    bad = np.abs(np.diff(p[:, 2])) > steep * np.maximum(L, 1)
    cut = [0] + [i + 1 for i in np.nonzero(bad)[0]] + [len(p)]
    return [p[a:b] for a, b in zip(cut, cut[1:]) if b - a > 3 and L[a:b - 1].sum() > shortest]


def thin(list_, near=1.3, same=0.55):
    """ほとんど同じ所を通る線路（わたり線だけがちがう物）を 1 本にする"""
    out, tree = [], []
    for n, p in sorted(list_, key=lambda t: -len(t[1])):
        P = shapely.points(p[:, :2])
        hit = np.zeros(len(p), bool)
        for g in tree:
            hit |= shapely.dwithin(g, P, near)
        if hit.mean() < same:
            out.append((n, p))
            tree.append(LineString(p[:, :2]))
    return out


def aim(list_, left):
    """となりの線路を右（左側通行の時）に見る向きにそろえる。1 本ずつ、決まった向きに走る"""
    L = [LineString(p[:, :2]) for _, p in list_]
    out = []
    for i, (n, p) in enumerate(list_):
        vote = 0
        for s in np.linspace(0.08, 0.92, 24) * L[i].length:
            a, b = L[i].interpolate(s), L[i].interpolate(s + 1)
            ux, uz = b.x - a.x, b.y - a.y
            for j, (m, _) in enumerate(list_):
                if j != i and m == n:
                    q = L[j].interpolate(L[j].project(a))
                    d = math.hypot(q.x - a.x, q.y - a.y)
                    if 1.5 < d < 9:
                        vote += 1 if ((q.x - a.x) * uz - (q.y - a.y) * ux) > 0 else -1      # + = 左にとなりがある
        turn = vote > 0 if left else vote < 0
        out.append((n, p[::-1] if turn else p))
    return out


def stations(city, places, list_, far=150):
    """駅 [名前, x, z, [(線路の番号, 始まりからの道のり)]]。places = [(種類, 名前, 形)]"""
    group = {}
    for kind, name, g in places:
        if kind not in ('railway_station', 'subway_station', 'railway_halt') or not name:
            continue
        c = g.centroid
        name = re.sub(r'(駅|停留場)$', '', re.sub(r'\s*[（(].*', '', name))
        key = next((k for k, v in group.items() if k[0] == name and math.hypot(v[0] / v[2] - c.x, v[1] / v[2] - c.y) < 420), None) or (name, len(group))
        v = group.setdefault(key, [0, 0, 0])
        v[0] += c.x
        v[1] += c.y
        v[2] += 1
    L = [LineString(p[:, :2]) for _, p in list_]
    out = []
    for (name, _), (x, z, n) in group.items():
        p = Point(x / n, z / n)
        on = [(i, round(g.project(p), 1)) for i, g in enumerate(L) if g.distance(p) < far and 90 < g.project(p) < g.length - 90]
        out.append([name, round(p.x, 1), round(p.y, 1), on])
    return out


def collect(rails, high):
    """線路の一覧。短いトンネル（道の下をくぐる所など）は、つなぎとして入れる"""
    out = []
    for r in rails:
        if r['kind'] != 'rail' or r['dead'] or (r['down'] and r['line'].length > 320):
            continue
        if 'pts' in r and 'z' in r:
            p, z = r['pts'], r['z']
        else:
            p = np.array(shapely.segmentize(r['line'], 24).coords)
            z = np.array([high(*q) for q in p])
        out.append(dict(name=r['name'], a=r['a'], b=r['b'], pts=p, z=z, sub=r['sub']))
    return out


def make(city, R, high, bounds, places):
    list_ = [(n, q) for n, p in tracks(city, collect(R, high), bounds) for q in split(tidy(p))]
    list_ = aim(thin(list_), city == 'tokyo')
    return list_, stations(city, places, list_)


def pack(city, list_, stops):
    rows = []
    for n, p in list_:
        q, flat, last = np.round(p * [4, 4, 10]).astype(int), [], np.zeros(3, int)
        for v in q:
            flat += [int(k) for k in v - last]
            last = v
        rows.append([n, flat])
    data = dict(routes=[r[:2] for r in ROUTES[city]], tracks=rows, stations=stops)
    return gzip.compress(json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0)
