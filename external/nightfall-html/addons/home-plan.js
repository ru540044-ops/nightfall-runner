// 自宅の設計（純ロジック。DOM・three に触らない）。座標は「家の中心が原点、ドアは +z 側、ガレージは +x 側（東）」の相対座標。
// 世界へ置くときは (ox, oz) を足すだけ（回転なし。箱だけなので当たり判定は軸に沿った箱で足りる）。
export const WALL_T = 0.3;                 // 壁の厚み
export const BAY_W = 5;               // ガレージ 1 台ぶんの幅
export const TIERS = [
  { id: 's', name: '自宅（小）', price: 0, w: 14, d: 11, h: 3.4, bays: 1, storage: 20, gd: 9 },
  { id: 'm', name: '自宅（中）', price: 3000, w: 20, d: 14, h: 3.6, bays: 2, storage: 40, gd: 10 },
  { id: 'l', name: '自宅（大）', price: 12000, w: 28, d: 18, h: 3.8, bays: 4, storage: 80, gd: 12 },
];
export const tierOf = (id) => TIERS.find((t) => t.id === id) || TIERS[0];
export const nextTier = (id) => TIERS[TIERS.findIndex((t) => t.id === tierOf(id).id) + 1] || null;
export const garageW = (t) => t.bays * BAY_W + 2 * WALL_T;
export const GH = 4.4;                // ガレージの天井の高さ（大型トラックが入る）

// 家と庭ぜんぶの外枠（ローカル座標）。安全地帯・置き場所の判定に使う
export function plot(id, margin = 0) {
  const t = tierOf(id);
  return { x0: -t.w / 2 - margin, x1: t.w / 2 + garageW(t) + margin, z0: -t.d / 2 - margin, z1: t.d / 2 + margin };
}
export function inside(id, home, x, z, margin = 1.5) {
  const p = plot(id, margin); const lx = x - home.x, lz = z - home.z;
  return lx >= p.x0 && lx <= p.x1 && lz >= p.z0 && lz <= p.z1;
}
// 乗り物を置く場所（ガレージの 1 台ぶんずつ。ローカル座標）。yaw はドアのほうを向く
export function bays(id) {
  const t = tierOf(id), z = t.d / 2 - t.gd / 2 - 0.2;
  return Array.from({ length: t.bays }, (_, i) => ({ x: t.w / 2 + WALL_T + (i + 0.5) * BAY_W, z, yaw: 0 }));
}
export const terminal = (id) => { const t = tierOf(id); return { x: t.w / 2 + 0.9, z: t.d / 2 - t.gd + 1.2 }; };   // 端末の前に立つ位置
export const doorFront = (id) => ({ x: 0, z: tierOf(id).d / 2 + 2.6 });                                            // 「帰る」で着く位置（ドアの前）
export const bedSpot = (id) => { const t = tierOf(id); return { x: -t.w / 2 + 2.2, z: -t.d / 2 + 2 }; };

// 箱の表: [x, 中心の高さ y, z, 幅, 高さ, 奥行, 材質, 固体か]。材質: wall trim roof floor glass metal cloth wood term
export function boxesOf(id) {
  const t = tierOf(id), out = [], b = (x, y, z, w, h, d, mat, solid = false) => out.push([x, y, z, w, h, d, mat, solid]);
  const { w, d, h } = t, gw = garageW(t), gd = t.gd, zf = d / 2, zb = -d / 2;
  const wallsZ = (z, x0, x1, hh = h, y0 = 0) => b((x0 + x1) / 2, y0 + hh / 2, z, x1 - x0, hh, WALL_T, 'wall', true);
  const wallsX = (x, z0, z1, hh = h) => b(x, hh / 2, (z0 + z1) / 2, WALL_T, hh, z1 - z0, 'wall', true);
  b(0, 0.02, 0, w, 0.04, d, 'floor');                                                       // 床（高さ 0.04。段差にならない）
  b(w / 2 + gw / 2, 0.02, zf - gd / 2, gw, 0.05, gd, 'metal');                              // ガレージの床
  // 家の外壁: 奥・左・右・手前（ドアのすきま 2.2 m + まぐさ）
  wallsZ(zb, -w / 2, w / 2); wallsX(-w / 2, zb, zf); wallsX(w / 2, zb, zf);
  wallsZ(zf, -w / 2, -1.1); wallsZ(zf, 1.1, w / 2); b(0, h - 0.45, zf, 2.2, 0.9, WALL_T, 'trim', false);
  // 間仕切り（開けた通路を残す）。大きい家ほど部屋が増える
  const rooms = t.id === 's' ? [-w / 6] : t.id === 'm' ? [-w / 4, w / 4] : [-w / 3, 0, w / 3];
  for (const x of rooms) wallsX(x, zb, zf - 4.5);
  // 屋根（出っぱりつき。固体にしない）と煙突
  b(0, h + 0.15, 0, w + 1.2, 0.3, d + 1.2, 'roof'); b(-w / 4, h + 1.1, zb + 2, 0.9, 1.7, 0.9, 'wall');
  // 窓（夜に光る）。手前・奥・左の壁の外側へ貼る
  const n = t.id === 'l' ? 3 : 2;
  for (let i = 0; i < n; i++) { const x = (-w / 2 + (i + 0.7) * (w / (n + 0.4))); if (Math.abs(x) > 2.4) { b(x, 1.9, zf + WALL_T / 2 + 0.03, 1.8, 1.2, 0.06, 'glass'); b(x, 1.9, zb - WALL_T / 2 - 0.03, 1.8, 1.2, 0.06, 'glass'); } }
  b(-w / 2 - WALL_T / 2 - 0.03, 1.9, 0, 0.06, 1.2, 2.2, 'glass');
  // 家具: ベッド・机・棚・ソファ・ランプ
  const bs = bedSpot(id); b(bs.x, 0.35, bs.z, 2.1, 0.7, 1.1, 'cloth'); b(bs.x - 0.8, 0.8, bs.z, 0.5, 0.2, 0.9, 'trim');
  b(w / 4, 0.75, -d / 4, 2.2, 0.1, 1.1, 'wood'); b(w / 4 - 0.9, 0.35, -d / 4 - 0.4, 0.12, 0.7, 0.12, 'wood'); b(w / 4 + 0.9, 0.35, -d / 4 + 0.4, 0.12, 0.7, 0.12, 'wood');
  b(w / 4, 1.0, zb + 0.5, 3, 2.0, 0.5, 'wood'); b(w / 3, 0.4, zf - 6, 2.4, 0.8, 1.0, 'cloth'); b(w / 3 + 1.4, 1.5, zf - 6.2, 0.2, 0.2, 0.2, 'glass');
  // ガレージ: 奥の壁・東の壁・天井・手前のまぐさ。仕切りの柱は置かない（乗り物が通る）
  const gz0 = zf - gd;
  wallsZ(gz0, w / 2, w / 2 + gw, GH); wallsX(w / 2 + gw, gz0, zf, GH);
  b(w / 2 + gw / 2, GH + 0.15, zf - gd / 2, gw + 0.6, 0.3, gd + 0.6, 'roof'); b(w / 2 + gw / 2, GH - 0.35, zf, gw, 0.5, 0.25, 'trim');
  for (let i = 0; i < t.bays; i++) b(w / 2 + WALL_T + (i + 0.5) * BAY_W, 0.07, zf - gd / 2, 0.12, 0.02, gd - 1, 'trim');   // 区画の線
  const tm = terminal(id); b(tm.x, 0.6, gz0 + 0.45, 0.9, 1.2, 0.6, 'metal', true); b(tm.x, 1.0, gz0 + 0.78, 0.72, 0.5, 0.05, 'term');
  // 目印の柱（遠くからでも家がわかる）。大の家は屋上のテラス
  b(w / 2 + gw + 1.2, 6, zf + 0.5, 0.3, 12, 0.3, 'metal'); b(w / 2 + gw + 1.2, 12.2, zf + 0.5, 0.9, 0.5, 0.9, 'term');
  if (t.id === 'l') { for (const x of [-w / 2, w / 2]) b(x, h + 0.9, 0, 0.12, 0.9, d, 'trim'); b(0, h + 0.9, zf, w, 0.9, 0.12, 'trim'); }
  return out;
}

// 置き場所: 家と庭の外枠（今の段階 + 次の段階までを見込む）が、街の固体（箱）とぶつからない所を、起点から外へ向かって探す。
// solids: [{x,X,y,Y,z,Z}]。見つからなければ null
// 街の地面（道路）の上面の高さ。ビルの屋上は y=0、道は y=-18 にある
export const GROUND_Y = -18;

// (cx, cz) に段階 id の家（と、育てた先の庭）を置くと、道路の上で他の固体にぶつかるか
export function blocked(solids, id, cx, cz, { margin = 3, base = GROUND_Y, grow = true, avoid = [] } = {}) {
  const p = plot(grow ? TIERS[TIERS.length - 1].id : id, margin);
  // 集落（店・屋台・住人がいる所）の上には建てない
  if (avoid.some((a) => a.x1 + 6 > cx + p.x0 && a.x0 - 6 < cx + p.x1 && a.z1 + 6 > cz + p.z0 && a.z0 - 6 < cz + p.z1)) return true;
  return solids.some((s) => !s.nrHome && s.Y > base + 0.3 && s.y < base + 5 && s.X > cx + p.x0 && s.x < cx + p.x1 && s.Z > cz + p.z0 && s.z < cz + p.z1);
}

export function findSpot(solids, id, near = { x: 0, z: 6 }, { maxR = 420, step = 10, margin = 3, grow = true, base = 0, avoid = [] } = {}) {
  for (let r = 0; r <= maxR; r += step) {
    const n = r === 0 ? 1 : Math.max(8, Math.round((2 * Math.PI * r) / step));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, x = Math.round(near.x + Math.cos(a) * r), z = Math.round(near.z + Math.sin(a) * r);
      if (!blocked(solids, id, x, z, { margin, base, grow, avoid })) return { x, z, r };
    }
  }
  return null;
}
