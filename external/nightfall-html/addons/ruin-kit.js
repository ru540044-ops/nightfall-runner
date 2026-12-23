// 跡地の建物を、段階ごとに作る道具（純ロジック）。部品は [x, 底の高さ, z, 幅, 高さ, 奥行, 材質, 当たり判定]（跡地の中心から）。
// 材質は集落の家と同じ名前 ＋ 跡地だけの 6 つ（ruinMats）。場所ごとの乱数は座標から決めるので、段階が変わっても同じ窓は同じ窓のまま直っていく。
const frac = (v) => v - Math.floor(v);
export const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r * a.length))];
/** 跡地だけの材質。e = 集落の材質（模様を使い回す） */
export function ruinMats(e, Std) {
  const map = (k) => e[k] && e[k].map, m = (color, o) => new Std({ color, roughness: 0.92, ...o });
  return { conc: m(0xa3a49f, { map: map('plaster') }), soot: m(0x857d72, { map: map('plaster'), roughness: 1 }), brick: m(0xa9654c, { map: map('stone') }), grass: m(0x5b7a3c, { map: map('plaster'), roughness: 1 }), pane: m(0x22313c, { roughness: 0.14, metalness: 0.45 }), win: m(0xffe6bd, { emissive: 0xffa64a, emissiveIntensity: 0.62, roughness: 0.6 }) };
}

export function createKit(stage, seed = 1, hw = 1e3, hd = 1e3) {
  const out = [], ok = stage >= 1, fine = stage >= 2, full = stage >= 3;
  const v = (a, b = 0, c = 0, k = 0) => frac(Math.sin(a * 12.9898 + b * 78.233 + c * 37.719 + k * 9.131 + seed * 4.77) * 43758.5453);
  const b = (x, y, z, w, h, d, m, s) => { if (w > 0 && h > 0 && d > 0) out.push([x, y, z, w, h, d, m, s ? 1 : 0]); };
  /** 建物の 1 つの面。u = 面にそった横の位置、o = 外へ出る量。f: s 南 / n 北 / e 東 / w 西 */
  const face = (x, z, w, d, f) => {
    const len = f === 's' || f === 'n' ? w : d, sg = f === 's' || f === 'e' ? 1 : -1;
    const put = f === 's' || f === 'n' ? (u, y, o, a, h, t, m, s) => b(x + u, y, z + sg * (d / 2 + o), a, h, t, m, s) : (u, y, o, a, h, t, m, s) => b(x + sg * (w / 2 + o), y, z + u, t, h, a, m, s);
    return { len, put, v: (u, y, k) => v(x + u, z + y * 3.1, f.charCodeAt(0), k) };
  };
  /** 窓 1 つ（W × H）。割れた窓・板 → 灯り → 新しい枠とカーテン */
  function window(F, u, y, W = 1.5, H = 1.5) {
    const r = F.v(u, y, 1), q = F.v(u, y, 2);
    if (!ok) {
      F.put(u, y, 0.02, W, H, 0.12, 'dark');
      if (r < 0.4) for (let k = 0; k < 3; k++) F.put(u + (F.v(u, y, 4 + k) - 0.5) * 0.24, y + 0.1 + k * (H / 3), 0.12, W + 0.3 + F.v(u, y, 7 + k) * 0.3, 0.26, 0.07, k % 2 ? 'wood' : 'rot');
      else if (r < 0.75) { F.put(u - W * 0.3, y, 0.09, W * 0.32, H * (0.3 + q * 0.5), 0.03, 'pane'); F.put(u + W * 0.2, y, 0.09, W * 0.5, H * 0.16 * (1 + q), 0.03, 'pane'); }
      else F.put(u + (q - 0.5) * 0.5, y + H * 0.25, 0.1, W * 0.45, H * 0.75, 0.05, 'sack');
      if (q < 0.5) F.put(u, y - 0.9 - q, 0.03, W * 0.7, 0.9 + q, 0.05, 'soot');   // すすの筋
      return;
    }
    const lit = r < (full ? 0.55 : fine ? 0.45 : 0.3); if (!fine && r > 0.8) { F.put(u, y, 0.02, W, H, 0.12, 'dark'); for (let k = 0; k < 3; k++) F.put(u, y + 0.1 + k * (H / 3), 0.12, W + 0.3, 0.26, 0.07, 'wood'); return; }
    if (fine) F.put(u, y - 0.08, 0, W + 0.22, H + 0.16, 0.12, 'white'); F.put(u, y, 0.05, W, H, 0.1, lit ? 'win' : 'pane'); F.put(u, y, 0.1, 0.06, H, 0.06, fine ? 'white' : 'dark');
    if (fine) { F.put(u, y - 0.16, 0.14, W + 0.3, 0.08, 0.3, 'conc'); if (q < 0.18) { F.put(u, y - 0.08, 0.2, W, 0.2, 0.24, 'wood'); for (let k = 0; k < 3; k++) F.put(u - W * 0.32 + k * W * 0.32, y + 0.1, 0.2, 0.22, 0.2 + F.v(u, y, k) * 0.12, 0.2, k % 2 ? 'leaf' : pick(['cloth', 'gold', 'leaf'], q * 3.3)); } }
  }
  const K = {
    out, b, v, face, window, stage, ok, fine, full,
    /** まっすぐな壁。長い壁は 4.5 m ごとに分ける（模様が伸びないように） */
    wall(x0, z0, x1, z1, y, h, m, t = 0.3, s = 1) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 4.5)), al = Math.abs(x1 - x0) > Math.abs(z1 - z0); for (let i = 0; i < n; i++) { const c = (i + 0.5) / n; b(x0 + (x1 - x0) * c, y, z0 + (z1 - z0) * c, al ? L / n : t, h, al ? t : L / n, m, s); } return K; },
    /** 平らな床・屋根。6 m ごとに分ける */
    slab(x, y, z, w, d, h, m, s = 0) { const nx = Math.max(1, Math.round(w / 6)), nz = Math.max(1, Math.round(d / 6)); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) b(x - w / 2 + (w / nx) * (i + 0.5), y, z - d / 2 + (d / nz) * (k + 0.5), w / nx, h, d / nz, m, s); return K; },
    /** がれきの山。中心ほど高い。大きい塊にだけ当たり判定 */
    rubble(x, z, rx, rz, n, m = ['conc', 'soot', 'brick', 'rot']) {
      if (fine) return K; const c = ok ? Math.ceil(n * 0.25) : n;   // 取り返した直後は、すみに少しだけ残る
      for (let k = 0; k < c; k++) { const a = v(x, z, k) * 6.28, r = Math.sqrt(v(x, z, k, 1)), q = v(x, z, k, 2), h = (0.14 + (1 - r) * 0.7) * (0.5 + q), w = 0.3 + v(x, z, k, 3) * 1.1, l = 0.3 + q * 0.9, px = x + Math.cos(a) * r * rx, pz = z + Math.sin(a) * r * rz, lane = Math.abs(px) - w / 2 < 2 || Math.abs(pz) - l / 2 < 2; if (Math.abs(px) > hw - 2.2 || Math.abs(pz) > hd - 2.2) continue; b(px, 0, pz, w, lane ? Math.min(h, 0.3) : h, l, m[k % m.length], !lane && h > 0.75); } return K;
    },
    /** 感染の巣: 盛り上がった肉と土のかたまり。青緑に光る粒。取り返すと消える */
    nest(x, z, r = 1.6) { if (ok) return K; for (let k = 0; k < 16; k++) { const a = k * 2.4, q = Math.sqrt(k / 16) * r, h = (1.15 - q / r * 0.8) * (0.7 + v(x, z, k) * 0.5) * r * 0.62; b(x + Math.cos(a) * q, 0, z + Math.sin(a) * q, 0.5 + v(x, z, k, 1) * 0.7, h, 0.5 + v(x, z, k, 2) * 0.7, pick(['cloth', 'soil', 'rot', 'cloth'], v(x, z, k, 3)), k < 3); if (k % 4 === 1) b(x + Math.cos(a) * q, h - 0.03, z + Math.sin(a) * q, 0.16, 0.12, 0.16, 'gem'); } return K; },
    /** 床の血の跡 */
    blood(x, z, n = 7, y = 0.1) { if (ok) return K; for (let k = 0; k < n; k++) { const a = v(x, z, k) * 6.28, q = v(x, z, k, 1) * 1.3, w = 0.16 + v(x, z, k, 2) * 0.7; b(x + Math.cos(a) * q, y + k * 0.002, z + Math.sin(a) * q, w, 0.012, w * (0.5 + v(x, z, k, 3)), 'cloth'); } return K; },
    /** 乗り捨てられた車。取り返すと片付く */
    wreck(x, z, along = 'x', c = 'tin') { if (ok) return K; const P = (dx, y, dz, w, h, d, m, s) => (along === 'x' ? b(x + dz, y, z + dx, d, h, w, m, s) : b(x + dx, y, z + dz, w, h, d, m, s)); P(0, 0.34, 0, 1.8, 0.62, 4, c, 1); P(0, 0.96, -0.2, 1.6, 0.5, 2, 'dark'); P(0, 1.46, -0.2, 1.66, 0.08, 1.9, c); for (const s of [-1, 1]) for (const q of [-1.3, 1.3]) P(s * 0.86, 0, q, 0.24, 0.6, 0.6, 'dark'); P(0.3, 0.97, 1.4, 0.9, 0.03, 0.9, 'soot'); P(-0.5, 0.6, 2.02, 0.3, 0.16, 0.05, 'pane'); return K; },
    /** 街灯（取り返すと灯る） */
    lamp(x, z, dx = 1, dz = 0) { b(x, 0, z, 0.14, 3.9, 0.14, 'dark', 1); b(x + dx * 0.4, 3.8, z + dz * 0.4, 0.16 + Math.abs(dx) * 0.7, 0.1, 0.16 + Math.abs(dz) * 0.7, 'dark'); b(x + dx * 0.7, 3.52, z + dz * 0.7, 0.32, 0.28, 0.32, ok ? 'crystal' : 'pane'); return K; },
    /** ふつうの建物。o: { x, z, w, d, n 階, door 入口の面, m 材質 [跡地, 取り返した後, 直した後], cut くずれた端（-1 西 / 1 東 / 0 なし）, awn 店の日よけの色 } */
    block(o) {
      const fl = o.fl || 3.2, { x, z, w, d, n } = o, m = fine ? o.m[2] : ok ? o.m[1] : o.m[0], cut = fine ? 0 : o.cut || 0, cw = Math.min(w * 0.36, 9), trim = fine ? 'white' : 'conc', H = n * fl;
      const bodies = cut ? [[x - (cut * cw) / 2, w - cw, n], [x + (cut * (w - cw)) / 2, cw, n - 1]] : [[x, w, n]];
      for (const [bx, bw, bn] of bodies) {
        b(bx, 0, z, bw - 0.24, bn * fl, d - 0.24, 'dark', 1); K.slab(bx, bn * fl, z, bw + (cut ? 0 : 0.4), d + 0.4, 0.22, 'conc');
        for (const f of ['s', 'n', 'e', 'w']) {
          if (cut && bn === n - 1 && f === (cut > 0 ? 'w' : 'e')) continue; const F = face(bx, z, bw, d, f), np = Math.max(1, Math.round(F.len / 4.4));
          for (let k = 0; k < bn; k++) {
            for (let i = 0; i < np; i++) F.put(-F.len / 2 + (F.len / np) * (i + 0.5), k * fl, -0.12, F.len / np, fl, 0.24, m); F.put(0, k * fl + fl - 0.2, 0.03, F.len + 0.06, 0.2, 0.12, trim);
            const nw = Math.max(1, Math.floor((F.len - 0.8) / 3.7)); for (let i = 0; i < nw; i++) { const u = (i - (nw - 1) / 2) * 3.7; if (k === 0 && f === o.door && (Math.abs(u + bx - (f === 's' || f === 'n' ? x : bx)) < 2.2 || o.awn)) continue; window(F, u, k * fl + 0.95, 1.8); }
          }
        }
      }
      if (cut) {   // くずれた最上階: ぎざぎざの壁と鉄筋。下にがれき
        const bx = x + (cut * (w - cw)) / 2, y = (n - 1) * fl; for (const f of ['s', 'n', cut > 0 ? 'e' : 'w']) { const F = face(bx, z, cw, d, f), k = Math.round(F.len / 0.9); for (let i = 0; i < k; i++) { const u = -F.len / 2 + (F.len / k) * (i + 0.5), h = fl * (0.12 + F.v(u, y, 11) ** 2 * 0.8); F.put(u, y + 0.2, -0.12, F.len / k, h, 0.24, m); if (F.v(u, y, 12) < 0.3) F.put(u, y + 0.2 + h, -0.12, 0.04, 0.5 + F.v(u, y, 13) * 0.7, 0.04, 'rot'); } }
        K.rubble(x + cut * (w / 2 + 1.2), z + d * 0.2, 2, d * 0.36, 26); if (ok) for (const s of [-1, 1]) { b(bx + s * cw * 0.46, 0, z + d / 2 + 1.3, 0.1, H, 0.1, 'tin', 1); for (let k = 1; k <= n; k++) if (s > 0) { b(bx, k * fl - 0.6, z + d / 2 + 0.8, cw, 0.08, 1, 'wood', 1); b(bx, k * fl + 0.3, z + d / 2 + 1.3, cw, 0.06, 0.06, 'tin'); } }   // 直している間の足場
      }
      const F = face(x, z, w, d, o.door || 's'), L = F.len;   // 入口
      F.put(0, 0, 0.5, 2.6, 0.16, 1, 'stone', 1); F.put(0, 0.1, 0.03, 1.9, 2.5, 0.14, trim); F.put(0, 0.1, 0.07, 1.6, 2.3, 0.14, ok ? (fine ? 'blue' : 'wood') : 'dark'); if (!ok) for (const [y, a] of [[0.6, 2.2], [1.2, 2.5], [1.75, 2.1]]) F.put((a - 2.2) * 0.4, y, 0.17, a, 0.24, 0.07, 'rot'); else F.put(0.6, 1.05, 0.16, 0.08, 0.2, 0.06, 'gold');
      if (o.awn) {   // 1 階の店: 跡地 = 割れたガラスとシャッター、町 = 灯りと日よけ
        for (const s of [-1, 1]) { const c = s * (L / 4 + 0.6), a = L / 2 - 2.6; F.put(c, 0.4, 0.02, a, 2.1, 0.14, full ? 'win' : ok ? 'pane' : 'dark'); F.put(c, 0, 0.04, a + 0.2, 0.42, 0.2, trim); if (!ok) { F.put(c - a * 0.2, 1.2, 0.12, a * 0.6, 1.4, 0.06, 'tin'); F.put(c + a * 0.3, 0.4, 0.1, a * 0.3, 0.9, 0.04, 'pane'); } else if (!full) F.put(c, 0.9, 0.12, a, 1.6, 0.06, 'tin');
          if (full) { for (let k = 0; k < 6; k++) F.put(c - a / 2 + (a / 6) * (k + 0.5), 2.62 - 0.02 * (k % 2), 0.75, a / 6, 0.1, 1.5, k % 2 ? 'white' : o.awn); F.put(c, 2.42, 1.48, a, 0.24, 0.05, o.awn); for (let k = 0; k < 4; k++) F.put(c - a * 0.36 + k * a * 0.24, 0, 0.75, 0.6, 0.7 + (k % 2) * 0.2, 0.5, pick(['wood', 'orange', 'leaf', 'cloth', 'gold'], F.v(k, s))); } }
        F.put(0, fl - 0.5, 0.16, L * 0.92, 0.75, 0.16, ok ? (full ? o.awn : 'conc') : 'soot'); if (full) for (const y of [-0.42, 0.18]) F.put(0, fl + y - 0.02, 0.27, L * 0.92, 0.07, 0.05, 'crystal');
      } else if (full) { for (let k = 0; k < 5; k++) F.put(-1.4 + k * 0.7, 2.7, 0.6, 0.7, 0.1, 1.2, k % 2 ? 'white' : 'orange'); F.put(0, 2.4, 1.1, 0.2, 0.24, 0.2, 'crystal'); }
      if (fine || !cut) { const y = H + 0.22; for (const [f, F2] of ['s', 'n', 'e', 'w'].map((q) => [q, face(x, z, w, d, q)])) if (f) F2.put(0, y, 0.05, F2.len + 0.4, 0.5, 0.2, trim); b(x + w * 0.26, y, z - d * 0.2, 1.7, 1.2, 1.3, 'tin', 1); b(x - w * 0.24, y, z + d * 0.14, 2, 1.7, 2, ok ? 'blue' : 'rot', 1); if (full) for (let k = 0; k < 5; k++) { b(x - 2.4 + k * 1.2, y, z - d * 0.32, 0.9, 0.35, 0.7, 'wood'); b(x - 2.4 + k * 1.2, y + 0.35, z - d * 0.32, 0.7, 0.5, 0.5, 'leaf'); } }
      return K;
    },
    /** 露店。(x, z) = 店の人が立つ所、yaw = 向き（0 南 / π 北）。from 段階から建つ */
    stall(x, z, yaw, from, c = 'orange') { if (stage < from) return K; const f = Math.abs(yaw) < 1 ? 1 : -1; b(x, 0, z + f * 1.3, 3.6, 0.95, 0.7, 'wood', 1); b(x, 0.95, z + f * 1.3, 3.8, 0.07, 0.85, 'ivory'); for (const s of [-1, 1]) for (const q of [-0.9, 1.7]) b(x + s * 1.8, 0, z + f * q, 0.1, 2.6, 0.1, 'dark', 1); for (let k = 0; k < 6; k++) b(x - 1.7 + k * 0.68, 2.6, z + f * 0.4, 0.68, 0.08, 3.2, k % 2 ? 'white' : c); for (let k = 0; k < 5; k++) b(x - 1.4 + k * 0.7, 1.02, z + f * 1.3, 0.42, 0.18 + v(x, k) * 0.24, 0.4, pick(['cloth', 'gold', 'leaf', 'tin', 'orange'], v(k, z))); b(x, 2.3, z, 0.24, 0.24, 0.24, 'crystal'); return K; },
    bench(x, z, al = 'x') { b(x, 0.38, z, al === 'x' ? 2 : 0.5, 0.08, al === 'x' ? 0.5 : 2, 'wood', 1); for (const s of [-0.8, 0.8]) b(x + (al === 'x' ? s : 0), 0, z + (al === 'x' ? 0 : s), al === 'x' ? 0.1 : 0.44, 0.38, al === 'x' ? 0.44 : 0.1, 'dark'); return K; },
    /** 花だん */
    bed(x, z, w, d) { b(x, 0, z, w, 0.32, d, 'stone', 1); b(x, 0.32, z, w - 0.2, 0.03, d - 0.2, 'soil'); const n = Math.round(w * d * (fine ? 2.2 : 0.7)); for (let k = 0; k < n; k++) { const h = 0.16 + v(x, z, k, 2) * 0.3; b(x + (v(x, z, k) - 0.5) * (w - 0.5), 0.33, z + (v(x, z, k, 1) - 0.5) * (d - 0.5), 0.26, h, 0.26, fine ? pick(['leaf', 'leaf', 'cloth', 'gold', 'ivory'], v(x, z, k, 3)) : 'rot'); } return K; },
    /** 洗濯物（x 方向のひも） */
    laundry(x, y, z, w, from = 2) { if (stage < from) return K; b(x, y, z, w, 0.03, 0.03, 'dark'); const n = Math.floor(w / 0.75); for (let k = 0; k < n; k++) if (v(x + k, z, y) < 0.82) { const h = 0.5 + v(x, z, k) * 0.5; b(x - w / 2 + 0.4 + k * 0.75, y - h, z, 0.52, h, 0.04, pick(['white', 'blue', 'cloth', 'ivory', 'tarp', 'orange'], v(x, z + y, k, 1))); } return K; },
  };
  return K;
}
