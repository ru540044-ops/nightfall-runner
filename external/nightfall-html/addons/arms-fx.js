// 管理者限定アイテムの演出（雷・爆発・弾道・ホワイトアウト）。三角形は最小、ジオメトリは使い回す。
export function createFx({ kit, scene, doc = typeof document !== 'undefined' ? document : null }) {
  const geo = { box: new kit.Box(1, 1, 1), cyl: new kit.Cyl(1, 1, 1, 20, 1, true), sphere: new kit.Sphere(1, 14, 10), cone: new kit.Cone(1, 1, 10) };
  const list = []; const MAX = 60;
  function add(shape, color, op, pos, scale, life, grow, fade = true) {
    if (list.length >= MAX) kill(list.shift());
    const m = new kit.Basic({ color, transparent: true, opacity: op, depthWrite: false });
    const mesh = new kit.Mesh(geo[shape], m); mesh.position.set(pos.x, pos.y, pos.z); mesh.scale.set(scale.x, scale.y, scale.z); mesh.frustumCulled = false;
    scene.add(mesh); const e = { mesh, m, life, t: 0, op, grow, s0: { ...scale }, fade }; list.push(e); return e;
  }
  const kill = (e) => { scene.remove(e.mesh); e.m.dispose(); };
  const V = (x, y, z) => ({ x, y, z });
  const api = {
    // 球形の爆発。r まで膨らんで消える
    blast(c, r, life = 0.9, color = 0xffa030) { add('sphere', color, 0.8, c, V(1, 1, 1), life, V(r, r, r)); add('sphere', 0xfff2c0, 0.9, c, V(1, 1, 1), life * 0.6, V(r * 0.55, r * 0.55, r * 0.55)); },
    ring(c, r, life = 0.7, color = 0xffe080) { add('cyl', color, 0.7, V(c.x, c.y + 0.2, c.z), V(1, 0.25, 1), life, V(r, 0.25, r)); },
    column(c, h, w, life = 1, color = 0xff5a20) { add('cyl', color, 0.75, V(c.x, c.y + h / 2, c.z), V(w, h, w), life, V(w * 1.6, h, w * 1.6)); },
    // 細い線（雷・弾道・照準）
    beam(a, b, w = 0.18, life = 0.18, color = 0xcfe8ff) {
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.hypot(dx, dy, dz) || 1;
      const e = add('box', color, 0.95, V((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), V(w, w, len), life, V(w * 0.4, w * 0.4, len));
      e.mesh.lookAt(b.x, b.y, b.z); return e;
    },
    pillar(c, h = 60, w = 0.5, life = 0.2, color = 0xff3030) { add('box', color, 0.55, V(c.x, c.y + h / 2, c.z), V(w, h, w), life, V(w, h, w)); },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i]; e.t += dt; const u = Math.min(1, e.t / e.life);
        e.mesh.scale.set(e.s0.x + (e.grow.x - e.s0.x) * u, e.s0.y + (e.grow.y - e.s0.y) * u, e.s0.z + (e.grow.z - e.s0.z) * u);
        if (e.fade) e.m.opacity = e.op * (1 - u);
        if (u >= 1) { kill(e); list.splice(i, 1); }
      }
    },
    // 画面を白くして戻す（核・雷用）。タッチを邪魔しない
    flash(color = '#ffffff', ms = 1200) {
      if (!doc) return; const d = doc.createElement('div');
      d.style.cssText = `position:fixed;inset:0;background:${color};opacity:.92;pointer-events:none;z-index:60;transition:opacity ${ms}ms ease-out`;
      doc.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.opacity = '0'; })); setTimeout(() => d.remove(), ms + 150);
    },
    count: () => list.length,
    dispose() { for (const e of list) kill(e); list.length = 0; for (const g of Object.values(geo)) g.dispose(); },
  };
  return api;
}
