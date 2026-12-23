// 北と南の山なみの高さ（純ロジック）。描く形・木・当たり判定が、同じ式を使う
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, S = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
export function noise(x, z) { const i = Math.floor(x), j = Math.floor(z), a = S(x - i), b = S(z - j); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; }
/** o = { zone: { x0, x1, z1 } 丘の地区, north 北の端の山が始まる z, south 南の端, west 海の手前の x } */
export function makeRidge({ zone, north, south, west }) {
  return (x, z) => {
    const d = Math.max(Math.min(zone.z1 - 66 - z, x - zone.x0 - 12, zone.x1 - 12 - x), north - z, z - south); if (d <= 0) return 0; const w = S((x - west) / 200); if (w <= 0) return 0;
    const big = noise(x / 190 + 7.3, z / 170 + 2.1), rib = 1 - Math.abs(noise(x / 74 + 3.7, z / 96) * 2 - 1), small = noise(x / 27, z / 27); return w * S(d / 185) * (24 + 62 * big + 20 * rib + 5 * small);
  };
}
