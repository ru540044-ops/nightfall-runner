// スーパーの見た目。いちばん近い店を 1 軒だけ組み立てる（離れたら片付ける）。買い物・店員・当たり判定は元のまま。
//  - 建物: box-batch.js（家と同じ質感） / 商品と看板: 1 枚の絵を使う箱と円柱 / 果物: Poly Haven（CC0）の形
//  - 中の商品と果物は、近い時だけ描く
import { surfacesOf, boxBatches } from './box-batch.js';
import { patchModel } from './home-surface.js';
import { decodeModel } from './home-models.js';
import { storeGoods } from './store-goods.js';
import { CELLS, drawAtlas } from './store-print.js';

const SHOW = 150, DROP = 175, INNER = 30, FRUIT_R = 14;

export function createStoreView({ X, assets, foods = {}, doc = globalThis.document, groundY = -18 }) {
  let root = null, at = null, inner = [], fruit = [], own = null, atlas = null, wait = 0, U = null, made = [];
  const stores = () => globalThis.__nrStores || [];

  // 印刷物の材質: 絵の中の枠（iC）と明るさ（iE）を 1 個ずつ変えられる
  function printMaterial(kit) {
    if (!atlas) { atlas = new kit.Texture(drawAtlas(doc.createElement('canvas'))); atlas.flipY = false; atlas.colorSpace = 'srgb'; atlas.anisotropy = 4; atlas.needsUpdate = true; }
    const m = new kit.Std({ map: atlas, roughness: 0.55, metalness: 0 }); patchModel(m, U, 0); const base = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      base(s); s.vertexShader = 'attribute vec4 iC; attribute float iE; varying float vE;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  { vec2 q = abs(normal.y) > .7 ? vec2(.5, .97) : uv; if (abs(normal.x) > .99) q.x = .03 + q.x * .04; vMapUv = iC.xy + vec2(q.x, 1. - q.y) * iC.zw; vE = iE; }');
      s.fragmentShader = 'varying float vE;\n' + s.fragmentShader.replace('diffuseColor.rgb * uSelf', 'diffuseColor.rgb * vE');
    };
    m.customProgramCacheKey = () => 'nr-print'; return m;
  }
  function printMesh(kit, geo, mat, list, d) {
    const im = new kit.Inst(geo, mat, list.length), IA = im.instanceMatrix.constructor, C = new Float32Array(list.length * 4), E = new Float32Array(list.length);
    list.forEach((p, i) => { d.position.set(at.x + p.x, groundY + p.y, at.z + p.z); d.rotation.set(0, p.yaw || 0, 0); d.scale.set(p.w, p.h, p.d); d.updateMatrix(); im.setMatrixAt(i, d.matrix); C.set(CELLS[p.cell], i * 4); E[i] = p.glow; });
    geo.setAttribute('iC', new IA(C, 4)); geo.setAttribute('iE', new IA(E, 1)); im.receiveShadow = true; root.add(im); made.push(geo, im); return im;
  }
  function build(s) {
    const kit = X.kit(), scene = X.scene(); if (!kit || !scene) return; at = s; const g = storeGoods(s), V = (x, y, z) => new kit.Vec3(x, y, z), { zf, zb, xl, xr } = g.plan.spec, far = V(0, -999, 0);
    U = { uLo: { value: V(s.x + xl + 0.1, groundY - 0.1, s.z + zb + 0.1) }, uHi: { value: V(s.x + xr - 0.1, groundY + 4.1, s.z + zf - 0.2) }, uLo2: { value: far }, uHi2: { value: far }, uGlow: { value: V(0.4, 0.42, 0.43) }, uWin: { value: 1 }, uTime: { value: 0 } };
    root = new kit.Group(); const d = new kit.Group(), off = { x: s.x, y: groundY, z: s.z }; own = boxBatches({ kit, surf: surfacesOf({ X, assets, doc }), boxes: g.plan.boxes, U, root, off, only: new Set(['paint', 'concrete', 'metal']) });
    const mat = printMaterial(kit), pick = (inside, round) => g.prints.filter((p) => p.inside === inside && !!p.round === round); made.push(mat); printMesh(kit, new kit.Box(1, 1, 1), mat, pick(false, false), d);
    inner = [printMesh(kit, new kit.Box(1, 1, 1), mat, pick(true, false), d), printMesh(kit, new kit.Cyl(0.5, 0.5, 1, 10), mat, pick(true, true), d)]; fruit = [];
    for (const [name, e] of Object.entries(foods)) {
      const list = g.foods.filter((f) => f.m === name); if (!list.length) continue;
      const q = decodeModel(e, (t) => doc.defaultView.atob(t)), geo = new kit.Geometry(), img = new doc.defaultView.Image(), t = new kit.Texture(img); t.version = 0; t.flipY = false; t.wrapS = t.wrapT = 1000; t.colorSpace = 'srgb'; img.onload = () => { t.needsUpdate = true; }; img.src = 'data:image/webp;base64,' + e.tex;
      for (const [n, a, k] of [['position', q.pos, 3], ['normal', q.nor, 3], ['uv', q.uv, 2]]) geo.setAttribute(n, new kit.Attribute(a, k)); geo.setIndex(Array.from(q.idx));
      const m = new kit.Std({ map: t, roughness: e.r, metalness: 0 }), im = new kit.Inst(geo, m, list.length); patchModel(m, U, 0.06); d.scale.set(1, 1, 1);
      list.forEach((f, i) => { d.position.set(s.x + f.x, groundY + f.y, s.z + f.z); d.rotation.set(0, f.yaw, 0); d.scale.setScalar(f.s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.receiveShadow = true; root.add(im); fruit.push(im); made.push(geo, m, t, im);
    }
    scene.add(root); scene.traverse((o) => { if (o.isDirectionalLight) o.userData.day = -1; });   // 影を描き直させる
  }
  function remove() { if (!root) return; root.removeFromParent(); for (const q of Object.values(own)) { q.im.geometry.dispose(); q.m.dispose(); q.im.dispose && q.im.dispose(); } for (const o of made) o.dispose && o.dispose(); made = []; inner = []; fruit = []; root = own = at = null; }
  return {
    get built() { return at; }, get meshCount() { return root ? root.children.filter((c) => c.visible).length : 0; }, remove,
    /** day = 昼の明るさ 0〜1。0.25 秒ごとに、近い店を選び直す */
    tick(day, now = 0) {
      if (now < wait && now > wait - 1) return; wait = now + 0.25; const pl = X.player && X.player(), p = pl && pl.p; if (!p) return;
      let best = null, bd = 1e9; for (const s of stores()) { const q = Math.hypot(s.x - p.x, s.z - p.z); if (q < bd) { bd = q; best = s; } }
      if (at && (X.deepOn() || best !== at || bd > DROP)) remove(); if (!at && best && bd < SHOW && !X.deepOn()) build(best); if (!root) return;
      const near = Math.max(0, Math.abs(p.x - at.x) - at.w / 2, Math.abs(p.z - at.z) - at.d / 2); for (const m of inner) m.visible = near < INNER && p.y < groundY + 9; for (const m of fruit) m.visible = near < FRUIT_R && p.y < groundY + 9;
      const n = 1 - Math.min(1, Math.max(0, day)), k = 0.3 + 0.16 * n; U.uGlow.value.set(k * 0.97, k, k * 1.02);
    },
  };
}
