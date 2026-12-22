// 広げた街の範囲・高速道路・新しい場所の「どのマスか」を決める計算（純ロジック）。
// 1 マス = 24 × 26 m。マス (i, j) は x: i*24±12、z: j*26±13。もとの街は |i|≤41・|j|≤38 で、その中は 1 マスも変えない。
export const CX = 24, CZ = 26, GY = -18;
export const OLD = { i: 41, j: 38 }, NEW = { i: 83, j: 76 };
export const BOUNDS = { x0: -(NEW.i * CX + 12), x1: NEW.i * CX + 12, z0: -(NEW.j * CZ + 13), z1: NEW.j * CZ + 13 };

// 新しい場所。i0..i1・j0..j1 のマスには、ふつうの建物を置かない
export const PLACES = [
  { id: 'airport', name: '封鎖空港', en: 'AIRPORT', i0: 48, i1: 77, j0: -20, j1: -2, map: '#6f7681', pad: [1236, -92] },
  { id: 'port', name: '第4コンテナ港', en: 'CONTAINER PORT', i0: 2, i1: 26, j0: 46, j1: 64, map: '#3f6f86', pad: [66, 1212] },
  { id: 'factory', name: '鉄錆工場地帯', en: 'IRONWORKS', i0: -76, i1: -50, j0: 1, j1: 17, map: '#8a5a3a', pad: [-1230, 40] },
  { id: 'hospital', name: '中央病院・封鎖線', en: 'QUARANTINE LINE', i0: -17, i1: -1, j0: -62, j1: -46, map: '#a9b7b9', pad: [-60, -1240] },
  { id: 'forest', name: '見晴らしの森', en: 'LOOKOUT WOODS', i0: -79, i1: -52, j0: 46, j1: 72, map: '#3c6a38', pad: [-1290, 1230] },
].map((p) => { const x0 = p.i0 * CX - 12, x1 = p.i1 * CX + 12, z0 = p.j0 * CZ - 13, z1 = p.j1 * CZ + 13; return { ...p, x0, x1, z0, z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2 }; });

const inA = (v, a, b) => v >= a && v <= b;
/** 高速道路のマス。v = 南北（z 方向）に走る / h = 東西（x 方向）に走る。両方 = 交差点。どれも 2 マス幅（48 m、車道 30 m） */
export function roadAt(i, j) {
  const a = Math.abs(i), b = Math.abs(j);
  const v = (inA(a, 42, 43) && b <= 40) || (inA(a, 80, 81) && b <= 74) || (inA(i, 0, 1) && inA(b, 39, 74));
  const h = (inA(b, 39, 40) && a <= 43) || (inA(b, 73, 74) && a <= 81) || (inA(j, -1, 0) && inA(a, 42, 81));
  return v || h ? { v, h } : null;
}
export const placeCell = (i, j) => PLACES.find((p) => i >= p.i0 && i <= p.i1 && j >= p.j0 && j <= p.j1) || null;
export const placeAt = (x, z, pad = 0) => PLACES.find((p) => x > p.x0 - pad && x < p.x1 + pad && z > p.z0 - pad && z < p.z1 + pad) || null;
/** ふつうの建物・小道を置かないマスか */
export const open = (i, j) => (Math.abs(i) > OLD.i || Math.abs(j) > OLD.j) && !!(roadAt(i, j) || placeCell(i, j));
/** 車道の中心線。i / j はその道の小さい方のマス番号 */
export const roadCenter = (lead, size) => lead * size + size / 2;
export const cellOf = (x, z) => [Math.round(x / CX), Math.round(z / CZ)];

/** 地図・ミニマップに描く道の帯 [x, z, w, d]（車道の幅だけ） */
export const ROADS = (() => {
  const W = 30, out = [], v = (x, z0, z1) => out.push([x - W / 2, z0, W, z1 - z0]), h = (z, x0, x1) => out.push([x0, z - W / 2, x1 - x0, W]);
  for (const s of [-1, 1]) {
    v(s * 1020, -1042, 1042); h(s * 1027, -1035, 1035); v(s * 1932, -1926, 1926); h(s * 1911, -1947, 1947);
    if (s > 0) { h(-13, 1005, 1947); v(12, 1012, 1926); } else { h(-13, -1947, -1005); v(12, -1926, -1012); }
  }
  return out;
})();

/** 外側に足す UV 拠点のマス。rr = 本体の乱数（番号から決まる）、taken = もう拠点のマスか、keep = 残す割合。もとの街の中は 1 つも足さない */
export function outerPads(rr, taken, keep = 0.36) {
  const out = [];
  for (let n = -10; n <= 9; n++) for (let t = -10; t <= 9; t++) {
    const e = rr(n, t, 7), i = n * 9 + 2 + Math.floor(e() * 5), j = t * 8 + 2 + Math.floor(e() * 4), kind = e(), k = e();
    if ((Math.abs(i) <= OLD.i + 2 && Math.abs(j) <= OLD.j + 2) || Math.abs(i) > NEW.i - 1 || Math.abs(j) > NEW.j - 1 || k > keep || open(i, j) || taken(i, j)) continue;
    out.push([i, j, kind < 0.55 ? 'roof' : kind < 0.85 ? 'street' : 'tall']);
  }
  return out;
}
