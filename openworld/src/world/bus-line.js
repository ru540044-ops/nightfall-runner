// 路線バスの道すじと停留所（純ロジック）。大通りを 1 周して、右回りと左回りがある
import { chargeAt } from './charge.js';
import { siteAt } from './shop/brands.js';

// corners = 角の交差点。stops = [辺の番号, 角から何マス目（アメリカは街区）, 名前]
export const LINES = {
  jp: { name: '星渡 中央循環', fare: 230, kind: 'bus', cell: 1, corners: [[-22, 0], [22, 0], [22, 20], [-22, 20]], stops: [[0, 3, 'つつじ台'], [0, 11, '西さくら通り'], [0, 16, '中央病院前'], [0, 23, '星渡交差点'], [0, 31, '市役所前'], [0, 39, '東さくら通り'], [1, 6, '東町二丁目'], [1, 13, '東町公園'], [2, 5, 'ひばり台'], [2, 15, '南台小学校前'], [2, 27, '南台'], [2, 37, '緑が丘'], [3, 7, '西町'], [3, 14, '西町一丁目']] },
  us: { name: 'ダウンタウン・ループ', fare: 340, kind: 'usbus', cell: 4, corners: [[-24, -16], [0, -16], [0, 20], [-24, 20]], stops: [[0, 1, 'パイン通り'], [0, 4, 'ユニオン広場'], [1, 1, 'ノース・メイン'], [1, 3, 'シティ・センター'], [1, 5, 'シビック・プラザ'], [1, 7, 'サウス・メイン'], [2, 1, 'マーケット通り'], [2, 4, 'フェリー通り'], [3, 1, 'ウエストサイド'], [3, 3, 'パーム・コート'], [3, 5, 'オリーブ通り'], [3, 7, 'サンセット坂下']] },
};
const DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1], dirOf = ([a, b], [c, d]) => (c > a ? 0 : c < a ? 2 : d > b ? 1 : 3);
/** 角をたどる、マスごとの並び [[a, b, 向き]] */
export function walkOf(corners) { const out = []; corners.forEach((p, i) => { const q = corners[(i + 1) % corners.length], d = dirOf(p, q), n = Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]); for (let k = 0; k < n; k++) out.push([p[0] + DX[d] * k, p[1] + DZ[d] * k, d]); }); return out; }
/** そのマスの道ばた（side = 向き d の、歩道の側）に、停留所を置けるか */
function room(id, R, a, b, d) {
  const p = R.node(a, b), q = R.to(p, d), w = d % 2 ? [p, q].sort((s, t) => s.b - t.b) : [p, q].sort((s, t) => s.a - t.a), cross = (n) => (d % 2 ? n.h : n.v); if (p.arm[d] !== 3 || cross(p) > 2 || cross(q) > 2) return false;
  if (id === 'us') return true; const [l, r] = w, north = d === 0, east = d === 3, cell = d % 2 ? [east ? l.a : l.a - 1, l.b] : [l.a, north ? l.b - 1 : l.b]; if (siteAt('jp', ...cell) || chargeAt('jp', ...cell)) return false; return d % 2 ? true : north ? !l.sig : !r.sig;   // 店の入口と、横断歩道をさける
}
/** 停留所の並び [{ name, a, b, d, along, x, z 車線の上, px, pz, yaw 屋根の場所, i 並びの番号 }]。back = 逆回り */
export function stopsOf(id, R, back = false) {
  const L = LINES[id], N = L.cell, H = R.HALF[3], off = id === 'jp' ? H + 1.3 : H + 2.8, n = L.corners.length;
  const list = L.stops.map(([e, k, name]) => {
    const p = L.corners[e], q = L.corners[(e + 1) % n], f = dirOf(p, q), d = back ? (f + 2) % 4 : f, len = (Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1])) / N; let a = 0, b = 0, ok = false; for (const t of [0, 1, -1, 2, -2, 3, -3]) { const c = k + t; if (c < 0 || c >= len) continue; a = p[0] + DX[f] * c * N; b = p[1] + DZ[f] * c * N; if (back && N === 1) { a += DX[f]; b += DZ[f]; } if (room(id, R, a, b, d)) { ok = true; break; } }
    // 角から何 m か（木と街灯をさけた所）。日本は進む向きに、アメリカは街区の西・北の端から数える
    const node = R.node(a, b), base = N === 1 ? [node.x + DX[d] * (d === 1 ? 15.1 : d === 3 ? R.CZ - 15.1 : 7), node.z + DZ[d] * (d === 1 ? 15.1 : d === 3 ? R.CZ - 15.1 : 7)] : [node.x + DX[f] * (f >= 2 ? BWD(R, f) - 23 : 23), node.z + DZ[f] * (f >= 2 ? BWD(R, f) - 23 : 23)], o = R.lanes(3)[1] * R.side, u = DZ[d] * R.side, v = -DX[d] * R.side;
    return { name, d, ok, x: base[0] + DZ[d] * o, z: base[1] - DX[d] * o, px: base[0] + u * off, pz: base[1] + v * off, yaw: Math.atan2(-u, -v) };
  }); return back ? list.reverse() : list;
}
/** 街区の長さ */
const BWD = (R, f) => (f % 2 ? R.CZ : R.CX) * 4;
let memo = {};
/** 区画の中の停留所の屋根（配置用） */
export function shelters(id, R) { return (memo[id] ||= [false, true].flatMap((b) => stopsOf(id, R, b))); }
