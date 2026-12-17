// 地上の街に、地下への入口（マンホール）を足す。踏むと地下へ降りる。地図の印も出す。
export const nearGate = (gates, p, r = 1.5) => gates.find((g) => Math.hypot(g.x - p.x, g.z - p.z) < r && Math.abs(g.y - p.y) < 1.6) || null;
// 集落ごとに 1 つ。集落の外（UV の安全地帯の外）に置く。追ってきた敵は、安全地帯の中では追跡をやめるため（camp は小さいので置かない）
export const gatePlan = (sites, ids = ['hamlet', 'village', 'fort', 'citadel'], ground = -18, margin = 20) =>
  ids.map((id) => sites.find((s) => s.id === id)).filter(Boolean).map((s) => ({ id: `gate-${s.id}`, name: s.name || s.id, x: (s.x1 ?? s.x) + margin, y: ground, z: s.z }));

export function createGates({ G, X, sync, plan }) {
  const gates = plan; let meshes = [], t = 0, hold = false;
  const K = () => X.kit();
  function build() {
    const k = K(), scene = X.scene();
    for (const g of gates) {
      const grp = new k.Group(), disc = new k.Mesh(new k.Cyl(1.15, 1.15, 0.12, 20), new k.Std({ color: 0x23282e, roughness: 0.6 })), ring = new k.Mesh(new k.Cyl(1.4, 1.4, 0.06, 24), new k.Basic({ color: 0xffc83d }));
      const beam = new k.Mesh(new k.Cyl(0.9, 0.9, 7, 14, 1, true), new k.Basic({ color: 0x5ab0ff, transparent: true, opacity: 0.22, depthWrite: false, side: 2 }));
      disc.position.y = 0.09; ring.position.y = 0.03; beam.position.y = 3.6; grp.add(ring, disc, beam); grp.position.set(g.x, g.y, g.z); scene.add(grp); meshes.push(grp);
    }
  }
  return {
    gates, marks: () => gates.map((g) => ({ x: g.x, z: g.z, kind: 'case', color: '#5ab0ff' })),
    build,
    tick(dt) {
      t += dt; if (!meshes.length && X.scene()) build();
      if (hold || X.deepOn() || sync.cool > 0) return;
      const P = G.player; if (!P.ground) return;
      const g = nearGate(gates, P.p); if (!g) return;
      sync.enterVia(g); P.p.set(0, 1.2, 20.6); P.v.set(0, -1, 0); X.deepEnter();
    },
    dispose() { meshes.forEach((m) => m.removeFromParent()); meshes = []; },
    get built() { return meshes.length; },
    set hold(v) { hold = !!v; }, get hold() { return hold; },   // 試験・開発ツール用: 入口の自動作動を止める
  };
}
