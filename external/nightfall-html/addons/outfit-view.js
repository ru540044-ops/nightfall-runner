// 管理者の服装を、人（グループ）に付ける。形・材質は使い回し（階級ごとに 1 つ）。毎フレームは周りを回る玉だけを動かす。
// 寸法は背の高さ 1.76 m の人間の体に合わせてある（presence-core.js の BODY_TALL）。正面は -z、背中は +z。
import { partsFor, TRIM, COAT, CROWD } from './outfit-core.js';

export function createOutfit({ k, colorOf }) {
  const mats = new Map(), geos = {}, PI = Math.PI;
  const keep = (id, make) => { let m = mats.get(id); if (!m) { m = make(); mats.set(id, m); } return m; };
  const glow = (key, color, o = {}) => keep(`${key}:${color}`, () => new k.Basic({ color, ...o }));   // 光る物（影を受けない）
  const cloth = (key, color, o = {}) => keep(`${key}:${color}`, () => new k.Std({ color, roughness: 0.78, metalness: 0, emissive: color, emissiveIntensity: 0.1, side: 2, ...o }));
  const metal = (key, color) => cloth(key, color, { roughness: 0.3, metalness: 1, emissiveIntensity: 0.12 });
  const deep = (c, m) => (Math.round(((c >> 16) & 255) * m) << 16) | (Math.round(((c >> 8) & 255) * m) << 8) | Math.round((c & 255) * m);   // 布は、階級の色を濃くした色
  const geo = (name, make) => geos[name] || (geos[name] = make());
  const mesh = (g, m, x, y, z) => { const e = new k.Mesh(g, m); e.position.set(x, y, z); return e; };
  const band = (r, h) => geo(`band${r}-${h}`, () => new k.Cyl(r, r, h, 32, 1, true));
  /** 布: 上から下へ rows = [高さ, 半径 x, 半径 z, 前後のずれ]、角度 a0〜a1（0 = 背中）。folds = ひだの数 */
  function drape(rows, a0, a1, n, folds, depth) {
    const P = [], T = [], I = []; rows.forEach(([y, rx, rz, z], j) => { for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, f = 1 + Math.sin((i / n) * folds * PI * 2 + j * 0.25) * depth * (0.25 + (0.75 * j) / (rows.length - 1)); P.push(Math.sin(a) * rx * f, y, Math.cos(a) * rz * f + z); T.push(i / n, 1 - j / (rows.length - 1)); } });
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, b + 1, a, b + 1, a + 1); }
    return shape(P, T, I);
  }
  function shape(P, T, I) { const g = new k.Geometry(); g.setAttribute('position', new k.Attribute(new Float32Array(P), 3)); g.setAttribute('uv', new k.Attribute(new Float32Array(T), 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
  /** 光の羽根 1 枚分（6 本の羽を扇の形に） */
  function feathers() {
    const P = [], T = [], I = []; for (let i = 0; i < 6; i++) { const a = 1.25 - i * 0.36, L = 0.86 - i * 0.075, w = 0.075, dx = Math.cos(a), dy = Math.sin(a), s = P.length / 3; for (const [t, v] of [[0, 0.3], [0.45, 1], [0.8, 0.8], [1, 0.05]]) for (const q of [-1, 1]) { P.push(dx * t * L - dy * v * w * q, dy * t * L + dx * v * w * q - t * t * 0.16, t * 0.16 + i * 0.012); T.push(t, (q + 1) / 2); } for (let j = 0; j < 3; j++) { const b = s + j * 2; I.push(b, b + 1, b + 3, b, b + 3, b + 2); } }
    return shape(P, T, I);
  }
  /** 冠: 輪と 8 本の先 */
  function crownShape() { const P = [], T = [], I = [], n = 32; for (let i = 0; i <= n; i++) { const a = (i / n) * PI * 2, up = i % 4 === 0 ? 0.115 : i % 4 === 2 ? 0.045 : 0.07; for (const [y, r] of [[0, 0.104], [up, 0.118]]) { P.push(Math.sin(a) * r, y, Math.cos(a) * r * 1.18); T.push(i / n, y); } } for (let i = 0; i < n; i++) { const a = i * 2; I.push(a, a + 2, a + 3, a, a + 3, a + 1); } return shape(P, T, I); }
  const OPEN = 0.3;   // 長いコートの前の開き（正面は角度 π）
  const build = {
    ring: (c) => [mesh(band(0.55, 0.03), glow('ring', c, { transparent: true, opacity: 0.6, side: 2 }), 0, 0.04, 0)],
    ring2: (c) => [mesh(band(0.85, 0.03), glow('ring2', c, { transparent: true, opacity: 0.4, side: 2 }), 0, 0.07, 0)],
    shoulders: (c) => [-1, 1].map((s) => { const e = mesh(geo('pad', () => new k.Sphere(0.108, 14, 7, 0, PI * 2, 0, PI * 0.56)), metal('pad', c), s * 0.2, 1.375, 0); e.scale.set(1.05, 0.95, 1.2); e.rotation.z = -s * 0.5; return e; }),
    cape: (c) => [mesh(geo('cape', () => drape([[1.47, 0.13, 0.1, 0.02], [1.41, 0.235, 0.15, 0.02], [1.1, 0.25, 0.2, 0.03], [0.6, 0.31, 0.25, 0.07], [0.2, 0.38, 0.29, 0.12]], -1.5, 1.5, 42, 7, 0.13)), cloth('cape', deep(c, 0.52), { roughness: 0.6, emissiveIntensity: 0.05 }), 0, 0, 0), mesh(geo('capeHem', () => drape([[0.235, 0.376, 0.287, 0.118], [0.19, 0.384, 0.294, 0.122]], -1.5, 1.5, 42, 7, 0.13)), metal('capeTrim', 0xd9b45a), 0, 0, 0), mesh(geo('clasp', () => drape([[1.475, 0.138, 0.112, 0.02], [1.445, 0.16, 0.122, 0.02]], 0, PI * 2, 24, 0, 0)), metal('capeTrim', 0xd9b45a), 0, 0, 0)],
    halo: (c) => [mesh(band(0.2, 0.028), glow('halo', c, { side: 2 }), 0, 1.96, 0)],
    wings: (c) => [-1, 1].map((s) => { const e = mesh(geo('wing', feathers), glow('wing', c, { transparent: true, opacity: 0.5, side: 2, depthWrite: false }), s * 0.07, 1.27, 0.17); e.scale.x = s; return e; }),
    crown: (c) => [mesh(geo('crown', crownShape), metal('crown', c), 0, 1.7, -0.03)],
    orbs: (c) => Array.from({ length: 3 }, (_, i) => { const e = mesh(geo('orb', () => new k.Sphere(0.06, 10, 8)), glow('orb', c), 0, 1.1, 0); e.userData = { a: (i / 3) * PI * 2, orb: true }; return e; }),
    coat: () => [mesh(geo('coat', () => drape([[1.03, 0.19, 0.15, 0], [0.88, 0.225, 0.185, 0], [0.55, 0.29, 0.25, 0.01], [0.2, 0.36, 0.31, 0.03]], -PI + OPEN, PI - OPEN, 48, 9, 0.07)), cloth('coat', COAT, { roughness: 0.5 }), 0, 0, 0),
      mesh(geo('hem', () => drape([[0.235, 0.355, 0.305, 0.03], [0.19, 0.366, 0.316, 0.03]], -PI + OPEN, PI - OPEN, 48, 9, 0.07)), metal('trim', TRIM), 0, 0, 0), mesh(geo('belt', () => drape([[1.055, 0.193, 0.156, 0], [1.005, 0.197, 0.16, 0]], 0, PI * 2, 24, 0, 0)), metal('trim', TRIM), 0, 0, 0),
      mesh(geo('collar', () => drape([[1.6, 0.13, 0.125, 0.01], [1.46, 0.098, 0.095, 0.005]], -2.1, 2.1, 16, 0, 0)), cloth('coat', COAT, { roughness: 0.5 }), 0, 0, 0)],
    eyes: () => [-1, 1].map((s) => mesh(geo('eye', () => new k.Sphere(0.014, 8, 6)), glow('eye', TRIM), s * 0.032, 1.63, -0.133)),
    bigHalo: () => { const e = mesh(band(0.44, 0.03), glow('bigHalo', TRIM, { side: 2 }), 0, 1.5, 0.24); e.rotation.x = PI / 2; return [e]; },
  };
  function clear(h) { for (const m of h.items) m.removeFromParent(); h.items = []; }
  // h: { tier, crowded, items }。階級や混み具合が変わったときだけ作り直す
  function set(h, grp, tier, crowded) {
    if (h.tier === tier && h.crowded === crowded) return h;
    clear(h); h.tier = tier; h.crowded = crowded;
    const c = colorOf({ tier });
    for (const p of partsFor(tier, crowded)) for (const m of build[p](c)) { grp.add(m); h.items.push(m); }
    return h;
  }
  return {
    attach: (grp, tier, crowded) => set({ tier: null, crowded: null, items: [] }, grp, tier, crowded), set,
    spin(h, t) { for (const m of h.items) if (m.userData && m.userData.orb) { const a = m.userData.a + t * 1.6; m.position.set(Math.cos(a) * 0.6, 1.1 + Math.sin(a * 2) * 0.1, Math.sin(a) * 0.6); } },
    remove: clear, crowd: CROWD,
  };
}
