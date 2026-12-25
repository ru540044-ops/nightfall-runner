"""土地の高さ: マス目の角（24 × 26 m）ごとの表。でこぼこはならして、海と川は低くそろえる"""
import math

import numpy as np
import shapely
from scipy.ndimage import distance_transform_edt, gaussian_filter, label, map_coordinates, minimum_filter

from common import CX, CZ, cache


class Terrain:
    def __init__(self, city, P):
        f = np.load(cache(city, 'terrain.npz'))
        h, n = f['h'].astype(float), float(f['n'])
        bad = (h < (-6 if city == 'tokyo' else -3)) | (h > 140)
        i = distance_transform_edt(bad, return_distances=False, return_indices=True)
        h = gaussian_filter(h[tuple(i)], 2.6)
        x0, z0, x1, z1 = P.bounds
        self.a0, self.b0 = int(x0 / CX) - 2, int(z0 / CZ) - 2
        self.na, self.nb = int((x1 - x0) / CX) + 5, int((z1 - z0) / CZ) + 5
        X, Z = np.meshgrid((np.arange(self.na) + self.a0) * CX, (np.arange(self.nb) + self.b0) * CZ)
        lon, lat = P.lon + X / P.kx, P.lat - Z / P.kz
        px = (lon + 180) / 360 * n - float(f['x']) - 0.5
        py = (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n - float(f['y']) - 0.5
        self.h = map_coordinates(h, [py, px], order=1, mode='nearest')
        self.X, self.Z = X, Z

    def mask(self, g):
        """多角形の中にある角（表と同じ形の真偽）"""
        m = np.zeros(self.h.shape, bool)
        a, b, c, d = g.bounds
        i0, i1 = max(0, int(a / CX) - self.a0 - 1), int(c / CX) - self.a0 + 2
        j0, j1 = max(0, int(b / CZ) - self.b0 - 1), int(d / CZ) - self.b0 + 2
        shapely.prepare(g)
        m[j0:j1, i0:i1] = shapely.contains(g, shapely.points(self.X[j0:j1, i0:i1], self.Z[j0:j1, i0:i1]))
        return m

    def settle(self, water):
        """水面を平らにする。water = つなげた水の面。広い所（海・大きな川）は海の高さ、池と堀はその池の低い所、細い川はまわりの低い所"""
        sea = np.zeros(self.h.shape, bool)
        for w in water:
            if w.area < 1500:
                continue
            wide = [g for g in shapely.get_parts(w.buffer(-26).buffer(26.5)) if g.area > 2000]
            m = self.mask(w)
            if m.any():
                self.h = np.where(m, minimum_filter(self.h, 3), self.h)
            for g in wide:
                m = self.mask(g)
                if m.any():
                    if np.median(self.h[m]) < 4.5:
                        sea |= m
                    else:
                        self.h[m] = np.percentile(self.h[m], 15)
        # 川や海の中の小さい島（橋の塔の足もとなど）は、橋の高さが混ざって山になるので、岸の高さにおさえる
        isle, n = label(~sea, np.ones((3, 3)))
        size = np.bincount(isle.ravel(), minlength=n + 1)
        self.h = np.where(~sea & (size[isle] < 16), np.minimum(self.h, 1.8), self.h)
        self.h = np.round(np.where(sea, np.clip(self.h, -1.0, 0.4), np.maximum(self.h, -3.2)), 1)

    def high(self, x, z):
        u, v = x / CX - self.a0, z / CZ - self.b0
        i, j = min(self.na - 2, max(0, int(u))), min(self.nb - 2, max(0, int(v)))
        f, g, H = min(1, max(0, u - i)), min(1, max(0, v - j)), self.h      # 表の外は、はしの高さのまま
        p, s = H[j, i], H[j + 1, i + 1]
        if f >= g:
            q = H[j, i + 1]
            return p + (q - p) * f + (s - q) * g
        q = H[j + 1, i]
        return p + (q - p) * g + (s - q) * f
