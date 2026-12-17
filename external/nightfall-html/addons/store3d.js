// 食料品店「SUPER」の 3D 形状（箱のみ）。gy() 内の h() ヘルパーを受け取って箱を積む
// h(x, 高さ中心, z, 幅x, 高さ, 奥行z, 材質名, 固体か)  ※座標は世界座標
const GLYPH = {
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
};
const WORD = 'SUPER';
const GOODS = ['sack', 'tarp', 'gold', 'royal', 'white', 'leaf', 'tin', 'blue'];
const HEIGHT = 4.2;

// 看板（屋根の上、広場側 +z 向き）。文字は emissive の "crystal"
export function buildSign(h, cx, y, zf, w) {
  const px = Math.min(0.42, (w - 4) / (WORD.length * 6));
  const sw = WORD.length * 6 * px + 1.2, sh = 7 * px + 1.1;
  h(cx, y + sh / 2, zf - 0.1, sw, sh, 0.3, 'blue', false);
  h(cx, y + sh + 0.1, zf - 0.1, sw + 0.4, 0.2, 0.4, 'dark', false);
  h(cx, y - 0.1, zf - 0.1, sw + 0.4, 0.2, 0.4, 'dark', false);
  const x0 = cx - (WORD.length * 6 - 1) * px / 2;
  let n = 0;
  [...WORD].forEach((ch, li) => GLYPH[ch].forEach((row, ry) => [...row].forEach((c, rx) => {
    if (c !== '#') return;
    h(x0 + (li * 6 + rx) * px, y + 0.55 + (6 - ry) * px + px / 2, zf + 0.12, px * 0.92, px * 0.92, 0.14, 'crystal', false);
    n++;
  })));
  return n;
}

// S = { x, z, w, d }（集落中心からの相対）。(a, l) = 集落中心。stations に grocer を追加
export function buildStore(h, stations, rand, S, a, l) {
  const cx = a + S.x, cz = l + S.z, w = S.w, d = S.d;
  const zf = cz + d / 2, zb = cz - d / 2, xl = cx - w / 2, xr = cx + w / 2;
  const doorX = cx - w / 4, winX = cx + w / 4, doorW = 3.4, winW = 3.8;
  const wall = (x0, x1, z0, z1, mat = 'plaster', y0 = 0, y1 = HEIGHT, solid = true) => {
    if (x1 - x0 < 0.05 || z1 - z0 < 0.05 || y1 - y0 < 0.05) return;
    h((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat, solid);
  };
  const T = 0.4;
  // 後ろ・左右の壁
  wall(xl, xr, zb, zb + T); wall(xl, xl + T, zb, zf); wall(xr - T, xr, zb, zf);
  wall(xl, xr, zb - 0.02, zb + T, 'dark', 0, 0.9);
  // 前壁: 入口(doorX) と 販売窓口(winX) を抜く
  const fz0 = zf - T, fz1 = zf;
  const front = [[xl, doorX - doorW / 2], [doorX + doorW / 2, winX - winW / 2], [winX + winW / 2, xr]];
  front.forEach(([x0, x1]) => wall(x0, x1, fz0, fz1));
  wall(winX - winW / 2, winX + winW / 2, fz0, fz1, 'wood', 0, 1.0);          // 窓口カウンタの壁
  wall(winX - winW / 2 - 0.1, winX + winW / 2 + 0.1, fz1, fz1 + 0.7, 'wood', 1.0, 1.12, false); // カウンタ天板
  wall(doorX - doorW / 2, doorX + doorW / 2, fz0, fz1, 'glass', 3.0, HEIGHT, true);   // 入口上の欄間
  wall(winX - winW / 2, winX + winW / 2, fz0, fz1, 'glass', 3.0, HEIGHT, true);       // 窓口上の欄間
  // ひさし
  h(winX, 3.05, zf + 0.9, winW + 1.4, 0.14, 1.9, 'tarp', false);
  h(doorX, 3.05, zf + 0.9, doorW + 1.2, 0.14, 1.9, 'royal', false);
  // 屋根・パラペット・床
  h(cx, HEIGHT + 0.15, cz, w + 0.8, 0.3, d + 0.8, 'dark', true);
  h(cx, HEIGHT + 0.42, zf + 0.3, w + 0.8, 0.24, 0.2, 'tin', false);
  h(cx, 0.05, cz, w - T * 2, 0.1, d - T * 2, 'parquet', false);
  // 棚の列（入口の通路を空ける）。角度は +x 方向に伸びる
  const rows = [];
  for (let rz = zf - 4.6; rz - 0.9 > zb + 1.2; rz -= 3.0) rows.push(rz);
  let gi = 0;
  for (const rz of rows) {
    for (const [x0, x1] of [[xl + 1.2, doorX - 1.4], [doorX + 1.4, xr - 1.2]]) {
      if (x1 - x0 < 1.5) continue;
      h((x0 + x1) / 2, 0.75, rz, x1 - x0, 1.5, 0.8, 'dark', true);
      h((x0 + x1) / 2, 1.58, rz, x1 - x0, 0.08, 0.9, 'wood', false);
      for (let x = x0 + 0.35; x < x1 - 0.2; x += 0.55) {
        for (const lv of [0.8, 1.2, 1.78]) {
          const g = GOODS[(gi++ + (rand() * 3 | 0)) % GOODS.length];
          h(x, lv + (lv > 1.5 ? 0.1 : 0), rz + (lv > 1.5 ? 0 : 0.45), 0.34, 0.26 + rand() * 0.14, 0.3, g, false);
        }
      }
    }
  }
  // 店先の木箱
  for (const [bx, bz, s] of [[doorX - 2.8, zf + 0.9, 0.8], [doorX - 3.8, zf + 0.8, 0.7], [winX + 3.2, zf + 0.9, 0.9]]) h(bx, s / 2, bz, s, s, s, 'wood', true);
  const signN = buildSign(h, cx, HEIGHT + 0.55, zf, w);
  // 店員: 窓口の内側に立ち、広場側 (+z) を向く
  stations.push({ role: 'grocer', x: winX, z: zf - 1.1, yaw: 0 });
  return { signBoxes: signN, door: { x: doorX, z: zf }, window: { x: winX, z: zf } };
}
