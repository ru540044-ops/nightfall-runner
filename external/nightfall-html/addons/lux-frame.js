// 家具を置くための「ものさし」（純ロジック）。物は「正面が +z」で作り、90 度きざみの向き q で部屋に置く。
// 箱: [x, 中心の高さ y, z, 幅, 高さ, 奥行, 材質, 固体か]。モデル: { m, x, y, z, yaw, s, r, g }（r = 部屋の番号・g = 足元の影）
const turn = (x, z, q) => (q === 1 ? [z, -x] : q === 2 ? [-x, -z] : q === 3 ? [-z, x] : [x, z]);

/** 箱とモデルをためる入れ物。floor = その階にいるときだけ描く物の階（null = いつも描く） */
export function bag() {
  const boxes = [], items = [], tags = [], B = { boxes, items, tags, floor: null, box: (x, y, z, w, h, d, mat, solid = false) => { if (w > 0.001 && h > 0.001 && d > 0.001) { boxes.push([x, y, z, w, h, d, mat, solid]); tags.push(B.floor); } }, item: (o) => items.push(o) };
  return B;
}
/** (ox, oy, oz) を原点に、q×90 度まわした枠。box の y は「下の面の高さ」（中心ではない） */
export function frame(B, ox, oy, oz, q = 0, room = 0) {
  q = ((q % 4) + 4) % 4;
  const F = {
    q, room,
    box(x, y, z, w, h, d, mat, solid = false) { const [a, c] = turn(x, z, q); B.box(ox + a, oy + y + h / 2, oz + c, q % 2 ? d : w, h, q % 2 ? w : d, mat, solid); return F; },
    /** モデルを置く。a = 追加の回転（ラジアン）。床の物は足元に影を付ける */
    put(m, x, y, z, a = 0, s = 1) { const [c, d] = turn(x, z, q); B.item({ m, x: ox + c, y: oy + y, z: oz + d, yaw: q * (Math.PI / 2) + a, s, r: room, g: y < 0.06 }); return F; },
    /** 当たり判定だけの箱 */
    wallOf(x, y, z, w, h, d) { return F.box(x, y, z, w, h, d, 'solid', true); },
    at(x, y, z, dq = 0) { const [a, c] = turn(x, z, q); return frame(B, ox + a, oy + y, oz + c, q + dq, room); },
  };
  return F;
}
/** 部屋の枠: 奥の壁（窓側）の中央が原点、+z が戸口へ向かう向き。w = 幅、d = 奥行 */
export function roomFrame(B, r, y, i) { const s = r.inner === 's'; return Object.assign(frame(B, (r.x0 + r.x1) / 2, y, s ? r.z0 : r.z1, s ? 0 : 2, i), { w: r.x1 - r.x0, d: r.z1 - r.z0 }); }
