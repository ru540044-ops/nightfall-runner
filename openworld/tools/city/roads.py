"""道と線路: 幅・高さ（高架・橋）・つながり・路面の線"""
import heapq
import math
from collections import defaultdict

import numpy as np
import shapely
from shapely.geometry import LineString, Point
from shapely.ops import substring

from shapes import plane, polys, table

ROAD = ('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'living_street', 'unclassified', 'service')
RANK = {'motorway': 7, 'trunk': 6, 'primary': 5, 'secondary': 4, 'tertiary': 3, 'unclassified': 2, 'residential': 2, 'living_street': 1, 'service': 0}
WIDE_JP = {'motorway': 8.2, 'trunk': 18, 'primary': 16, 'secondary': 13, 'tertiary': 9, 'unclassified': 5.6, 'residential': 4.6, 'living_street': 4.6, 'service': 3.4}
WIDE_US = {'motorway': 11.4, 'trunk': 13, 'primary': 18.3, 'secondary': 17, 'tertiary': 12.2, 'unclassified': 9.2, 'residential': 10, 'living_street': 7, 'service': 4.2}
SLOPE = 0.065
LIFT = 23      # ふつうの高架で、足もとの地面から上げる高さの上限 m


def between(rules, value, a, b):
    """a..b のまん中に、value の印があるか"""
    m = (a + b) / 2
    return any(value in (r['values'] or ()) and (not r['between'] or r['between'][0] <= m <= r['between'][1]) for r in rules or ())


def level(rules, a, b):
    m = (a + b) / 2
    for r in rules or ():
        if not r['between'] or r['between'][0] <= m <= r['between'][1]:
            return r['value']
    return 0


def way(rules):
    """一方通行: 1 線の向き、-1 逆、0 両方"""
    for r in rules or ():
        w = r['when'] or {}
        if r['access_type'] == 'denied' and not r['between'] and not w.get('mode') and not w.get('during') and not w.get('vehicle'):
            if w.get('heading') == 'backward':
                return 1
            if w.get('heading') == 'forward':
                return -1
    return 0


def pieces(city, P):
    """道と線路を、つながりの点・高さの変わり目で切った一覧にする。変わり目には、その場所だけの名前（番号@割合）を付けて、前後をつなぐ"""
    t = table(city, 'transportation_segment')
    lines, out = plane(t['geometry'], P), []
    for i, g in enumerate(lines):
        kind, cls, sub = t['subtype'][i], t['class'][i], t['subclass'][i]
        if g.geom_type != 'LineString' or kind not in ('road', 'rail') or (kind == 'rail' and cls not in ('standard_gauge', 'subway', 'light_rail', 'narrow_gauge', 'monorail', 'tram')):
            continue
        flags = t['road_flags'][i] if kind == 'road' else t['rail_flags'][i]
        cuts = {0.0, 1.0}
        nodes = {round(c['at'], 6): c['connector_id'] for c in t['connectors'][i] or ()}
        cuts |= set(nodes)
        for rules in (flags, t['level_rules'][i]):
            for r in rules or ():
                if r['between']:
                    cuts |= {round(v, 6) for v in r['between']}
        cuts = sorted(cuts)
        name = (t['names'][i] or {}).get('primary') or ''
        for a, b in zip(cuts, cuts[1:]):
            if (b - a) * g.length < 0.05:
                continue
            q = substring(g, a, b, normalized=True)
            if q.geom_type != 'LineString':
                continue
            f = {v: between(flags, v, a, b) for v in ('is_bridge', 'is_tunnel', 'is_indoor', 'is_link', 'is_covered', 'is_abandoned', 'is_disused', 'is_under_construction')}
            lv = level(t['level_rules'][i], a, b)
            out.append(dict(line=q, kind=kind, cls=cls, sub=sub, name=name, way=way(t['access_restrictions'][i]) if kind == 'road' else 0, level=lv, up=f['is_bridge'] or lv > 0, down=(f['is_tunnel'] or lv < 0) and not f['is_bridge'], inside=f['is_indoor'], link=f['is_link'] or sub == 'link', dead=f['is_abandoned'] or f['is_disused'] or f['is_under_construction'], a=nodes.get(a) or f'{i}@{a}', b=nodes.get(b) or f'{i}@{b}', wide=(t['width_rules'][i] or [{}])[0].get('value') if kind == 'road' else None))
    return out


def widths(list_, city):
    """道の幅 [m]。アメリカは、向かい合う 2 本の線（中央分離帯のある道）を細くする"""
    table_ = WIDE_US if city == 'newyork' else WIDE_JP
    roads = [r for r in list_ if r['kind'] == 'road' and r['cls'] in ROAD]
    pair = defaultdict(list)
    for r in roads:
        if r['way'] and r['name'] and RANK[r['cls']] >= 4:
            pair[r['name']].append(r)
    twin = set()
    for g in pair.values():
        mid = np.array([r['line'].interpolate(0.5, normalized=True).coords[0] for r in g])
        for i, r in enumerate(g):
            c = np.array(r['line'].coords)
            d = (c[-1] - c[0]) * r['way']
            for j in np.nonzero(np.hypot(*(mid - mid[i]).T) < 90)[0]:
                e = np.array(g[j]['line'].coords)
                e = (e[-1] - e[0]) * g[j]['way']
                if d @ e < 0 and 5 < r['line'].distance(Point(mid[j])) < 34:
                    twin.add(id(r))
                    break
    for r in roads:
        w = table_[r['cls']]
        if r['link']:
            w = 5.4 if city == 'newyork' else 4.6
        elif id(r) in twin:
            w = 11.4 if city == 'newyork' else 9.6
        elif r['way'] and city == 'tokyo':
            w = {'trunk': 9.6, 'primary': 9.2, 'secondary': 8.4, 'tertiary': 6.4}.get(r['cls'], w)
        elif not r['way'] and city == 'newyork' and r['cls'] in ('motorway', 'trunk'):
            w = 14
        if r['wide'] and 2.4 < r['wide'] < 40:
            w = r['wide']
        if r['sub'] == 'alley':
            w = 3.2
        r['w'] = w
    return roads


def heights(list_, high, water):
    """高架と橋の、面の高さ。地面につながる所から、坂の決まりをこえないように上げる。r['z'] = 点ごとの、海からの高さ"""
    ups = [r for r in list_ if r['up'] and not r['down'] and not r['dead'] and not r['inside'] and (r['kind'] == 'rail' or r['cls'] in ROAD or (r['cls'] in ('footway', 'pedestrian', 'steps', 'path', 'cycleway') and r['level'] < 5))]      # 階が 5 より上の歩道は、ビルの展望台など
    ground = set()
    for r in list_:
        if r['kind'] in ('road', 'rail') and not r['up']:
            ground |= {(r['kind'], r['a']), (r['kind'], r['b'])}
    tree = shapely.STRtree(water)
    nodes, edges, fixed = {}, defaultdict(list), set()
    for r in ups:
        near = tree.query(r['line'], predicate='intersects')
        r['over'] = max((q.length for k in near for q in lines(shapely.intersection(r['line'], water[k]))), default=0)      # 水の上を通る長さ
    storeys([r for r in ups if r['over'] > 250])
    for i, r in enumerate(ups):
        g = shapely.segmentize(r['line'], 24)
        c = np.array(g.coords)
        over = r['over']
        foot = r['kind'] == 'road' and r['cls'] not in ROAD
        lv = min(3, max(1, r['level']))
        base = 5.2 + (lv - 1) * 4.5 if foot else 7 + (lv - 1) * 6 if r['kind'] == 'rail' else (9.5 if r['cls'] == 'motorway' else 6.4) + (lv - 1) * 6.4
        r['top'] = max(base, min(60, 0.05 * over + 9)) + r['storey'] * 6.4 if over > 250 else base      # 長い橋: 500 m で 34 m、1 km で 59 m（船が下を通れる高さ）
        r['pts'], r['ids'] = c, []
        for j, p in enumerate(c):
            k = (r['kind'], r['a'], '') if j == 0 and r['a'] else (r['kind'], r['b'], '') if j == len(c) - 1 and r['b'] else (i, j, 'm')
            r['ids'].append(k)
            t = 0 if k[2] == '' and k[0] == 'road' and k[:2] in ground else r['top']
            if t == 0:
                fixed.add(k)
            nodes[k] = min(nodes.get(k, 1e9), t)
            if j:
                L = float(np.hypot(*(p - c[j - 1])))
                s = 0.45 if r['cls'] == 'steps' else 0.12 if foot and over < 250 else 0.03 if r['kind'] == 'rail' else SLOPE      # 長い橋の歩道は、となりの車道と同じ坂
                edges[r['ids'][j - 1]].append((k, L * s))
                edges[k].append((r['ids'][j - 1], L * s))
    banks, grade = embankment(list_, nodes, edges, fixed)
    # 橋の高い所は、となりの低い高架も引き上げる → まず高い所から下り坂を作り、次に地面の点で押さえる
    best = dict(nodes)
    for sign in (-1, 1):
        q = [(sign * v, i, k) for i, (k, v) in enumerate(best.items())]      # i = 高さが同じ時の順番
        heapq.heapify(q)
        turn = len(q)
        while q:
            v, _, k = heapq.heappop(q)
            v *= sign
            if abs(v - best[k]) > 1e-9:
                continue
            for n, s in edges[k]:
                w = v + s if sign > 0 else v - s
                if n in fixed:
                    continue
                if (w < best[n] - 1e-6) if sign > 0 else (w > best[n] + 1e-6 and w > 0):
                    best[n] = w
                    turn += 1
                    heapq.heappush(q, (sign * w, turn, n))
    for r in ups:
        g = np.array([high(*p) for p in r['pts']])
        n = len(g)
        line = np.linspace(g[0], g[-1], n) if n > 2 else g      # 下の土地のでこぼこは、橋には出さない
        up, line = np.array([best[k] for k in r['ids']]), np.maximum(line, 0)
        r['z'] = np.maximum(np.maximum(line + np.minimum(up, LIFT), up), g + 0.02)      # 船が下を通れる高さは、海からの高さ。がけの上から渡る橋に、二重に足さない
    follow(ups, edges, fixed)
    for r in banks:
        r['rise'] = np.array([best[k] for k in r['ids']])
        r['z'] = np.array([high(*p) for p in r['pts']]) + r['rise']
    gentle([r for r in ups if r['kind'] == 'rail'] + banks, edges, grade)
    for r in banks:
        r['rise'] = r['z'] - np.array([high(*p) for p in r['pts']])
    return ups


def follow(ups, edges, fixed):
    """長い橋の歩道は、車道の高さに合わせる: 車道と重なる所は 4.5 m 上（まん中の遊歩道）、横にある所は同じ高さ"""
    cars = [r for r in ups if r['kind'] == 'road' and r['cls'] in ROAD and r['over'] > 250]
    walks = [r for r in ups if r['kind'] == 'road' and r['cls'] not in ROAD]
    tree = shapely.STRtree([r['line'] for r in cars])
    if not cars:
        return
    for r in walks:
        for j, p in enumerate(r['pts']):
            q = shapely.Point(*p)
            above, beside = [], []
            for i in tree.query(q.buffer(16), predicate='intersects'):
                c = cars[i]
                if c['level'] > r['level']:
                    continue
                at = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(c['pts'], axis=0).T))])
                z = float(np.interp(c['line'].project(q), at, c['z']))
                (above if q.distance(c['line']) < c['w'] / 2 + 0.8 else beside).append(z)
            if above or beside:
                r['z'][j] = max(above) + 4.5 if above else max(beside)
    gentle(walks, edges, fixed)


def storeys(long):
    """2 階建てや 3 階建ての長い橋: 上から見て重なる物を、下から数える（同じ高さに重ねない）"""
    foot = [r['line'].buffer((r.get('w') or (3 if r['kind'] == 'road' else 4)) / 2 - 0.4, cap_style='flat') for r in long]
    tree = shapely.STRtree(foot)
    for i in sorted(range(len(long)), key=lambda k: long[k]['level']):
        r = long[i]
        under = [k for k in tree.query(foot[i], predicate='intersects') if long[k]['level'] < r['level'] and foot[k].intersection(foot[i]).area > 0.1 * foot[i].area]      # 横切るだけの道は、数えない
        r['storey'] = max((long[k]['storey'] + 1 for k in under), default=0)


def gentle(rails, edges, grade):
    """線路の坂を 3 % までにする: 低い所を持ち上げる（土手や高架になる）。踏切とトンネルの口は、地面のまま"""
    best = {}
    for r in rails:
        for k, z in zip(r['ids'], r['z']):
            best[k] = max(best.get(k, -1e9), float(z))
    q = [(-z, i, k) for i, (k, z) in enumerate(best.items())]
    heapq.heapify(q)
    turn = len(q)
    while q:
        v, _, k = heapq.heappop(q)
        if -v < best[k] - 1e-9:
            continue
        for n, s in edges[k]:
            if n in best and n not in grade and -v - s > best[n] + 1e-6:
                best[n] = -v - s
                turn += 1
                heapq.heappush(q, (v + s, turn, n))
    for r in rails:
        r['z'] = np.array([best[k] for k in r['ids']])


def embankment(list_, nodes, edges, fixed):
    """地上の線路。鉄橋の前後では、線路も土手や高架で上がっている（橋だけが高いと、がたがたになる）。踏切と、道の橋の下では、地面の高さのまま"""
    level_ = [r for r in list_ if r['kind'] == 'road' and r['cls'] in ROAD and not r['down'] and not r['inside'] and not r['dead']]
    cross, grade = shapely.STRtree([r['line'] for r in level_]), set()
    tunnel = {k for r in list_ if r['kind'] == 'rail' and r['down'] and r['line'].length > 90 for k in (r['a'], r['b'])}
    out = []
    for i, r in enumerate(list_):
        if r['kind'] != 'rail' or r['up'] or r['down'] or r['dead'] or r['inside']:
            continue
        r['pts'], r['ids'] = np.array(shapely.segmentize(r['line'], 24).coords), []
        for j, p in enumerate(r['pts']):
            k = ('rail', r['a'], '') if j == 0 else ('rail', r['b'], '') if j == len(r['pts']) - 1 else (i, j, 'f')
            r['ids'].append(k)
            nodes[k] = min(nodes.get(k, 1e9), 0)
            if k[2] == '' and k[1] in tunnel:
                fixed.add(k)
                grade.add(k)
            if j:
                q = r['pts'][j - 1]
                L = float(np.hypot(*(p - q)))
                over = cross.query(LineString([q, p]), predicate='intersects')
                if len(over):
                    fixed |= {k, r['ids'][j - 1]}
                if any(not level_[i_]['up'] for i_ in over):
                    grade |= {k, r['ids'][j - 1]}
                edges[r['ids'][j - 1]].append((k, L * 0.03))
                edges[k].append((r['ids'][j - 1], L * 0.03))
        out.append(r)
    return out, grade


def lines(g):
    if g.is_empty:
        return []
    if g.geom_type == 'LineString':
        return [g]
    return [q for p in getattr(g, 'geoms', ()) for q in lines(p)]


def network(roads):
    """車の道のつながり。交差点（3 本以上）と行き止まりだけを点にして、間を 1 本にまとめる"""
    use = [r for r in roads if not r['down'] and not r['inside'] and not r['dead'] and r['sub'] not in ('parking_aisle', 'driveway') and r['a'] and r['b']]
    at = defaultdict(list)
    for i, r in enumerate(use):
        at[r['a']].append((i, 0))
        at[r['b']].append((i, 1))
    same = lambda r, s: r['cls'] == s['cls'] and r['name'] == s['name'] and r['up'] == s['up'] and abs(r['w'] - s['w']) < 0.1 and bool(r['way']) == bool(s['way']) and r['link'] == s['link']
    joint = {k for k, v in at.items() if len(v) != 2 or v[0][0] == v[1][0] or not same(use[v[0][0]], use[v[1][0]])}
    done, edges = set(), []
    for start in list(joint) + list(at):
        for i, e in at[start]:
            if i in done or (start not in joint and any(j in done for j, _ in at[start])):
                continue
            pts, k, j, node, chain = [], start, i, start, []
            while True:
                done.add(j)
                r = use[j]
                c = list(r['line'].coords)
                fwd = r['a'] == node
                chain.append((r, fwd))
                pts += (c if fwd else c[::-1])[1 if pts else 0:]
                node = r['b'] if fwd else r['a']
                if node in joint or node == start:
                    break
                n = [q for q in at[node] if q[0] != j]
                if not n or n[0][0] in done:
                    break
                j = n[0][0]
            r, fwd = chain[0]
            edges.append(dict(a=start, b=node, pts=pts, cls=r['cls'], w=r['w'], name=r['name'], up=r['up'], link=r['link'], way=r['way'] * (1 if fwd else -1), parts=chain))
    return edges


def layout(w, way, us):
    """車線の分け方: (1 方向の車線の数, まん中からの始まり, 車線の幅)。src/world/real/net.js の lanesOf と同じ決まり（変える時は両方直す）。
    アメリカの広い道は、両がわに車を止める所がある"""
    edge = (2.45 if w >= 8.5 and way or w >= 11 else 0.5) if us else 0.5
    room = (w - edge * 2) if way else (w / 2 - edge)
    n = max(1, int(room / 2.8))
    return n, (-room / 2 if way else 0), room / n


def paint(edges, cross, city):
    """路面の線: 中央線・車線・横断歩道・停止線。[(種類, 幅, 点の列)]。道の幅とはしの形は、先に net.py が決めている"""
    us = city == 'newyork'
    out = [('zebra', 3.4 if us else 4.0, list(c.coords)) for c in cross]
    for e in edges:
        if e['up'] or RANK.get(e['cls'], 0) < 2 or e['w'] < 5.2:
            continue
        L = LineString([p[:2] for p in e['pts']])
        (c0, _, s0), (c1, _, s1) = e['ends']
        if L.length - c0 - c1 < 4:
            continue
        w, mid = e['w'] / 2, e['mid']
        both = not e['way']
        side = -1 if us else 1      # 進む向きの、どちら側を走るか（日本は左）
        for cut, stop, at_end in ((c0, s0, 0), (c1, s1, 1)):
            come = both or (e['way'] > 0) == bool(at_end)
            if stop and come and not e['inner']:
                d = L.length - cut - 0.9 if at_end else cut + 0.9
                p, q = L.interpolate(d), L.interpolate(d + (0.5 if at_end else -0.5))
                ux, uz = q.x - p.x, q.y - p.y
                n = math.hypot(ux, uz) or 1
                lx, lz = uz / n * side, -ux / n * side
                m = mid * side * (1 if at_end else -1)      # 進む向きから見た、まん中のずれ
                f = m + (0.12 if both else -(w - 0.4))
                out.append(('stop', 0.42, [(p.x + lx * f, p.y + lz * f), (p.x + lx * (m + w - 0.4), p.y + lz * (m + w - 0.4))]))
        if e['inner']:
            continue
        body = substring(L, c0 + 1.2, L.length - c1 - 1.2)
        if body.geom_type != 'LineString' or body.length < 3:
            continue
        off = lambda d: lines(body.offset_curve(d)) if abs(d) > 0.01 else [body]
        # shapely の offset は、進む向きの左（x が右・y が上の時）が +。ここでは y が下向きなので、左がわは −
        put = lambda kind, wide, d: [out.append((kind, wide, list(q.coords))) for q in off(-(d + mid))]
        n, start, lane = layout(e['w'], e['way'], us)
        if both:
            put(('double' if us else 'solid' if e['w'] >= 11 else 'dash') if not us or e['w'] > 9.5 else 'dash', 0.15, 0)
            for k in range(1, n):
                for s in (-1, 1):
                    put('dash', 0.13, s * lane * k)
        else:
            for k in range(1, n):
                put('dash', 0.13, start + lane * k)
        if not us and e['w'] >= 6.4 or us and e['w'] >= 14:
            for s in (-1, 1):
                put('edge', 0.14, s * (w - (2.4 if us else 0.4)))
    return out
