// 新しい場所の部品を集める道具（純ロジック）。座標は世界の x・z と「地面からの高さ」y。部品は 1 個ずつ小さな配列で持ち、近くに来た時だけ city-build.js が形にする。
//   box  … 箱（中心）。m: plain 塗装 / concrete 窓のあるビルの壁 / metal 錆びた金属 / glass 窓 / lit 夜に光る窓 / street 舗装 / beacon 電灯（黄色く光る） / neon 部品の色で光る / red 赤い灯 / water 水面 / stone 石・窓のない壁（小さくて傾いた物は岩の形）
//   mesh … 細かい形（日本の屋根・鳥居など。jp-shapes.js が作る）。low / fine の印 … 細かい形を出さない時だけ / 出す時だけ描く
//   pipe … 丸い棒・筒（a から b へ、半径 r）。solid … 当たり判定だけ。ladder … 登れるはしご。tree … 木。weed … 草。bush … 茂み
export const SPAN = 46; // これより長い箱・筒は、マスのまとまり（48 × 52 m）ごとに読み込めるように切り分ける

export function createParts() {
  const list = [], loot = [], signs = [], lifts = []; let mark = null; const add = (p) => { if (mark) p[mark] = 1; list.push(p); }, only = (m, f) => { const old = mark; mark = m; try { f(); } finally { mark = old; } return P; };
  const P = {
    list, loot, signs, lifts,
    /** f の中で置いた部品（当たり判定は除く）を、簡単な形の時だけ / 細かい形の時だけ描く */
    low: (f) => only('low', f), fine: (f) => only('fine', f),
    /** 細かい形。kind = jp-shapes.js の名前、yaw = 向き（0 = 正面が +z）、o = 大きさなど */
    mesh(kind, x, y, z, o = {}, yaw = 0) { list.push({ t: 'mesh', kind, x, y, z, yaw, o, fine: 1 }); return P; },
    /** o: { m 材質, r 回転 [x,y,z], s 当たり判定を付ける } */
    box(c, x, y, z, w, h, d, o = {}) {
      if (!o.r && (w > SPAN || d > SPAN)) {
        const nx = Math.ceil(w / SPAN), nz = Math.ceil(d / SPAN);
        for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) P.box(c, x - w / 2 + (w / nx) * (i + 0.5), y, z - d / 2 + (d / nz) * (k + 0.5), w / nx, h, d / nz, o);
        return P;
      }
      add({ t: 'box', c, x, y, z, w, h, d, m: o.m || 'plain', r: o.r || null, ...(o.k ? { k: o.k } : 0) }); if (o.s) P.solid(x, y, z, w, h, d); return P;
    },
    /** 底の高さ y から積む箱（当たり判定つき） */
    block(c, x, y, z, w, h, d, o = {}) { return P.box(c, x, y + h / 2, z, w, h, d, { s: 1, ...o }); },
    /** 地面に敷く薄い板。lay が大きいほど上 */
    floor(c, x, z, w, d, lay = 1, m = 'street') { return P.box(c, x, 0.015 * lay, z, w, 0.03 * lay, d, { m }); },
    pipe(c, r, a, b, m = null) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.ceil(L / SPAN)), at = (k) => a.map((v, i) => v + (b[i] - v) * k);
      for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n); add({ t: 'pipe', c, r, a: p, b: q, m, x: (p[0] + q[0]) / 2, z: (p[2] + q[2]) / 2 }); }
      return P;
    },
    /** 立った筒。s: 1 = 四角い当たり判定（筒の内側に収まる大きさ） */
    drum(c, x, y, z, r, h, o = {}) { P.pipe(c, r, [x, y, z], [x, y + h, z], o.m || null); if (o.s) P.solid(x, y + h / 2, z, r * 1.7, h, r * 1.7); return P; },
    solid(x, y, z, w, h, d) {
      const nx = Math.ceil(w / SPAN), nz = Math.ceil(d / SPAN);
      for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) list.push({ t: 'solid', x: x - w / 2 + (w / nx) * (i + 0.5), y, z: z - d / 2 + (d / nz) * (k + 0.5), w: w / nx, h, d: d / nz });
      return P;
    },
    ladder(x, z, nx, nz, top) { list.push({ t: 'ladder', x, z, nx, nz, top }); return P; },
    tree(kind, x, z, h, seed, y0 = 0) { list.push({ t: 'tree', kind, x, z, h, seed, y0 }); P.solid(x, y0 + h * 0.4, z, 0.5, h * 0.8, 0.5); return P; },
    /** 地面に生えた草。範囲 (x0..x1, z0..z1) に n 株 */
    weeds(x0, x1, z0, z1, n, rnd) { for (let k = 0; k < n; k++) list.push({ t: 'weed', x: x0 + rnd() * (x1 - x0), z: z0 + rnd() * (z1 - z0), h: 0.6 + rnd() * rnd() * 1.4, a: rnd() }); return P; },
    /** 低い茂み（葉のかたまり）。当たり判定なし */
    bushes(x0, x1, z0, z1, n, rnd) { for (let k = 0; k < n; k++) list.push({ t: 'bush', x: x0 + rnd() * (x1 - x0), z: z0 + rnd() * (z1 - z0), h: 0.7 + rnd() * 1.1, seed: 1 + Math.floor(rnd() * 1e6) }); return P; },
    crate(x, y, z, rank = 1) { loot.push({ x, y, z, rank }); return P; },
    /** エレベーター: 光る床 a [x, y, z] と b を行き来する。name = 着く所の名前 [a の名前, b の名前] */
    lift(a, b, name) { lifts.push({ a, b, name }); for (const [x, y, z] of [a, b]) P.box(0xffe9b8, x, y + 0.05, z, 1.9, 0.1, 1.9, { m: 'beacon' }).box(0x2f3338, x, y + 0.03, z, 2.3, 0.06, 2.3, { m: 'metal' }); return P; },
    /** 看板（高さは幅の 1/3.6）。yaw 0 = 南（+z）向き、±π/2・π の 4 方向だけ */
    sign(text, sub, x, y, z, w, yaw, bg = '#0c5c3a') {
      signs.push({ text, sub, x, y, z, w, yaw, bg }); const s = Math.sin(yaw), c = Math.cos(yaw), side = Math.abs(s) > 0.5, h = w / 3.6;
      return P.box(0x3c4348, x - s * 0.14, y, z - c * 0.14, side ? 0.2 : w + 0.3, h + 0.3, side ? w + 0.3 : 0.2, { m: 'metal' });
    },
    // --- よく使う小物 ---
    lamp(x, z, h = 8, dx = 1, dz = 0) { P.pipe(0x3a4048, 0.1, [x, 0, z], [x, h, z]).box(0x3a4048, x + dx * 0.7, h, z + dz * 0.7, Math.abs(dx) * 1.5 + 0.14, 0.12, Math.abs(dz) * 1.5 + 0.14, { m: 'metal' }).box(0xddd7be, x + dx * 1.2, h - 0.12, z + dz * 1.2, 0.42, 0.14, 0.42, { m: 'beacon' }); return P; },
    car(c, x, z, along = 'z', o = {}) {
      const L = o.len || 4, W = 1.9, sw = along === 'x', D = (w, d) => (sw ? [d, w] : [w, d]), put = (col, dx, y, dz, w, h, d, m) => { const [a, b] = D(dx, dz), [e, f] = D(w, d); P.box(col, x + a, y, z + b, e, h, f, { m }); };
      put(c, 0, 0.7, 0, W, 0.72, L, 'metal'); put(0x22303a, 0, 1.28, -0.2, W - 0.14, 0.56, L * 0.52, 'glass'); put(c, 0, 1.6, -0.2, W - 0.1, 0.1, L * 0.5, 'metal');
      for (const a of [-0.9, 0.9]) for (const b of [-L * 0.33, L * 0.33]) put(0x111114, a, 0.36, b, 0.24, 0.7, 0.7, 'plain');
      const [e, f] = D(W, L); P.solid(x, 0.8, z, e, 1.6, f); return P;
    },
    truck(c, x, z, along = 'z', cargo = 0x59655a) {
      const sw = along === 'x', put = (col, dx, y, dz, w, h, d, m) => { const [a, b, e, f] = sw ? [dz, dx, d, w] : [dx, dz, w, d]; P.box(col, x + a, y, z + b, e, h, f, { m }); };
      put(c, 0, 1.5, -3.2, 2.4, 2.1, 1.9, 'metal'); put(0x1c2830, 0, 2, -4.18, 2.1, 0.8, 0.08, 'glass'); put(cargo, 0, 2.1, 1, 2.5, 2.5, 6, 'metal'); put(0x26292c, 0, 0.7, 0, 2, 0.3, 8, 'plain');
      for (const a of [-1.05, 1.05]) for (const b of [-3.1, 1.2, 2.8]) put(0x111114, a, 0.5, b, 0.34, 1, 1, 'plain');
      const [e, f] = sw ? [8.6, 2.5] : [2.5, 8.6]; P.solid(x, 1.65, z, e, 3.3, f); return P;
    },
    /** 窓の並んだ建物（当たり判定つき）。fl = 1 階の高さ、lit = 灯りのついた窓の割合 */
    tower(c, x, z, w, h, d, o = {}) {
      const fl = o.fl || 3.4, y0 = o.y || 0, pitch = o.pitch || 3, rnd = o.rnd || (() => 0.5), lit = o.lit || 0.1;
      const pane = (X, Y, Z, W, D) => { const c = rnd() < 0.5 ? 0x3a4a55 : 0x55666e, on = rnd() < lit; P.box(on && o.lit ? 0xffe2b4 : c, X, Y, Z, W, 1.7, D, { m: on ? 'lit' : 'glass' }); };   // lit を決めた建物だけ、灯りを暖かい色にする
      P.box(c, x, y0 + h / 2, z, w, h, d, { m: 'concrete' }).solid(x, y0 + h / 2, z, w, h, d); P.box(0x5b5f63, x, y0 + h - 0.12, z, w + 0.5, 0.4, d + 0.5, {});
      for (let y = y0 + 1.9; y < y0 + h - 1.1; y += fl) for (const s of [-1, 1]) {
        for (let u = -w / 2 + pitch * 0.7; u < w / 2 - 1; u += pitch) pane(x + u, y, z + s * (d / 2 + 0.02), pitch * 0.62, 0.14);
        for (let u = -d / 2 + pitch * 0.7; u < d / 2 - 1; u += pitch) pane(x + s * (w / 2 + 0.02), y, z + u, 0.14, pitch * 0.62);
      }
      return P;
    },
    /** 金網の柵（x か z に沿ってまっすぐ） */
    fence(x0, z0, x1, z1, h = 2.4) {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 4));
      for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; P.pipe(0x59626a, 0.05, [x, 0, z], [x, h, z]); }
      for (const y of [0.15, h * 0.5, h]) P.pipe(0x6d767e, 0.03, [x0, y, z0], [x1, y, z1]);
      return P.solid((x0 + x1) / 2, h / 2, (z0 + z1) / 2, Math.abs(x1 - x0) || 0.12, h, Math.abs(z1 - z0) || 0.12);
    },
  };
  return P;
}
export const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/** 部品を、読み込みの単位（2 × 2 マス）ごとに分ける。戻り値: Map「o,r」→ 部品の配列 */
export function byChunk(parts, cx = 24, cz = 26) {
  const map = new Map();
  for (const p of parts) { const k = Math.floor((p.x + cx / 2) / (2 * cx)) + ',' + Math.floor((p.z + cz / 2) / (2 * cz)); if (!map.has(k)) map.set(k, []); map.get(k).push(p); }
  return map;
}

/** (dx, dz) だけずらして置く道具。集落の飾りや道ばたの見どころを、自分の中心からの位置で書けるようにする */
export function shift(P, dx, dz) {
  const Q = {
    low(f) { P.low(f); return Q; }, fine(f) { P.fine(f); return Q; }, mesh(k, x, y, z, ...a) { P.mesh(k, x + dx, y, z + dz, ...a); return Q; },
    box(c, x, y, z, ...a) { P.box(c, x + dx, y, z + dz, ...a); return Q; }, block(c, x, y, z, ...a) { P.block(c, x + dx, y, z + dz, ...a); return Q; },
    floor(c, x, z, ...a) { P.floor(c, x + dx, z + dz, ...a); return Q; }, pipe(c, r, a, b, m) { P.pipe(c, r, [a[0] + dx, a[1], a[2] + dz], [b[0] + dx, b[1], b[2] + dz], m); return Q; },
    drum(c, x, y, z, ...a) { P.drum(c, x + dx, y, z + dz, ...a); return Q; }, solid(x, y, z, ...a) { P.solid(x + dx, y, z + dz, ...a); return Q; },
    ladder(x, z, ...a) { P.ladder(x + dx, z + dz, ...a); return Q; }, tree(k, x, z, ...a) { P.tree(k, x + dx, z + dz, ...a); return Q; },
    weeds(x0, x1, z0, z1, ...a) { P.weeds(x0 + dx, x1 + dx, z0 + dz, z1 + dz, ...a); return Q; }, bushes(x0, x1, z0, z1, ...a) { P.bushes(x0 + dx, x1 + dx, z0 + dz, z1 + dz, ...a); return Q; },
    crate(x, y, z, ...a) { P.crate(x + dx, y, z + dz, ...a); return Q; }, lift(a, b, n) { P.lift([a[0] + dx, a[1], a[2] + dz], [b[0] + dx, b[1], b[2] + dz], n); return Q; }, sign(t, s, x, y, z, ...a) { P.sign(t, s, x + dx, y, z + dz, ...a); return Q; },
    lamp(x, z, ...a) { P.lamp(x + dx, z + dz, ...a); return Q; }, car(c, x, z, ...a) { P.car(c, x + dx, z + dz, ...a); return Q; }, truck(c, x, z, ...a) { P.truck(c, x + dx, z + dz, ...a); return Q; },
    tower(c, x, z, ...a) { P.tower(c, x + dx, z + dz, ...a); return Q; }, fence(x0, z0, x1, z1, ...a) { P.fence(x0 + dx, z0 + dz, x1 + dx, z1 + dz, ...a); return Q; },
  };
  return Q;
}
