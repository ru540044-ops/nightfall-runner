import { PlaneGeometry, MeshBasicMaterial, InstancedMesh, Object3D, Color } from 'three';

// 窓: 1 つの InstancedMesh。昼は暗く、夜に点灯（material.color で一括制御）
export function buildWindows(buildings) {
  const items = [];
  for (const b of buildings) {
    const cols = Math.floor(b.w / 3.6), rows = Math.floor((b.h - 3) / 3.8), colsD = Math.floor(b.d / 3.6);
    for (let r = 0; r < rows; r++) {
      const y = 3.2 + r * 3.8;
      for (let c = 0; c < cols; c++) {
        const x = b.x - b.w / 2 + (c + 0.5) * (b.w / cols);
        items.push([x, y, b.z + b.d / 2 + 0.05, 0], [x, y, b.z - b.d / 2 - 0.05, Math.PI]);
      }
      for (let c = 0; c < colsD; c++) {
        const z = b.z - b.d / 2 + (c + 0.5) * (b.d / colsD);
        items.push([b.x + b.w / 2 + 0.05, y, z, Math.PI / 2], [b.x - b.w / 2 - 0.05, y, z, -Math.PI / 2]);
      }
    }
  }
  const mat = new MeshBasicMaterial({ color: 0x1c2024 });
  const mesh = new InstancedMesh(new PlaneGeometry(1.5, 1.9), mat, items.length);
  const o = new Object3D(), col = new Color();
  items.forEach((it, i) => {
    o.position.set(it[0], it[1], it[2]); o.rotation.set(0, it[3], 0); o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    const roll = Math.random();
    if (roll < 0.14) col.setHex(0xffb25a); else if (roll < 0.2) col.setHex(0x7ab8ff); else col.setHex(0x0b0d10);
    mesh.setColorAt(i, col);
  });
  mesh.frustumCulled = false;
  return { mesh, setGlow(nf) { const v = 0.15 + 0.85 * nf; mat.color.setRGB(v, v, v); } };
}
