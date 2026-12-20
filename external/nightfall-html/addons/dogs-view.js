// 犬の 3D。材質ごとに 1 つの InstancedMesh（毛 8 部品 + 濃い色 3 部品 = 10 匹でドローコール 2）。影・点光源は使わない。
// 部品の表: [x, y, z, 幅, 高さ, 奥行]（犬の中心から。+z が前）。脚は歩くと前後に振る、尾は左右に振る
const FUR = [[0, 0.78, 0, 0.56, 0.62, 1.15], [0, 0.85, 0.42, 0.64, 0.7, 0.5], [0, 1.12, 0.82, 0.4, 0.4, 0.44], [0, 1.0, -0.66, 0.13, 0.13, 0.6],
  [-0.2, 0.3, 0.42, 0.15, 0.62, 0.15], [0.2, 0.3, 0.42, 0.15, 0.62, 0.15], [-0.2, 0.3, -0.42, 0.15, 0.62, 0.15], [0.2, 0.3, -0.42, 0.15, 0.62, 0.15]];
const DARK = [[0, 1.04, 1.1, 0.22, 0.18, 0.26], [-0.15, 1.38, 0.72, 0.1, 0.2, 0.1], [0.15, 1.38, 0.72, 0.1, 0.2, 0.1]];
export const PARTS = { fur: FUR.length, dark: DARK.length };

export function createDogView({ X, n = 10 }) {
  let root = null, geo = null, mats = [], furMesh = null, darkMesh = null, dummy = null;
  function make() {
    const kit = X.kit(), scene = X.scene(); if (!kit || !scene) return false;
    geo = new kit.Box(1, 1, 1); dummy = new kit.Group(); root = new kit.Group();
    const mk = (color, rough, count) => { const m = new kit.Std({ color, roughness: rough, metalness: 0 }); mats.push(m); const im = new kit.Inst(geo, m, count); im.frustumCulled = false; root.add(im); return im; };
    furMesh = mk(0xc9a46a, 0.95, FUR.length * n); darkMesh = mk(0x2b2118, 0.8, DARK.length * n);   // 毛はもこもこの金茶、鼻と耳は暗い色
    scene.add(root); return true;
  }
  const put = (im, i, x, y, z, sx, sy, sz, yaw) => { dummy.position.set(x, y, z); dummy.rotation.y = yaw; dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); };
  return {
    // dogs = 犬の配列（x y z yaw phase state）。show = 描くか。まだ作れなければ false
    update(dogs, show) {
      if (!root && !make()) return false; root.visible = !!show; if (!show) return true;
      dogs.forEach((d, k) => {
        const c = Math.cos(d.yaw), s = Math.sin(d.yaw), moving = d.state !== 'idle', sw = moving ? Math.sin(d.phase * 2.4) : 0, wag = Math.sin(d.phase * 3.2) * 0.07;
        const at = (p, i, extra, ex) => { const lx = p[0] + (ex || 0), lz = p[2] + (extra || 0); return [d.x + lx * c + lz * s, d.y + p[1], d.z - lx * s + lz * c]; };
        FUR.forEach((p, j) => { const isLeg = j >= 4, ex = j === 3 ? wag : 0, ez = isLeg ? (j % 2 ? sw : -sw) * 0.16 * (j < 6 ? 1 : -1) : 0, q = at(p, j, ez, ex); put(furMesh, k * FUR.length + j, q[0], q[1], q[2], p[3], p[4], p[5], d.yaw); });
        DARK.forEach((p, j) => { const q = at(p, j); put(darkMesh, k * DARK.length + j, q[0], q[1], q[2], p[3], p[4], p[5], d.yaw); });
      });
      furMesh.instanceMatrix.needsUpdate = true; darkMesh.instanceMatrix.needsUpdate = true; return true;
    },
    get meshCount() { return root ? 2 : 0; }, get ready() { return !!root; },
    dispose() { if (root) { root.removeFromParent(); for (const m of mats) m.dispose(); if (geo) geo.dispose(); if (furMesh) furMesh.dispose && furMesh.dispose(); if (darkMesh) darkMesh.dispose && darkMesh.dispose(); } root = null; mats = []; geo = null; furMesh = darkMesh = null; },
  };
}
