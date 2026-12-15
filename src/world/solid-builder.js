import { BoxGeometry, Color, Float32BufferAttribute, Mesh, MeshLambertMaterial } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// 箱を頂点カラー付きで 1 つのメッシュにまとめる（ドローコール削減）。collide=true なら衝突にも登録
export class SolidBuilder {
  constructor(collision) { this.col = collision; this.geos = []; this.tmp = new Color(); }
  box(minX, minY, minZ, maxX, maxY, maxZ, hex, collide = true) {
    const w = maxX - minX, h = maxY - minY, d = maxZ - minZ;
    const g = new BoxGeometry(w, h, d);
    g.deleteAttribute('uv');
    g.translate(minX + w / 2, minY + h / 2, minZ + d / 2);
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    this.tmp.setHex(hex);
    for (let i = 0; i < n; i++) { c[i * 3] = this.tmp.r; c[i * 3 + 1] = this.tmp.g; c[i * 3 + 2] = this.tmp.b; }
    g.setAttribute('color', new Float32BufferAttribute(c, 3));
    this.geos.push(g);
    if (collide) this.col.add(minX, minY, minZ, maxX, maxY, maxZ);
  }
  // 中心 + サイズ指定
  boxC(x, y, z, w, h, d, hex, collide = true) { this.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, hex, collide); }
  build() {
    const geo = mergeGeometries(this.geos, false);
    this.geos.forEach((g) => g.dispose());
    return new Mesh(geo, new MeshLambertMaterial({ vertexColors: true }));
  }
}
