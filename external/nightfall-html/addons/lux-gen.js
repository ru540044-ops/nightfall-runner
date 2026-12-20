// 豪華な家の箱の表を作る（純ロジック）。壁・床・窓・屋根・ガレージ・塀。部屋の中身は lux-furnish、並びは lux-layout。
// 箱: [x, 中心の高さ y, z, 幅, 高さ, 奥行, 材質, 固体か]。座標は home-plan と同じ（本体の中心が原点、ドアは +z、ガレージは +x）。
import { WALL_T, BAY_W, GH, tierOf, garageW, colsOf, rowsOf } from './home-tiers.js';
import { layoutOf, roomsOf } from './lux-layout.js';
import { furnish } from './lux-furnish.js';

const DOOR = 1.6, DOOR_H = 2.6;
// 外壁の見た目と厚み（家ごと）
const STYLE = {
  tower: { ext: 'dark', t: 0.4, glass: true, roof: 'concrete' },
  secure: { ext: 'wall', t: 0.4, glass: true, roof: 'dark' },
  shelter: { ext: 'concrete', t: 0.8, glass: false, roof: 'concrete' },
};
export const liftPos = (id) => layoutOf(id).lift;
export const floorY = (id, f) => f * tierOf(id).fh;   // f 階の床の高さ（ローカル）

// 空中の台: 家と庭とガレージを載せる厚い床（歩く面は y=0）。縁に高い手すり（落ちない）、下に光と影（下から見える）
export function deckRect(t) { const m = (t.pad || 0) + 3; return { x0: -t.w / 2 - m, x1: t.w / 2 + garageW(t) + m, z0: -t.d / 2 - m, z1: t.d / 2 + m }; }
function deck(b, t) {
  const r = deckRect(t), W = r.x1 - r.x0, D = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, H = 2.6, th = 0.35;
  b(cx, -1.5, cz, W, 3, D, 'concrete', true); b(cx, -4.2, cz, W - 6, 2.4, D - 6, 'dark'); b(cx, -3.1, cz, W - 1, 0.18, D - 1, 'warm');
  b(cx, H / 2, r.z0 + th / 2, W, H, th, 'dark', true); b(cx, H / 2, r.z1 - th / 2, W, H, th, 'dark', true);
  b(r.x0 + th / 2, H / 2, cz, th, H, D, 'dark', true); b(r.x1 - th / 2, H / 2, cz, th, H, D, 'dark', true);
  b(cx, H + 0.05, r.z0 + th / 2, W, 0.1, th, 'warm'); b(cx, H + 0.05, r.z1 - th / 2, W, 0.1, th, 'warm');
  for (const [x, z] of [[r.x0 + 0.6, r.z0 + 0.6], [r.x1 - 0.6, r.z0 + 0.6], [r.x0 + 0.6, r.z1 - 0.6], [r.x1 - 0.6, r.z1 - 0.6]]) { b(x, 4.2, z, 0.8, 8.4, 0.8, 'dark', true); b(x, 8.6, z, 1.2, 0.4, 1.2, 'warm'); }   // 四隅の灯り柱
}

export function luxBoxes(id) {
  const t = tierOf(id), L = layoutOf(id), S = STYLE[id], out = [];
  const b = (x, y, z, w, h, d, mat, solid = false) => out.push([x, y, z, w, h, d, mat, solid]);
  const { w, d, fh, floors } = t, T = S.t, total = floors * fh, zf = d / 2, zb = -d / 2, gw = garageW(t), gd = t.gd;
  // 床: 1 階は薄い見た目の床、2 階から上は固体の床板（天井も兼ねる）
  b(0, 0.02, 0, w, 0.04, d, 'marble');
  for (let f = 1; f < floors; f++) b(0, f * fh - 0.15, 0, w, 0.3, d, 'marble', true);
  // 外壁（全階ぶん 1 枚）。手前の壁は、玄関のすきま（1 階だけ）を空ける
  b(0, total / 2, zb, w, total, T, S.ext, true); b(-w / 2, total / 2, 0, T, total, d, S.ext, true); b(w / 2, total / 2, 0, T, total, d, S.ext, true);
  b((-w / 2 - 1.3) / 2 - 0.0, total / 2, zf, w / 2 - 1.3, total, T, S.ext, true); b((w / 2 + 1.3) / 2, total / 2, zf, w / 2 - 1.3, total, T, S.ext, true);
  b(0, (DOOR_H + total) / 2, zf, 2.6, total - DOOR_H, T, S.ext, true); b(0, DOOR_H / 2, zf + T / 2 + 0.02, 2.8, DOOR_H + 0.2, 0.04, 'warm');   // 玄関の上と、枠の光
  b(0, total + 0.15, 0, w + 1, 0.3, d + 1, S.roof);
  // 窓（光る帯）: 階ごと。シェルターは窓なし
  if (S.glass) for (let f = 0; f < floors; f++) {
    const y = f * fh + fh * 0.58;
    b(0, y, zb - T / 2 - 0.03, w - 4, 1.7, 0.06, 'glass'); b(-w / 2 - T / 2 - 0.03, y, 0, 0.06, 1.7, d - 4, 'glass'); b(w / 2 + T / 2 + 0.03, y, 0, 0.06, 1.7, d - 4, 'glass');
    if (f > 0) { b(-w / 2 + 3, y, zf + T / 2 + 0.03, 5, 1.7, 0.06, 'glass'); b(w / 2 - 3, y, zf + T / 2 + 0.03, 5, 1.7, 0.06, 'glass'); }
    else { b(-w / 2 + 3.5, y, zf + T / 2 + 0.03, 4, 1.7, 0.06, 'glass'); b(w / 2 - 3.5, y, zf + T / 2 + 0.03, 4, 1.7, 0.06, 'glass'); }
  }
  // 部屋の壁（階ごと）。仕切りと、廊下に向く壁（部屋ごとに戸口。広間は広く開ける）
  const wallH = fh - 0.3, P = 0.2;
  L.floors.forEach((fl, f) => {
    const y0 = f * fh;
    for (const s of fl.strips) {
      const xs = []; let x = -w / 2; for (const [, wd, o] of s.items) { xs.push([x, x + wd, !!(o && o.open)]); x += wd; }
      const zi = s.inner === 's' ? s.z1 : s.z0, zc = (s.z0 + s.z1) / 2;
      for (let i = 1; i < xs.length; i++) b(xs[i][0], y0 + wallH / 2, zc, P, wallH, s.z1 - s.z0, 'wall', true);   // 部屋と部屋の仕切り
      for (const [xa, xb, open] of xs) {
        const c = (xa + xb) / 2, g = open ? Math.max(DOOR, xb - xa - 1.2) : DOOR;
        const seg = (x0, x1) => { if (x1 - x0 > 0.05) b((x0 + x1) / 2, y0 + wallH / 2, zi, x1 - x0, wallH, P, 'wall', true); };
        seg(xa, c - g / 2); seg(c + g / 2, xb);
        b(c, y0 + (DOOR_H + wallH) / 2, zi, g, wallH - DOOR_H, P, 'wall', true);   // 戸口の上
      }
    }
  });
  // 家具
  for (const r of roomsOf(id)) { const y = r.floor * fh; const fl = r.floor; furnish(r.kind, r, y + (fl === 0 ? 0.04 : 0.0), fh, b); }
  // エレベーター: 各階の乗り場（光る床）と、外から見える光の柱
  if (L.lift) { for (let f = 0; f < floors; f++) { b(L.lift.x, f * fh + 0.05, L.lift.z, 1.9, 0.08, 1.9, 'term'); b(L.lift.x, f * fh + 2.6, L.lift.z - 1.0, 1.9, 0.12, 0.08, 'warm'); } }
  // ガレージ（東側）。台数は cols 列 × rows 行
  const cols = colsOf(t), rows = rowsOf(t), gz0 = zf - gd, gh = GH;
  b(w / 2 + gw / 2, 0.02, zf - gd / 2, gw, 0.05, gd, 'metal');
  b(w / 2 + gw / 2, gh / 2, gz0, gw, gh, WALL_T, 'concrete', true); b(w / 2 + gw, gh / 2, zf - gd / 2, WALL_T, gh, gd, 'concrete', true);
  b(w / 2 + gw / 2, gh + 0.15, zf - gd / 2, gw + 0.6, 0.3, gd + 0.6, 'roof'); b(w / 2 + gw / 2, gh - 0.35, zf, gw, 0.5, 0.25, 'dark');
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) b(w / 2 + WALL_T + (c + 0.5) * BAY_W, 0.07, zf - gd / 2 + (r - (rows - 1) / 2) * 7 - 0.2, 0.12, 0.02, 5.5, 'warm');   // 区画の光る線
  b(w / 2 + 0.9, 0.6, gz0 + 0.45, 0.9, 1.2, 0.6, 'metal', true); b(w / 2 + 0.9, 1.0, gz0 + 0.78, 0.72, 0.5, 0.05, 'term');   // 端末（home-plan の terminal と同じ位置）
  // 家ごとの飾り
  if (id === 'tower') { b(0, total + 0.5, 0, 12, 0.4, 12, 'concrete', true); b(0, total + 0.72, 0, 8, 0.05, 8, 'warm'); b(0, total + 4, -d / 2 + 1, 0.3, 7, 0.3, 'metal'); b(0, total + 7.6, -d / 2 + 1, 0.9, 0.5, 0.9, 'term'); }
  if (id === 'secure') {
    const x0 = -w / 2 - 3.5, x1 = w / 2 + gw + 3.5, z0 = zb - 3.5, z1 = zf + 4.5, H = 3.4, th = 0.5;   // 塀（手前の中央に門のすきま 6 m）
    b((x0 + x1) / 2, H / 2, z0, x1 - x0, H, th, 'concrete', true); b(x0, H / 2, (z0 + z1) / 2, th, H, z1 - z0, 'concrete', true); b(x1, H / 2, (z0 + z1) / 2, th, H, z1 - z0, 'concrete', true);
    const g0 = w / 2 + 1, g1 = w / 2 + gw - 1;   // 門のすきま（玄関の前 6 m と、ガレージの前）
    b((x0 - 3) / 2, H / 2, z1, -3 - x0, H, th, 'concrete', true); b((3 + g0) / 2, H / 2, z1, g0 - 3, H, th, 'concrete', true); b((g1 + x1) / 2, H / 2, z1, x1 - g1, H, th, 'concrete', true);
    for (const x of [-3.4, 3.4]) { b(x, 2, z1, 0.8, 4, 0.8, 'dark', true); b(x, 4.15, z1, 1.0, 0.3, 1.0, 'warm'); }
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { b(x, 3, z, 1.4, 6, 1.4, 'dark', true); b(x, 6.2, z, 1.8, 0.5, 1.8, 'warm'); }   // 見張りの塔
    b(0, 12.4, 0, 3, 0.4, 3, 'dark'); for (let i = 0; i < 6; i++) b(-w / 2 + 4 + i * 5, 2 * fh + 0.45, -d / 2 + 4, 4, 0.2, 2.2, 'dark');   // 屋上の太陽光パネル
  }
  if (id === 'shelter') {
    b(0, total + 1.6, 0, w + 4, 3.2, d + 4, 'earth'); b(0, total + 3.4, 0, w - 4, 1, d - 4, 'earth');   // 土をかぶった屋根
    b(0, 2.4, zf + T / 2 + 0.06, 4.4, 4.8, 0.12, 'metal'); b(0, 2.4, zf + T / 2 + 0.14, 3.0, 3.6, 0.05, 'dark'); b(0, 5.0, zf + T / 2 + 0.1, 4.0, 0.2, 0.1, 'warm');   // 鉄の大扉
    for (const x of [-12, 12]) { b(x, total + 5, 0, 0.5, 3.2, 0.5, 'metal'); b(x, total + 6.8, 0, 1.2, 0.3, 1.2, 'metal'); }   // 換気口
  }
  b(w / 2 + gw + 1.2, 6, zf + 0.5, 0.3, 12, 0.3, 'metal'); b(w / 2 + gw + 1.2, 12.2, zf + 0.5, 0.9, 0.5, 0.9, 'term');   // 目印の柱
  if (t.elev) deck(b, t);
  return out;
}
