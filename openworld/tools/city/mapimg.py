"""地図の絵（1 枚）。今の地図の色に合わせる"""
import os

import numpy as np
from PIL import Image, ImageDraw

COLOR = {'water': '#9cc4dc', 'grass': '#bfdcae', 'wood': '#a5cc98', 'court': '#cfe0b8', 'plaza': '#e6e2d8', 'gravel': '#d8d8cf', 'rail': '#b9bcc4', 'sand': '#ecdcb0', 'walk': '#eeece6'}


def draw(out, bounds, ground, houses, edges, ups, top=3000):
    x0, z0, x1, z1 = bounds
    k = top / max(x1 - x0, z1 - z0)
    W, H = round((x1 - x0) * k), round((z1 - z0) * k)
    im = Image.new('RGB', (W * 2, H * 2), '#e4e0d6')
    d = ImageDraw.Draw(im)
    at = lambda c: [((p[0] - x0) * k * 2, (p[1] - z0) * k * 2) for p in c]
    for name in ('gravel', 'grass', 'wood', 'court', 'plaza', 'sand', 'walk', 'water'):
        for p in ground[name]:
            d.polygon(at(p.exterior.coords), fill=COLOR[name])
            if name in ('water', 'grass', 'wood'):
                for r in p.interiors:
                    if name == 'water':
                        d.polygon(at(r.coords), fill='#e4e0d6')
    for b in houses:
        d.polygon(at(b['g'].exterior.coords), fill='#cdc7bb' if b['h'] < 45 else '#bdb6aa')
    order = sorted(edges, key=lambda e: e['w'])
    for e in order:
        big = e['cls'] in ('motorway', 'trunk', 'primary')
        d.line(at(e['pts']), fill='#f3b95c' if e['cls'] == 'motorway' else '#ffd98a' if big else '#ffffff', width=max(2, round(max(e['w'], 5) * k * 2)), joint='curve')
    for r in ups:
        if r['kind'] == 'rail':
            d.line(at(r['pts']), fill='#8f95a3', width=max(2, round(3 * k * 2)))
    im = im.resize((W, H), Image.LANCZOS)
    f = os.path.join(out, 'map.webp')
    im.save(f, quality=80, method=6)
    return dict(w=W, h=H, k=k, bytes=os.path.getsize(f))
