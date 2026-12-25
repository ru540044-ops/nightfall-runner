"""本物の街のデータを作る道具の、共通の決まり（場所・座標・置き場所）。作る時だけ使う。

使い方（Python 3。pyarrow / shapely / numpy / scipy / pillow が要る）:
  python fetch.py tokyo && python fetch.py newyork      … 公開データを CITY_CACHE に取る
  python plateau.py                                     … 東京の建物と道（国土交通省 PLATEAU）
  python build.py tokyo && python build.py newyork      … external/nightfall-html/release/city/<街>/ に書き出す
"""
import math
import os

CACHE = os.environ.get('CITY_CACHE', '/tmp/city-cache')
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../external/nightfall-html/release/city'))      # 公開フォルダにだけ置く（同じ物を 2 つ持たない）
CX, CZ = 24, 26                      # マス（src/world/jp/grid.js と同じ）
CHUNK_W, CHUNK_D = CX * 2, CZ * 2    # 区画
CELL = 10                            # 1 ファイル = 10 × 10 区画（480 × 520 m）
CELL_W, CELL_D = CHUNK_W * CELL, CHUNK_D * CELL
Q = 8                                # 位置は 1/8 m きざみ

CITY = {
    'tokyo': dict(box=(139.684, 35.622, 139.816, 35.734), at=(139.750, 35.678)),
    'newyork': dict(box=(-74.052, 40.683, -73.905, 40.882), at=(-73.9785, 40.7825)),
}


class Plane:
    """緯度経度 → 街の座標 [m]。x = 東、z = 南。まん中を原点にした、まっすぐな写し方（12 km で 0.1% 以内）"""

    def __init__(self, name):
        c = CITY[name]
        self.lon, self.lat = c['at']
        a = math.radians(self.lat)
        self.kx = 111412.84 * math.cos(a) - 93.5 * math.cos(3 * a) + 0.118 * math.cos(5 * a)
        self.kz = 111132.92 - 559.82 * math.cos(2 * a) + 1.175 * math.cos(4 * a)
        w, s, e, n = c['box']
        (x0, z1), (x1, z0) = self.to(w, s), self.to(e, n)
        self.bounds = (math.ceil(x0 / CELL_W) * CELL_W, math.ceil(z0 / CELL_D) * CELL_D, math.floor(x1 / CELL_W) * CELL_W, math.floor(z1 / CELL_D) * CELL_D)

    def to(self, lon, lat):
        return ((lon - self.lon) * self.kx, (self.lat - lat) * self.kz)

    def back(self, x, z):
        return (self.lon + x / self.kx, self.lat - z / self.kz)


def cache(*p):
    f = os.path.join(CACHE, *p)
    os.makedirs(os.path.dirname(f), exist_ok=True)
    return f
