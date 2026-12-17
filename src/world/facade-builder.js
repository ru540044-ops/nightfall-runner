import { BoxGeometry, PlaneGeometry, Float32BufferAttribute, Mesh, MeshLambertMaterial, Color } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getFacadeSet, KINDS } from '../gfx/tex/facade-sets.js';
import { createDetail } from '../gfx/tex/detail-patch.js';
import { PHOTO_SETS, FACADE_DETAIL } from '../gfx/tex/photo-manifest.js';

// 建物の壁を「種類 × 1 メッシュ」にまとめる（壁+窓の手続き生成テクスチャ、UV はメートル基準で伸びない）。
// 衝突ボックスは従来と同一（見た目だけの変更）。屋根は SolidBuilder の薄い板、路地側には店舗基壇の面を貼る
const KIND_CYCLE = ['block', 'curtain', 'brick', 'block', 'brick', 'block', 'curtain', 'brick'];
export const kindFor = (i) => KIND_CYCLE[i % KIND_CYCLE.length];

// ワールド座標(m) ÷ 1 リピートの大きさ = UV。面の向きに応じて u の軸を選ぶ
function worldUV(g, su, sv, off) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const alongZ = Math.abs(n.getX(i)) > 0.5;
    uv[i * 2] = (alongZ ? p.getZ(i) : p.getX(i)) / su + off; uv[i * 2 + 1] = p.getY(i) / sv;
  }
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return g;
}
function wallGeometry(b, su, sv, off) {
  const g = new BoxGeometry(b.w, b.h, b.d), idx = g.index.array, out = [];
  for (const gi of [0, 1, 4, 5]) { const grp = g.groups[gi]; for (let i = grp.start; i < grp.start + grp.count; i++) out.push(idx[i]); } // 上面・底面は作らない
  g.setIndex(out); g.clearGroups(); g.translate(b.x, b.h / 2, b.z);
  return worldUV(g, su, sv, off);
}

// 屋根の上面（スラブの 1cm 上）。UV は XZ のメートル基準で、写真のコンクリートを後から貼る。頂点カラーは従来のスラブ色
const tint = new Color();
function roofPlane(b, hex) {
  const g = new PlaneGeometry(b.w - 0.02, b.d - 0.02); g.rotateX(-Math.PI / 2); g.translate(b.x, b.h + 0.01, b.z);
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), c = new Float32Array(p.count * 3); tint.setHex(hex);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / PHOTO_SETS.concrete.tile; uv[i * 2 + 1] = p.getZ(i) / PHOTO_SETS.concrete.tile; c[i * 3] = tint.r; c[i * 3 + 1] = tint.g; c[i * 3 + 2] = tint.b; }
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setAttribute('color', new Float32BufferAttribute(c, 3)); return g;
}

export class FacadeBuilder {
  constructor(collision) { this.col = collision; this.geos = {}; this.mats = []; this.roofGeos = []; this.details = {}; this.roofMat = null; }
  add(b, kind, solid = null, roofHex = 0x3a3d3f) {
    const k = KINDS[kind], i = (this.n = (this.n || 0) + 1);
    (this.geos[kind] ||= []).push(wallGeometry(b, k.su, k.sv, (i * 0.37) % 1));
    this.col.add(b.x - b.w / 2, 0, b.z - b.d / 2, b.x + b.w / 2, b.h, b.z + b.d / 2);
    if (solid) solid.box(b.x - b.w / 2 + 0.01, b.h - 0.05, b.z - b.d / 2 + 0.01, b.x + b.w / 2 - 0.01, b.h, b.z + b.d / 2 - 0.01, roofHex, false);
    this.roofGeos.push(roofPlane(b, roofHex));
  }
  // 路地側（z=-19 の +z 面 / z=1 の -z 面）の 1 階に店舗基壇を貼る（壁面から 2cm 浮かせた板。衝突なし）
  addShopFront(b, facePlusZ) {
    const k = KINDS.shop, g = new PlaneGeometry(b.w, k.sv); g.translate(0, k.sv / 2, 0);
    if (!facePlusZ) g.rotateY(Math.PI);
    g.translate(b.x, 0, facePlusZ ? b.z + b.d / 2 + 0.02 : b.z - b.d / 2 - 0.02);
    (this.geos.shop ||= []).push(worldUV(g, k.su, k.sv, 0));
  }
  build(tier) {
    const meshes = [];
    for (const kind in this.geos) {
      const set = getFacadeSet(kind, tier);
      const m = new MeshLambertMaterial({ map: set.map, emissiveMap: set.emissive, emissive: 0xffffff, emissiveIntensity: 0.06, normalMap: set.normal || null });
      m.userData.shop = kind === 'shop'; this.mats.push(m);
      const kd = KINDS[kind], tile = PHOTO_SETS[FACADE_DETAIL[kind][0]].tile, det = createDetail([kd.su / tile, kd.sv / tile]); det.patch(m); this.details[kind] = det;
      const geo = mergeGeometries(this.geos[kind], false); this.geos[kind].forEach((g) => g.dispose());
      meshes.push(new Mesh(geo, m));
    }
    return meshes;
  }
  // 屋根の上面を 1 メッシュにまとめる（写真のコンクリートは後から貼る。貼るまでは従来のスラブ色）
  buildRoofs() {
    const geo = mergeGeometries(this.roofGeos, false); this.roofGeos.forEach((g) => g.dispose()); this.roofGeos = [];
    this.roofMat = new MeshLambertMaterial({ vertexColors: true }); return new Mesh(geo, this.roofMat);
  }
  // 写真の質感の適用 / 解除（LOW や読み込み失敗時は解除のまま）
  setDetail(kind, tex, mean, amount) { this.details[kind]?.set(tex, mean, amount); }
  clearDetails() { for (const k in this.details) this.details[k].clear(); }
  // 夜ほど窓の発光を強く（HDR 値。Bloom で滲む）。店舗は昼も少し点いている
  setGlow(nf) { for (const m of this.mats) m.emissiveIntensity = (m.userData.shop ? 0.14 : 0.06) + (m.userData.shop ? 2.4 : 2.0) * nf; }
}
