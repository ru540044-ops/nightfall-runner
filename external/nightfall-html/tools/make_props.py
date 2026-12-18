#!/usr/bin/env python3
"""街の小物（バリア・消火栓・フェンス）を Poly Haven（CC0）の glTF から作る変換スクリプト。手動で実行する（ビルドには要らない）。

使い方: python3 -I tools/make_props.py <glTF を置いたフォルダ> <出力 props.json>
  フォルダには concrete_road_barrier_02 / fire_hydrant / modular_chainlink_fence の各フォルダ
  （*_1k.gltf, *.bin, textures/*diff*.jpg）が要る。numpy, Pillow, fast-simplification を使う。

出力: 小物ごとに「頂点（Int16 を bbox に量子化）・頂点色（Uint8 RGB）・三角形の添字（Uint16）」を base64 にしたもの。
  法線は実行時に computeVertexNormals で作る。UV と画像は持たない（色は元の 1k 画像から頂点に焼く）。
"""
import base64, json, struct, sys, os
import numpy as np
from PIL import Image
import fast_simplification as fs

def load(folder, name):
    g = json.load(open(f'{folder}/{name}/{name}_1k.gltf')); buf = open(f'{folder}/{name}/{name}.bin', 'rb').read()
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a['componentType']]
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0); stride = v.get('byteStride')
        arr = np.frombuffer(buf, dtype=dt, count=a['count'] * n, offset=off)
        return arr.reshape(-1, n) if n > 1 else arr
    return g, acc

def prim(g, acc, mesh, k):
    p = g['meshes'][mesh]['primitives'][k]
    return acc(p['attributes']['POSITION']).astype(np.float64), acc(p['attributes']['TEXCOORD_0']).astype(np.float64), acc(p['indices']).reshape(-1, 3).astype(np.int64)

def texel(img, uv):
    w, h = img.size; a = np.asarray(img.convert('RGB'), dtype=np.float64)
    x = np.clip((uv[:, 0] % 1.0) * (w - 1), 0, w - 1).astype(int); y = np.clip((uv[:, 1] % 1.0) * (h - 1), 0, h - 1).astype(int)
    return a[y, x]

def decimate(P, UV, F, tris, img):
    """位置で溶接 → 三角形数を tris まで減らす → 元の頂点の最寄りから色を取る"""
    key = np.round(P * 1e5).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    wp = P[first]; wf = inv[F]; wf = wf[(wf[:, 0] != wf[:, 1]) & (wf[:, 1] != wf[:, 2]) & (wf[:, 0] != wf[:, 2])]
    red = max(0.0, 1.0 - tris / max(1, len(wf)))
    sp, sf = fs.simplify(wp.astype(np.float32), wf.astype(np.int32), target_reduction=red, agg=7)
    col = texel(img, UV); out = np.zeros((len(sp), 3))
    for i in range(0, len(sp), 64):   # 最寄りの元の頂点（総当たり。小さいので十分）
        d = ((sp[i:i + 64, None, :] - P[None, :, :]) ** 2).sum(-1); out[i:i + 64] = col[d.argmin(1)]
    return sp.astype(np.float64), out, sf.astype(np.int64)

def pack(P, C, F, scale_to):
    """高さを scale_to(m) に合わせ、底を y=0・x,z の中心を原点にして量子化"""
    lo, hi = P.min(0), P.max(0); s = scale_to / (hi[1] - lo[1]); P = (P - np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2])) * s
    ext = np.abs(P).max(0).clip(1e-6); q = np.round(P / ext * 32767).astype('<i2')
    return {'v': base64.b64encode(q.tobytes()).decode(), 'c': base64.b64encode(np.clip(C, 0, 255).astype(np.uint8).tobytes()).decode(),
            'i': base64.b64encode(F.astype('<u2').tobytes()).decode(), 'ext': [round(float(e), 4) for e in ext], 'n': int(len(P)), 'tris': int(len(F))}

def merge(parts):
    Ps, Cs, Fs, off = [], [], [], 0
    for P, C, F in parts: Ps.append(P); Cs.append(C); Fs.append(F + off); off += len(P)
    return np.vstack(Ps), np.vstack(Cs), np.vstack(Fs)

def main(folder, out):
    res = {}
    # バリア: 1 メッシュ
    g, acc = load(folder, 'concrete_road_barrier_02'); img = Image.open(f'{folder}/concrete_road_barrier_02/textures/concrete_road_barrier_02_diff_1k.jpg')
    P, UV, F = prim(g, acc, 0, 0); res['barrier'] = pack(*decimate(P, UV, F, 700, img), 1.1)
    # 消火栓: 本体（メッシュ 0）と 2 つの口（メッシュ 1・2）。新品の色
    g, acc = load(folder, 'fire_hydrant'); img = Image.open(f'{folder}/fire_hydrant/textures/fire_hydrant_diff_1k.jpg') if os.path.exists(f'{folder}/fire_hydrant/textures/fire_hydrant_diff_1k.jpg') else Image.open(f'{folder}/fire_hydrant/textures/fire_hydrant_aged_diff_1k.jpg')
    parts = [decimate(*prim(g, acc, 0, 0), 520, img), decimate(*prim(g, acc, 1, 0), 90, img)]; res['hydrant'] = pack(*merge(parts), 0.8)
    # フェンス: 2m のパネル（メッシュ 12 の支柱と枠）。金網は実行時に半透明の板で描く
    g, acc = load(folder, 'modular_chainlink_fence'); img = Image.open(f'{folder}/modular_chainlink_fence/textures/modular_chainlink_fence_posts_diff_1k.jpg')
    P, UV, F = prim(g, acc, 12, 1); res['fence'] = pack(*decimate(P, UV, F, 520, img), 2.4)
    json.dump(res, open(out, 'w'), separators=(',', ':')); print({k: (v['n'], v['tris'], len(v['v']) + len(v['c']) + len(v['i'])) for k, v in res.items()}, os.path.getsize(out), 'bytes')

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
