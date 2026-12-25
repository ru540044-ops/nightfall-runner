// 本物の街の建物・地面を書きためる入れ物（純ロジック）。頂点 = 位置・向き・貼り方・色と質感・壁の情報 4 つ
//   壁の情報 = [階の数, 乱数, 1 階の種類, 1 階の高さ（階の高さの何倍か × 32）]。壁でない面は 0
import { LAYERS, LAYER_NAMES } from '../jp/layers.js';

const grow = (a, k) => { const b = new a.constructor(k); b.set(a); return b; };
export const SIZE = LAYER_NAMES.map((n) => LAYERS[n].size);
export function createShell(ox, oz) {
  let cap = 2048, icap = 6144, n = 0, m = 0, pos = new Float32Array(cap * 3), nor = new Int8Array(cap * 4), uv = new Float32Array(cap * 2), col = new Uint8Array(cap * 4), ext = new Uint8Array(cap * 4), idx = new Uint32Array(icap); const E = [0, 0, 0, 0];
  const S = {
    get verts() { return n; }, get tris() { return m / 3; }, wall(a = 0, b = 0, c = 0, d = 0) { E[0] = a; E[1] = b; E[2] = c; E[3] = d; return S; },
    vert(x, y, z, nx, ny, nz, u, v, c, l, k = 1) {
      if (n === cap) { cap *= 2; pos = grow(pos, cap * 3); nor = grow(nor, cap * 4); uv = grow(uv, cap * 2); col = grow(col, cap * 4); ext = grow(ext, cap * 4); } const p = n * 3, q = n * 4;
      pos[p] = x - ox; pos[p + 1] = y; pos[p + 2] = z - oz; nor[q] = nx * 127; nor[q + 1] = ny * 127; nor[q + 2] = nz * 127; uv[n * 2] = u; uv[n * 2 + 1] = v; col[q] = Math.min(255, (c >> 16) * k); col[q + 1] = Math.min(255, ((c >> 8) & 255) * k); col[q + 2] = Math.min(255, (c & 255) * k); col[q + 3] = l; ext[q] = E[0]; ext[q + 1] = E[1]; ext[q + 2] = E[2]; ext[q + 3] = E[3]; return n++;
    },
    tri(a, b, c) { if (m + 3 > icap) { icap *= 2; idx = grow(idx, icap); } idx[m++] = a; idx[m++] = b; idx[m++] = c; return S; },
    /** 点 4 つ [x, y, z]（表から見て左回り）の、平らな面。貼り方は m */
    quad(a, b, c, d, nx, ny, nz, t, k, l, s = 1) { const [su, sv] = SIZE[l] || [1, 1], i = [a, b, c, d].map((p, j) => S.vert(p[0], p[1], p[2], nx, ny, nz, t[j][0] / su, t[j][1] / sv, k, l, s)); return S.tri(i[0], i[1], i[2]).tri(i[0], i[2], i[3]); },
    /** 上を向いた面（fill() の結果）。y = 高さか、点ごとの高さ */
    top(f, y, c, l, k = 1, nx = 0, ny = 1, nz = 0) { const [su, sv] = SIZE[l] || [1, 1], base = n, high = typeof y === 'number', bu = Math.floor(ox / su) * su, bv = Math.floor(oz / sv) * sv;   /* 柄は、となりの区画と続くように、柄の大きさの倍数から数える */ for (let i = 0; i < f.p.length; i += 2) S.vert(f.p[i], high ? y : y[i / 2], f.p[i + 1], nx, ny, nz, (f.p[i] - bu) / su, (f.p[i + 1] - bv) / sv, c, l, k); for (let i = 0; i < f.i.length; i += 3) S.tri(base + f.i[i], base + f.i[i + 2], base + f.i[i + 1]); return S; },
    /** まっすぐな箱（中心の底）。yaw = 向き */
    box(x, y, z, w, h, d, yaw, c, l, k = 1) {
      const C = Math.cos(yaw), N = Math.sin(yaw), P = (a, b) => [x + a * C + b * N, z - a * N + b * C], q = [P(-w / 2, -d / 2), P(w / 2, -d / 2), P(w / 2, d / 2), P(-w / 2, d / 2)];
      for (let i = 0; i < 4; i++) { const a = q[(i + 1) % 4], b = q[i], L = i % 2 ? d : w, nx = (b[1] - a[1]) / L, nz = (a[0] - b[0]) / L; S.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]], -nx, 0, -nz, [[0, 0], [L, 0], [L, -h], [0, -h]], c, l, k); }
      return S.quad([q[0][0], y + h, q[0][1]], [q[3][0], y + h, q[3][1]], [q[2][0], y + h, q[2][1]], [q[1][0], y + h, q[1][1]], 0, 1, 0, [[0, 0], [0, d], [w, d], [w, 0]], c, l, k);
    },
    done() { return { pos: pos.slice(0, n * 3), nor: nor.slice(0, n * 4), uv: uv.slice(0, n * 2), col: col.slice(0, n * 4), ext: ext.slice(0, n * 4), idx: idx.slice(0, m), verts: n, tris: m / 3 }; },
  };
  return S;
}
/** 束をつなげる（位置の中心は同じ）。並び順のまま。→ g と、束ごとの番号の切れ目 cuts */
export function join(list) {
  let n = 0, m = 0; const cuts = [0]; for (const g of list) if (g) { n += g.verts; m += g.idx.length; cuts.push(m); } else cuts.push(m); if (!n) return null;
  const o = { pos: new Float32Array(n * 3), nor: new Int8Array(n * 4), uv: new Float32Array(n * 2), col: new Uint8Array(n * 4), ext: new Uint8Array(n * 4), idx: n > 65535 ? new Uint32Array(m) : new Uint16Array(m), verts: n, tris: m / 3 }; let v = 0, i = 0; const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
  for (const g of list) if (g) { o.pos.set(g.pos, v * 3); o.nor.set(g.nor, v * 4); o.uv.set(g.uv, v * 2); o.col.set(g.col, v * 4); if (g.ext) o.ext.set(g.ext, v * 4); for (let k = 0; k < g.idx.length; k++) o.idx[i + k] = g.idx[k] + v; v += g.verts; i += g.idx.length; }
  for (let k = 0; k < n * 3; k++) { const q = k % 3, w = o.pos[k]; if (w < a[q]) a[q] = w; if (w > b[q]) b[q] = w; } o.ball = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2]; o.cuts = cuts; return o;
}
