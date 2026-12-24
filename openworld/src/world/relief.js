// 土地の形（純ロジック）: 道の曲がり D と、地面の高さ H。どちらも「決まりの座標」（まっすぐで平らなマス目）で決め、描く時にだけ足す。
// 街のまん中（原点のまわり）は、まっすぐで平らなまま。空港や港のように、まっすぐでないと困る所は STILL に書く。
export const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (i, j, s) => { let h = (Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1) ^ Math.imul(s + 1, 0x9e3779b1)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
/** なめらかな乱数の面 0..1 */
export function noise(x, y, s = 0) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10), a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
/** 尾根のある山の形 0..1 */
export function ridges(x, y, s = 0, n = 5) { let a = 0.5, f = 1, o = 0, w = 1; for (let k = 0; k < n; k++) { const q = 1 - Math.abs(noise(x * f, y * f, s + k) * 2 - 1), r = q * q * w; o += r * a; w = Math.min(1, r * 1.6); a *= 0.5; f *= 2.07; } return Math.min(1, o * 1.08); }
const rect = (u, v, [x0, x1, z0, z1]) => Math.hypot(Math.max(x0 - u, 0, u - x1), Math.max(z0 - v, 0, v - z1)), TAU = Math.PI * 2;
const wave = (t, len, p) => Math.sin((t / len) * TAU + p);

/** 日本: 南が海、西と北が山 */
const JP = {
  // [範囲, なじむ幅]。中は、まっすぐで水平
  still: [[[560, 1460, -1470, -1110], 620], [[-1090, -780, -530, -90], 420], [[-200, 200, -1470, -1110], 360], [[2030, 4900, 380, 2080], 520], [[-20, 460, -2620, -2420], 420], [[-1704, -1608, -4901, -4823], 280]],
  bend(u, v, o) {
    o[0] = 58 * wave(v, 2700, 0.6) + 17 * wave(v + u * 0.35, 1080, 2.1) + 80 * wave(v, 7200, 0.2); o[1] = -50 * wave(u, 2500, 1.1) + 15 * wave(u - v * 0.3, 960, 0.4) - 75 * wave(u, 6800, 0.9);
  },
  /** 海ぞい・川ぞいは低く平ら。丘は町の中で高さ 25 m ほど */
  high(u, v) {
    const low = step(1500, 700, v) * step(40, 560, Math.abs(v - 832)), hill = 7.5 * wave(u + v * 0.4, 1180, 0.5) + 5 * wave(v - u * 0.3, 830, 1.9) + 11 * wave(u * 0.7 - v, 2900, 2.6) + 21;
    const wild = JP.wild(u, v), m = wild > 0 ? wild * (70 + 640 * ridges(u / 2300 + 7.3, v / 2300 + 2.1, 11)) : 0;
    return Math.max(0, hill) * low + m;
  },
  /** 山の深さ 0..1（0 = 町や田んぼ） */
  wild: (u, v) => Math.max(step(-3700, -5700, u) * step(2300, 1000, v), step(-3500, -5900, v), step(5300, 8200, u) * step(1500, -500, v) * 0.7),
  /** 海（0 = 陸、1 = 深い） */ sea: (u, v) => step(0, 260, v - coastJp(u)),
  peak: { x: -5200, z: -17500, h: 2650, r: 8200 },
};
/** 日本の海岸線 v（南が海）。街区の行に合わせた段と、その間のなめらかな岬 */
const SHORE = [[-1440, 1924, 1768], [-720, 1768, 1612], [0, 1612, 1456], [1440, 1456, 2080]];
export function coastJp(u) { let v = SHORE[0][1]; for (const [x, a, b] of SHORE) v += (b - a) * step(x - 60, x + 60, u); return v; }

/** 岩山の、段になった形 */
const mesa = (r) => { const q = r * 5, i = Math.floor(q); return (i + step(0.55, 0.95, q - i)) / 5; };
/** アメリカの海岸線 u（西が海） */
export const coastUs = (v) => -1140 - 70 * wave(v, 3300, 0.4) * step(1500, 2600, Math.abs(v)) + 260 * step(1700, 4200, -v);
/** アメリカ: 西が海、北が丘、東が赤い砂漠の山 */
const US = {
  still: [[[560, 1360, 610, 1360], 520], [[-1090, -740, 810, 1370], 380], [[-880, -660, -640, -500], 320]],
  bend(u, v, o) { o[0] = 58 * wave(v, 2700, 1.2) + 18 * wave(v - u * 0.3, 1150, 0.7) + 80 * wave(v, 7600, 0.5); o[1] = -50 * wave(u, 2450, 0.3) + 17 * wave(u + v * 0.3, 1040, 2.4) - 70 * wave(u, 7000, 1.4); },
  high(u, v) {
    const low = step(-960, -380, u) * step(1500, 900, v + Math.max(0, -u - 500)), hill = 8 * wave(u - v * 0.35, 1240, 1.4) + 5.5 * wave(v + u * 0.3, 870, 0.3) + 11 * wave(u + v * 0.6, 3100, 0.9) + 22;
    const wild = US.wild(u, v), r = wild > 0 ? ridges(u / 2500 + 3.7, v / 2500 + 9.4, 31) : 0;
    return Math.max(0, hill) * low + wild * (60 + 580 * (u > 2600 ? mesa(r) : r));
  },
  wild: (u, v) => Math.max(step(-3300, -6000, v) * step(-1400, 100, u + 600), step(3500, 6400, u)),
  sea: (u, v) => step(0, 300, coastUs(v) - u), peak: { x: 15500, z: -9000, h: 1900, r: 7600 },
};
export const RELIEF = { jp: JP, us: US };
const Q = [0, 0], C = [0, 0];
/** 決まりの座標 (u, v) の、曲がり [横, たて] と高さ → o */
export function reliefAt(id, u, v, o) {
  const L = RELIEF[id], r = Math.hypot(u, v), env = step(240, 1300, r); let h = L.high(u, v) * step(200, 1100, r); L.bend(u, v, Q); let x = Q[0] * env, z = Q[1] * env;
  for (const [box, soft] of L.still) { const d = rect(u, v, box); if (d >= soft) continue; const w = 1 - step(0, soft, d), cu = (box[0] + box[1]) / 2, cv = (box[2] + box[3]) / 2, e = step(240, 1300, Math.hypot(cu, cv)); L.bend(cu, cv, C); x += (C[0] * e - x) * w; z += (C[1] * e - z) * w; h += ((L.level ? L.level(cu, cv) : Math.max(0, L.high(cu, cv))) * step(200, 1100, Math.hypot(cu, cv)) - h) * w; }
  o[0] = x; o[1] = z; o[2] = h; return o;
}
