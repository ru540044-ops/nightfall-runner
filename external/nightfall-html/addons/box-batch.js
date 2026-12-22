// 箱をまとめて描くための部品（家とスーパーで共通）。質感の絵は 1 度だけ読み込み、両方で使い回す。
//  - surfacesOf: 質感・形・材質を作る（材質の種類は home-mats.js の表）
//  - boxBatches: 箱の一覧を、材質の組ごとに 1 つの InstancedMesh にして root に足す
import { BATCHES, matOf, HIDDEN } from './home-mats.js';
import { bevelGeo, linRGB, patchSurface } from './home-surface.js';

const SHARED = new WeakMap();
export function surfacesOf({ X, assets = null, doc = globalThis.document }) {
  if (assets && SHARED.has(assets)) return SHARED.get(assets);
  const tex = {}, k = () => X.kit();
  function texture(name) {   // 写真の質感。1 度だけ読み込んで使い回す
    if (tex[name] || !assets || !assets.surfaces[name] || !doc) return tex[name] || null;
    const img = new doc.defaultView.Image(), t = new (k().Texture)(img); t.version = 0; t.wrapS = t.wrapT = 1000; t.anisotropy = 4; t.colorSpace = 'srgb';
    img.onload = () => { t.needsUpdate = true; }; img.src = 'data:image/webp;base64,' + assets.surfaces[name]; return (tex[name] = t);
  }
  function geometry(kind) {
    const kit = k(); if (kind === 'plain') return new kit.Box(1, 1, 1);
    const g = bevelGeo(kind === 'soft'), o = new kit.Geometry(); o.setAttribute('position', new kit.Attribute(new Float32Array(g.pos), 3)); o.setAttribute('normal', new kit.Attribute(new Float32Array(g.nor), 3)); o.setAttribute('uv', new kit.Attribute(new Float32Array(g.face), 2)); o.setIndex(g.idx); return o;
  }
  function material(name, U) {
    const b = BATCHES[name], kit = k(), map = b.tex ? texture(b.tex) : null, o = { roughness: b.r, metalness: b.m || 0 }; if (map) o.map = map; if (map && b.bump) { o.bumpMap = map; o.bumpScale = b.bump; }
    if (b.glass) { o.transparent = true; o.opacity = b.glass; o.depthWrite = false; } if (b.warm) { o.emissive = 0xffcf90; o.emissiveIntensity = 1.3; }
    const m = new kit.Std(o), own = patchSurface(m, U, { tileV: { x: (b.size || [1])[0], y: (b.size || [1, 1])[1] }, bev: b.bev, aoV: { x: (b.ao || [0])[0], y: (b.ao || [0, 0])[1] }, grain: b.grain, face: !!b.bev, water: b.water, light: b.light && !b.warm ? 1 : 0 });
    return { m, own };
  }
  const api = { texture, geometry, material, dispose() { for (const t of Object.values(tex)) t.dispose(); } };
  if (assets) SHARED.set(assets, api); return api;
}

/** boxes: [x, 中心の高さ, z, 幅, 高さ, 奥行, 材質, …]（off から見た位置）→ { 組の名前: { im, m, own } } */
export function boxBatches({ kit, surf, boxes, U, root, off, shadow = true, only = null }) {
  const by = {}, out = {}, d = new kit.Group(), white = (c) => ({ toArray(a, i) { a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; return a; } });
  for (const b of boxes) if (b[6] !== HIDDEN) (by[matOf(b[6])[0]] ||= []).push(b);
  for (const [name, list] of Object.entries(by)) {
    const B = BATCHES[name], { m, own } = surf.material(name, U), im = new kit.Inst(surf.geometry(B.soft ? 'soft' : B.bev ? 'hard' : 'plain'), m, list.length);
    list.forEach((b, i) => { d.position.set(off.x + b[0], off.y + b[1], off.z + b[2]); d.scale.set(b[3], b[4], b[5]); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, white(linRGB(matOf(b[6])[1]))); });
    im.castShadow = shadow ? !B.glass && !B.light && (!only || only.has(name)) : false; im.receiveShadow = true; if (B.glass) im.renderOrder = 3; root.add(im); out[name] = { im, m, own };
  }
  return out;
}
