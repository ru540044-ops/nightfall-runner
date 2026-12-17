// 当たり判定の目安を、敵の周りの細い球で表示する（管理サイトで ON のときだけ）
export function createHitbox({ X }) {
  let on = false, pool = [];
  const mat = () => new (X.kit().Basic)({ color: 0xff3030, wireframe: true, transparent: true, opacity: 0.55, depthTest: false });
  const ensure = (n) => { while (pool.length < n) { const K = X.kit(), m = new K.Mesh(new K.Sphere(1, 8, 6), mat()); m.renderOrder = 999; m.visible = false; X.scene().add(m); pool.push(m); } };
  return {
    set(v) { on = !!v; if (!on) pool.forEach((m) => { m.visible = false; }); },
    get on() { return on; },
    tick() {
      if (!on) return;
      const list = (X.agents() || []).filter((a) => !a.dead && !a.gone), p = X.player().p, near = list.filter((a) => a.p.distanceTo(p) < 60).slice(0, 40);
      ensure(near.length);
      pool.forEach((m, i) => { const a = near[i]; if (!a) { m.visible = false; return; } m.visible = true; m.position.set(a.p.x, a.p.y + 1, a.p.z); m.scale.setScalar(a.boss ? 2.2 : a.type === 'giant' ? 1.8 : 1.05); });
    },
    dispose() { pool.forEach((m) => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }); pool = []; },
  };
}
