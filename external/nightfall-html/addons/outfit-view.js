// 管理者の服装を、人型（グループ）に付ける。形・材質は使い回し（階級ごとに 1 つ）。毎フレームは周りを回る玉だけを動かす。
import { partsFor, TRIM, COAT, CROWD } from './outfit-core.js';

export function createOutfit({ k, colorOf }) {
  const mats = new Map(), geos = {};
  const mat = (key, color, o = {}) => { const id = `${key}:${color}`; let m = mats.get(id); if (!m) { m = new k.Basic({ color, ...o }); mats.set(id, m); } return m; };
  const geo = (name, make) => geos[name] || (geos[name] = make());
  const mesh = (g, m, x, y, z) => { const e = new k.Mesh(g, m); e.position.set(x, y, z); return e; };
  const band = (r, h) => geo(`band${r}-${h}`, () => new k.Cyl(r, r, h, 24, 1, true));
  const BACK = 0.3;   // 人型の背中側（正面は -z）
  const build = {
    ring: (c) => [mesh(band(0.55, 0.03), mat('glow', c, { transparent: true, opacity: 0.6, side: 2 }), 0, 0.04, 0)],
    ring2: (c) => [mesh(band(0.85, 0.03), mat('glow2', c, { transparent: true, opacity: 0.4, side: 2 }), 0, 0.07, 0)],
    shoulders: (c) => [-1, 1].map((s) => mesh(geo('sh', () => new k.Box(0.3, 0.12, 0.34)), mat('arm', c), s * 0.36, 1.28, 0)),
    cape: (c) => [mesh(geo('cape', () => new k.Box(0.62, 1.0, 0.05)), mat('cape', c), 0, 0.8, BACK)],
    halo: (c) => [mesh(band(0.3, 0.05), mat('halo', c, { side: 2 }), 0, 1.95, 0)],
    wings: (c) => [-1, 1].map((s) => { const e = mesh(geo('wing', () => new k.Box(0.04, 0.75, 0.3)), mat('wing', c, { transparent: true, opacity: 0.7 }), s * 0.28, 1.05, BACK + 0.05); e.rotation.z = s * 0.55; return e; }),
    crown: (c) => Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return mesh(geo('spike', () => new k.Cone(0.06, 0.24, 5)), mat('crown', c), Math.cos(a) * 0.2, 1.88, Math.sin(a) * 0.2); }),
    orbs: (c) => Array.from({ length: 3 }, (_, i) => { const e = mesh(geo('orb', () => new k.Sphere(0.08, 8, 6)), mat('orb', c), 0, 1.1, 0); e.userData = { a: (i / 3) * Math.PI * 2 }; e.userData.orb = true; return e; }),
    coat: () => [mesh(geo('coat', () => new k.Cyl(0.35, 0.52, 1.35, 12)), mat('coat', COAT), 0, 0.68, 0), mesh(band(0.53, 0.06), mat('trim', TRIM, { side: 2 }), 0, 0.06, 0), mesh(band(0.37, 0.06), mat('trim', TRIM, { side: 2 }), 0, 1.3, 0)],
    eyes: () => [-1, 1].map((s) => mesh(geo('eye', () => new k.Sphere(0.04, 6, 6)), mat('eye', TRIM), s * 0.09, 1.58, -0.2)),
    bigHalo: () => { const e = mesh(band(0.55, 0.05), mat('bigHalo', TRIM, { side: 2 }), 0, 1.45, BACK + 0.08); e.rotation.x = Math.PI / 2; return [e]; },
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
