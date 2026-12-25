// 「決まりの座標」と「見える座標」をつなぐ（純ロジック）。
//   決まりの座標 = まっすぐで平らなマス目。車・人・警察・当たり判定・店の場所は、全部こちらで計算する。
//   見える座標 = 道が曲がり、坂がある。描く直前にだけ、ここで直す。部屋の中（高さ 400 m より上に作る）は曲げない。
// 曲がりと高さは、マス目の角（24 × 26 m ごと）の値を、三角形ごとにまっすぐつないで使う（マスを、北西から南東への線で 2 つに分ける）。
// 区画の形も同じ線で切るので、道と建物と車は、ぴったり合う。
import { CX, CZ } from './jp/grid.js';
import { reliefAt } from './relief.js';

export const ROOF = 400;
/** 表の半分の大きさ [横, たて]（マス）。本物の街は、たてに長い */
const SPAN = { tokyo: [244, 224], newyork: [244, 424] }, spanOf = (id) => SPAN[id] || [232, 232];
/** 表のまん中の列（横のマス）。アメリカは東へ長い */
export const MID = { jp: 0, us: 132 };
export function createBend() {
  let id = '', T = null, mid = 0, R = 232, V = 232, N = 465; const o = [0, 0, 0], J = [1, 0, 0, 1, 0, 0], E = [0, 0], tables = new Map();
  /** 角 (a, b) の値の場所。初めて使う時に計算する */
  const at = (a, b) => { a -= mid; a = a < -R ? -R : a > R ? R : a; b = b < -V ? -V : b > V ? V : b; const i = ((b + V) * N + a + R) * 3; if (T[i + 2] !== T[i + 2]) { reliefAt(id, (a + mid) * CX, b * CZ, o); T[i] = o[0]; T[i + 1] = o[1]; T[i + 2] = o[2]; } return i; };
  const mix = (x, z, k) => { const a = Math.floor(x / CX), b = Math.floor(z / CZ), f = x / CX - a, g = z / CZ - b, p = T[at(a, b) + k], s = T[at(a + 1, b + 1) + k]; if (f >= g) { const q = T[at(a + 1, b) + k]; return p + (q - p) * f + (s - q) * g; } const r = T[at(a, b + 1) + k]; return p + (r - p) * g + (s - r) * f; };
  /** 角での傾き [dX/dx, dX/dz, dZ/dx, dZ/dz, dH/dx, dH/dz] を、なめらかにつないだ値 → J */
  const slope = (x, z) => { const a = Math.floor(x / CX), b = Math.floor(z / CZ), f = x / CX - a, g = z / CZ - b; J.fill(0); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const w = (i ? f : 1 - f) * (j ? g : 1 - g), e = at(a + i + 1, b + j), c = at(a + i - 1, b + j), s = at(a + i, b + j + 1), n = at(a + i, b + j - 1); for (let k = 0; k < 3; k++) { J[k * 2] += (w * (T[e + k] - T[c + k])) / (2 * CX); J[k * 2 + 1] += (w * (T[s + k] - T[n + k])) / (2 * CZ); } } J[0] += 1; J[3] += 1; return J; };
  /** その三角形の中での、ちょうどの傾き（壁や道にぴったり貼る物用） */
  const cell = (x, z) => { const a = Math.floor(x / CX), b = Math.floor(z / CZ), up = x / CX - a >= z / CZ - b, p = at(a, b), s = at(a + 1, b + 1), q = up ? at(a + 1, b) : at(a, b + 1); for (let k = 0; k < 3; k++) { J[k * 2] = (up ? T[q + k] - T[p + k] : T[s + k] - T[q + k]) / CX; J[k * 2 + 1] = (up ? T[s + k] - T[q + k] : T[q + k] - T[p + k]) / CZ; } J[0] += 1; J[3] += 1; return J; };
  const B = {
    get id() { return id; }, get on() { return !!T; }, slope, cell,
    use(land) { id = land; mid = MID[land] || 0; [R, V] = spanOf(land); N = R * 2 + 1; if (!tables.has(id)) tables.set(id, new Float32Array(N * (V * 2 + 1) * 3).fill(NaN)); T = tables.get(id); return B; },
    /** 決まりの座標 → 見える座標 { x, y, z } */
    to(x, y, z, out) { if (y > ROOF || !T) { out.x = x; out.y = y; out.z = z; return out; } out.x = x + mix(x, z, 0); out.z = z + mix(x, z, 1); out.y = y + mix(x, z, 2); return out; },
    /** 見える座標 → 決まりの座標 { x, z } */
    back(x, z, out) { let u = x, v = z; for (let k = 0; k < 24; k++) { const du = x - mix(u, v, 0) - u, dv = z - mix(u, v, 1) - v; u += du; v += dv; if (Math.abs(du) + Math.abs(dv) < 1e-4) break; } out.x = u; out.z = v; return out; },
    /** 地面の高さ（坂） */ high: (x, z) => (T ? mix(x, z, 2) : 0),
    /** 決まりの向き yaw は、見える座標ではどの向きか。side = 横はばの向きを合わせる（壁の看板） */
    yaw(x, y, z, yaw, side = false) { if (y > ROOF || !T) return yaw; slope(x, z); const s = Math.sin(yaw), c = Math.cos(yaw); if (side) return Math.atan2(-(J[2] * c - J[3] * s), J[0] * c - J[1] * s); return Math.atan2(J[0] * s + J[1] * c, J[2] * s + J[3] * c); },
    /** 坂の傾き [前後, 左右]（回転 x と z に足す） */
    tilt(x, y, z, yaw) { if (y > ROOF || !T) { E[0] = E[1] = 0; return E; } slope(x, z); const s = Math.sin(yaw), c = Math.cos(yaw), fx = J[0] * s + J[1] * c, fz = J[2] * s + J[3] * c, rx = J[0] * c - J[1] * s, rz = J[2] * c - J[3] * s; E[0] = -Math.atan2(J[4] * s + J[5] * c, Math.hypot(fx, fz) || 1); E[1] = Math.atan2(J[4] * c - J[5] * s, Math.hypot(rx, rz) || 1); return E; },
    /** 向き (x, y, z) を、見える座標の向きに直す */
    dir(px, py, pz, x, y, z, out) { if (py > ROOF || !T) { out.x = x; out.y = y; out.z = z; return out; } slope(px, pz); out.x = J[0] * x + J[1] * z; out.y = y + J[4] * x + J[5] * z; out.z = J[2] * x + J[3] * z; return out; },
    /** 地面の、まっすぐ上の向き（長さ 1） */
    up(x, y, z, out) { if (y > ROOF || !T) { out.x = out.z = 0; out.y = 1; return out; } cell(x, z); const d = J[0] * J[3] - J[1] * J[2], a = -(J[3] * J[4] - J[2] * J[5]) / d, b = -(J[0] * J[5] - J[1] * J[4]) / d, l = Math.sqrt(a * a + 1 + b * b); out.x = a / l; out.y = 1 / l; out.z = b / l; return out; },
    /** 目 m から見た「まっすぐな世界」での、p の位置（ねらいを合わせる用。弾はまっすぐ飛び、道は曲がるので、遠いほど差が出る） */
    near(m, p, out) {
      out.y = p.y || 0; if (!T || m.y > ROOF) { out.x = p.x; out.z = p.z; return out; } const dx = p.x + mix(p.x, p.z, 0) - m.x - mix(m.x, m.z, 0), dz = p.z + mix(p.x, p.z, 1) - m.z - mix(m.x, m.z, 1), h = mix(p.x, p.z, 2) - mix(m.x, m.z, 2); slope(m.x, m.z);
      const d = J[0] * J[3] - J[1] * J[2], u = (J[3] * dx - J[1] * dz) / d, v = (J[0] * dz - J[2] * dx) / d; out.x = m.x + u; out.z = m.z + v; out.y += h - J[4] * u - J[5] * v; return out;
    },
    /** near の逆: まっすぐな世界の q → 決まりの座標 */
    far(m, q, out) {
      if (!T || m.y > ROOF) { out.x = q.x; out.y = q.y; out.z = q.z; return out; } const u = q.x - m.x, v = q.z - m.z; slope(m.x, m.z); const x = m.x + mix(m.x, m.z, 0) + J[0] * u + J[1] * v, z = m.z + mix(m.x, m.z, 1) + J[2] * u + J[3] * v, y = q.y + mix(m.x, m.z, 2) + J[4] * u + J[5] * v; B.back(x, z, out); out.y = y - mix(out.x, out.z, 2); return out;
    },
    /** 見える座標の点 → 決まりの座標（高さも） */
    un(p, out) { const { x, y, z } = p; if (!T || y > ROOF + 60) { out.x = x; out.y = y; out.z = z; return out; } B.back(x, z, out); out.y = y - mix(out.x, out.z, 2); return out; },
  };
  return B;
}
export const BEND = createBend();
