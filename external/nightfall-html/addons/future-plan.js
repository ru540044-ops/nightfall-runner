// 未来の街の置き場所（純ロジック）: 光る線・立体の広告・ガラスの壁・空の道。街のビルの位置と高さを読んで、上に重ねる物を決める。
// 場所ごとの違いは座標から決めるので、離れて戻っても同じ所に同じ物がある。当たり判定は 1 つも足さない。
export const CELL = [24, 26], GROUND = -18;
export const REACH = { many: { line: 112, sign: 130, wall: 112 }, few: { line: 64, sign: 90, wall: 80 }, off: { line: 0, sign: 0, wall: 0 } };
export const CAP = { line: 1300, sign: 56, wall: 420 };
/** 光の色: 水色・青・紫・桃・橙・緑 */
export const TINTS = [[0.12, 0.85, 1], [0.16, 0.42, 1], [0.55, 0.28, 1], [1, 0.2, 0.62], [1, 0.52, 0.12], [0.2, 1, 0.55]];
export const SIGN_WIDE = 6, SIGN_TALL = 12;   // 広告の絵の数: 横長 / たて長
const frac = (v) => v - Math.floor(v);
export const hash = (i, j, k = 0) => frac(Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453);
/** ビルごとの色。水色と青が多く、ところどころ別の色 */
export const tintOf = (i, j) => { const h = hash(i, j, 3); return h < 0.42 ? 0 : h < 0.68 ? 1 : h < 0.82 ? 2 : h < 0.9 ? 3 : h < 0.97 ? 4 : 5; };

/** まわりのマス [i, j]（中心が r m 以内）。近い順 */
export function cellsNear(x, z, r) {
  const out = [], a = Math.ceil(r / CELL[0]) + 1, b = Math.ceil(r / CELL[1]) + 1, ci = Math.round(x / CELL[0]), cj = Math.round(z / CELL[1]);
  for (let i = ci - a; i <= ci + a; i++) for (let j = cj - b; j <= cj + b; j++) { const d = Math.hypot(i * CELL[0] - x, j * CELL[1] - z); if (d <= r) out.push([i, j, d]); }
  return out.sort((p, q) => p[2] - q[2]);
}
/** ビル 1 つを飾る。c = { x, z, w, d, y 屋上の高さ, kind, out ガラスを壁から離す幅, bare ガラスを付けない面（はしごのある面）} */
function dress(c, i, j, dist, stage, R, { lines, signs, walls }) {
  const line = (...a) => { if (lines.length < CAP.line) lines.push(a); }, h = (k) => hash(i, j, k), t = tintOf(i, j), top = c.y, H = top - GROUND, hw = c.w / 2, hd = c.d / 2, o = c.out || 0.2;
  if (stage >= 3 && dist <= R.line) {   // 屋上のふちと、角
    const e = 0.24; for (const s of [-1, 1]) { line(c.x, top - 0.3, c.z + s * (hd + e), 0, c.w + e * 2, 0.15, t); line(c.x + s * (hw + e), top - 0.3, c.z, 2, c.d + e * 2, 0.15, t); for (const q of [-1, 1]) line(c.x + s * (hw + 0.1), GROUND + H / 2, c.z + q * (hd + 0.1), 1, H - 0.6, 0.12, t); }
  }
  if (dist <= R.sign && signs.length < CAP.sign && (stage >= 2 || h(4) < 0.4)) {   // 段階 1 は、たて長の看板が少しだけ
    const k = h(5), side = h(6) < 0.5 ? -1 : 1, alongX = h(7) < 0.5, wide = Math.floor(h(8) * SIGN_WIDE);
    if (k < 0.3 && H > 9) {   // たて長: 壁から道へつき出す
      const hh = Math.min(11, H * 0.6, H - 4.4), ww = hh / 4, y = top - hh / 2 - 1.2, off = ww / 2 + o + 0.25, pic = SIGN_WIDE + Math.floor(h(8) * SIGN_TALL);
      signs.push(alongX ? [c.x + side * (hw + off), y, c.z + (h(9) - 0.5) * (c.d - 5), 0, ww, hh, pic, 0] : [c.x + (h(9) - 0.5) * (c.w - 5), y, c.z + side * (hd + off), Math.PI / 2, ww, hh, pic, 0]);
    } else if (stage < 2) { /* 横長は段階 2 から */ } else if (k > 0.8 && !c.kind) signs.push([c.x, top + 7.2, c.z, h(10) * 6.28, 10, 5, wide, 1]);   // 屋上の上で、ゆっくり回る
    else if (k > 0.6 && H > 12) { const ww = Math.min(9, (alongX ? c.d : c.w) - 5), f = o + 0.2; signs.push(alongX ? [c.x + side * (hw + f), top - 1.4 - ww / 4, c.z, side * Math.PI / 2, ww, ww / 2, wide, 0] : [c.x, top - 1.4 - ww / 4, c.z + side * (hd + f), side > 0 ? 0 : Math.PI, ww, ww / 2, wide, 0]); }
  }
  if (stage >= 5 && dist <= R.wall && walls.length + 4 <= CAP.wall) {   // 壁: 1 階の店先（2.6 m）は残し、その上をガラスにする
    const lo = GROUND + 2.6, hh = top - 0.52 - lo, y = lo + hh / 2, no = c.bare || ''; if (hh > 2) for (const s of [-1, 1]) {
      if (!no.includes(s > 0 ? 'S' : 'N')) walls.push([c.x, y, c.z + s * (hd + o), s > 0 ? 0 : Math.PI, c.w + o * 2, hh, h(11 + s), t]);
      if (!no.includes(s > 0 ? 'E' : 'W')) walls.push([c.x + s * (hw + o), y, c.z, s * Math.PI / 2, c.d + o * 2, hh, h(14 + s), t]);
    }
  }
}
/**
 * 段階に応じて置く物。cell(i, j) = ビル { x, z, w, d, y 屋上の高さ, park, kind } か null（集落・大きな場所・道）、road(i, j) = 高速道路 { v, h } か null、extra = マスに無いビル（最初の屋上の道）
 * 返り値: lines [x, y, z, 向き 0=x 1=y 2=z, 長さ, 太さ, 色] / signs [x, y, z, 向き, 幅, 高さ, 絵の番号, 1 = 回る] / walls [x, y, z, 向き, 幅, 高さ, 種, 色]
 */
export function planCity({ x, z, stage, show = 'many', cell, road = () => null, extra = [] }) {
  const R = REACH[show] || REACH.many, out = { lines: [], signs: [], walls: [] }; if (stage < 1 || !R.line) return out;
  const line = (...a) => { if (out.lines.length < CAP.line) out.lines.push(a); }, far = Math.max(R.line, R.sign, R.wall);
  for (const [i, j, dist] of cellsNear(x, z, far)) {
    const c = cell(i, j), cx = i * CELL[0], cz = j * CELL[1];
    if (dist <= R.line) {   // 道のふち: ビルのある所の小道だけ。交差点はあける
      if (c || cell(i + 1, j)) for (const s of [-1, 1]) line(cx + 12 + s * 3.35, GROUND + 0.05, cz, 2, 18, 0.11, 0);
      if (c || cell(i, j + 1)) for (const s of [-1, 1]) line(cx, GROUND + 0.05, cz + 13 + s * 2.5, 0, 14.6, 0.11, 0);
      const r = road(i, j); if (r && !(r.v && r.h) && !(r.v ? (road(i - 1, j) || {}).v : (road(i, j - 1) || {}).h)) for (const s of [-1, 1]) { if (r.v) line(cx + 12 + s * 16.55, GROUND + 0.98, cz, 2, 19, 0.12, s > 0 ? 4 : 0); else line(cx, GROUND + 0.98, cz + 13 + s * 16.55, 0, 17, 0.12, s > 0 ? 4 : 0); }
    }
    if (c && !c.park) dress(c, i, j, dist, stage, R, out);
  }
  for (const c of extra) { const d = Math.hypot(c.x - x, c.z - z); if (d <= far) dress(c, Math.round(c.x), Math.round(c.z), d, stage, R, out); }
  return out;
}
/** 最初の屋上の道の、手作りのビル 14 棟（下の端が地面よりずっと深い箱）。窓の出っぱりが大きいので、ガラスは壁から離す。はしごのある面は付けない */
export function oldBlocks(solids, ladders = []) {
  return solids.filter((q) => q.y < -30 && q.X - q.x > 10 && q.Z - q.z > 10 && q.Y < 20).map((q) => {
    const at = (l) => l.x > q.x - 1.5 && l.x < q.X + 1.5 && l.z > q.z - 1.5 && l.z < q.Z + 1.5, bare = ladders.filter(at).map((l) => (l.nz > 0.5 ? 'S' : l.nz < -0.5 ? 'N' : l.nx > 0 ? 'E' : 'W')).join('');
    return { x: (q.x + q.X) / 2, z: (q.z + q.Z) / 2, w: q.X - q.x, d: q.Z - q.z, y: q.Y, out: 0.62, bare };
  });
}

/** 空の道: 小道のまん中の真上を通る。高さは、いちばん高い屋上（16）より上で、縦と横がぶつからない。自宅の塔（x −20〜0、z −80〜−60）は通らない */
export const LANES = { x: { step: 72, off: 12, y: [21, 27] }, z: { step: 78, off: 39, y: [24, 31] } };
const SPAN = 280;
/** 空の車 n 番目の、時刻 t の場所。プレイヤーのまわり 280 m の中を、道にそって走り続ける。返り値は out に書く: { x, y, z, yaw, kind 0 車 1 電車 } */
export function carAt(n, t, px, pz, out = {}) {
  const train = n < 7, axis = train ? 1 : n % 2, L = axis ? LANES.z : LANES.x, slot = train ? 0 : (Math.floor(n / 2) % 3) - 1, q = axis ? pz : px, along = axis ? px : pz;
  const lane = Math.round((q - L.off) / L.step) + slot, dir = hash(lane, axis, 21) < 0.5 ? -1 : 1, v = train ? 26 : 17 + hash(n, 1, 22) * 12, side = train ? 0 : (hash(n, 2, 23) < 0.5 ? -2.4 : 2.4);
  const s0 = (train ? 0 : hash(n, 3, 24) * SPAN) + dir * v * t - (train ? dir * n * 7.4 : 0), s = along + (((s0 - along) % SPAN) + SPAN * 1.5) % SPAN - SPAN / 2, y = L.y[Math.abs(lane) % 2] + (train ? 9 : side > 0 ? 1.8 : 0), c = L.off + lane * L.step + side;
  out.x = axis ? s : c; out.z = axis ? c : s; out.y = y; out.yaw = axis ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : dir > 0 ? 0 : Math.PI; out.kind = train ? 1 : 0; out.edge = Math.min(1, (SPAN / 2 - Math.abs(s - along)) / 18); return out;
}
/** 空の車を消す強さ（0 = 消す）。集落や大きな場所の上は通らない（高い建物があるため）。boxes = [{ x0, x1, z0, z1 }] */
export function clearSky(boxes, x, z, far = 14, fade = 14) { let m = 1; for (const b of boxes) { const d = Math.max(b.x0 - x, x - b.x1, b.z0 - z, z - b.z1); if (d < far + fade) m = Math.min(m, Math.max(0, (d - far) / fade)); } return m; }
/** ドローン k（0〜3）の、プレイヤーから見た場所 */
export const droneAt = (k, t) => { const a = t * 0.35 + k * 1.5708, r = 9 + 2.4 * Math.sin(t * 0.21 + k * 2); return [Math.cos(a) * r, 6.2 + Math.sin(t * 0.9 + k * 1.7) * 0.5 + k * 0.45, Math.sin(a) * r]; };
/** 印を付ける敵: 近い順に n 体 */
export function spotted(agents, p, n = 8, r = 30) { const l = []; for (const a of agents || []) { if (a.dead || a.gone) continue; const d = Math.hypot(a.p.x - p.x, a.p.y - p.y, a.p.z - p.z); if (d < r) l.push([d, a]); } return l.sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]); }
/** しびれさせる敵: いちばん近い「歩くゾンビ」だけ */
export const slowOne = (agents, p, r = 20) => spotted(agents, p, 40, r).find((a) => a.type === 'walker' && !a.boss && !a.night && !a.ruinBig) || null;
