import { Group, Mesh, BoxGeometry, CircleGeometry, MeshBasicMaterial, PointLight, DoubleSide } from 'three';
import { ZONES } from './layout.js';
import { SAFEZONE_RADIUS } from '../config/systems.js';

// UV セーフゾーン。動的ライトは 2 灯だけ使い回し（近い 2 ゾーンに割り当て）
export function createSafezones(scene) {
  const r = SAFEZONE_RADIUS, glow = new MeshBasicMaterial({ color: 0xa066ff });
  glow.color.setRGB(1.5, 0.75, 3.2); // HDR: Bloom に拾わせる（LOW では 1 に丸められ従来と同じ紫）
  const disc = new MeshBasicMaterial({ color: 0x7a3dff, transparent: true, opacity: 0.28, side: DoubleSide, depthWrite: false });
  const post = new BoxGeometry(0.25, 3.6, 0.25), discGeo = new CircleGeometry(r, 24);
  const g = new Group();
  for (const z of ZONES) {
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const m = new Mesh(post, glow); m.position.set(z.x + sx * r * 0.85, z.y + 1.8, z.z + sz * r * 0.85); g.add(m);
    }
    const d = new Mesh(discGeo, disc); d.rotation.x = -Math.PI / 2; d.position.set(z.x, z.y + 0.05, z.z); g.add(d);
  }
  const lights = [0, 1].map(() => { const l = new PointLight(0x9a5cff, 0, 26, 2); g.add(l); return l; });
  scene.add(g);
  return {
    // 入っているゾーン番号（なければ -1）
    zoneAt(x, z, y) { return ZONES.findIndex((q) => Math.abs(y - q.y) < 4 && Math.hypot(x - q.x, z - q.z) < r); },
    contains(x, z, y, margin = 0) {
      for (const q of ZONES) if (Math.abs(y - q.y) < 4 && Math.hypot(x - q.x, z - q.z) < r + margin) return true;
      return false;
    },
    update(px, py, pz, nf) {
      const sorted = ZONES.map((z) => ({ z, d: Math.hypot(z.x - px, z.y - py, z.z - pz) })).sort((a, b) => a.d - b.d);
      lights.forEach((l, i) => {
        const z = sorted[i].z; l.position.set(z.x, z.y + 3.5, z.z); l.intensity = 150 + 300 * nf;
      });
      disc.opacity = 0.2 + 0.2 * nf;
    },
  };
}
