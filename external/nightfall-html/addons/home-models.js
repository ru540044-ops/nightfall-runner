// 家の家具（実物スキャンを軽くした形。Poly Haven・CC0）。種類ごとに InstancedMesh 1 つで、プレイヤーの近くの物だけを並べる。
//  - decodeModel: assets/home/models.json の 1 件（base64）を、位置・法線・UV・添字に戻す（純関数）
//  - chooseItems: 同じ階・近い順に、三角形の上限まで選ぶ（純関数）
//  - createModels: 描画。足元のやわらかい影（1 ドローコール）も付ける
import { patchModel } from './home-surface.js';

// 自分で光る家具（電気がついているときだけ）
const SELF = { lamp: 1.5, chandelier: 0.9 };

export function bytesOf(b64, atobFn = globalThis.atob) { const s = atobFn(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
export function decodeModel(e, atobFn) {
  const v = new Int16Array(bytesOf(e.v, atobFn).buffer), t = new Uint16Array(bytesOf(e.t, atobFn).buffer), n = new Int8Array(bytesOf(e.nr, atobFn).buffer), i = new Uint16Array(bytesOf(e.i, atobFn).buffer);
  const pos = new Float32Array(v.length), uv = new Float32Array(t.length), nor = new Float32Array(n.length);
  for (let k = 0; k < v.length; k++) pos[k] = (v[k] / 32767) * e.ext;
  for (let k = 0; k < t.length; k++) uv[k] = (t[k] / 65535) * e.us;
  for (let k = 0; k < n.length; k++) nor[k] = n[k] / 127;
  return { pos, uv, nor, idx: i, tris: e.tris };
}

/** items: [{ m, x, y, z, yaw, s, r }]（家の中心から）/ at: 見る人（同じ座標系）/ tris: 種類 → 三角形の数。近い順に、同じ部屋・同じ階を優先する */
export function chooseItems(items, at, tris, { range = 26, budget = 70000, fh = 4, roomOf = null } = {}) {
  const near = [], here = roomOf ? roomOf(at) : null;
  for (const it of items) {
    const dy = it.y - at.y; if (dy < -1.6 || dy > fh) continue;   // 目の高さから見て、同じ階だけ
    const d = Math.hypot(it.x - at.x, it.z - at.z); if (d > range) continue;
    near.push({ it, d: d + (here !== null && it.r !== here ? 5 : 0) });
  }
  near.sort((a, b) => a.d - b.d); const out = []; let n = 0;
  for (const { it } of near) { const t = tris[it.m] || 0; if (n + t > budget) continue; n += t; out.push(it); }
  return { list: out, tris: n };
}

export function createModels({ kit, doc, data, U, atobFn = (s) => doc.defaultView.atob(s), makeImage = () => new doc.defaultView.Image() }) {
  const T = {}, tris = {}, sizes = {}; for (const [k, e] of Object.entries(data)) { tris[k] = e.tris; sizes[k] = e.box; }
  let root = null, dummy = null, blob = null, blobGeo = null, textures = [], used = {};
  const image = (b64, srgb) => {
    if (b64[0] === '@') b64 = data[b64.slice(1)].tex;   // 他の物と同じ絵
    const img = makeImage(), t = new kit.Texture(img); t.flipY = false; t.wrapS = t.wrapT = 1000; t.anisotropy = 2; if (srgb) t.colorSpace = 'srgb'; t.version = 0;
    img.onload = () => { t.needsUpdate = true; }; img.src = 'data:image/webp;base64,' + b64; textures.push(t); return t;
  };
  function kind(name, cap) {
    const e = data[name]; if (!e) return null;
    const d = decodeModel(e, atobFn), g = new kit.Geometry(); g.setAttribute('position', new kit.Attribute(d.pos, 3)); g.setAttribute('normal', new kit.Attribute(d.nor, 3)); g.setAttribute('uv', new kit.Attribute(d.uv, 2)); g.setIndex(Array.from(d.idx));
    const o = { map: image(e.tex, true), roughness: e.r, metalness: e.m }; const self = SELF[name] || 0; if (e.a) { o.alphaTest = 0.42; o.side = 2; } if (e.nm) o.normalMap = image(e.nm, false);
    const m = new kit.Std(o); patchModel(m, U, self);
    const im = new kit.Inst(g, m, cap); im.count = 0; im.castShadow = true; im.receiveShadow = true; im.visible = false; root.add(im); return { im, g, m };
  }
  // 足元の影: 真ん中が濃い丸ぼかしを、物の大きさに広げて床に置く
  function makeBlob(cap) {
    const c = doc.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 6, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(0.6, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const t = new kit.Texture(c), m = new kit.Basic({ map: t, transparent: true, depthWrite: false, color: 0x000000 }); m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
    blobGeo = new kit.Geometry(); blobGeo.setAttribute('position', new kit.Attribute(new Float32Array([-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5]), 3)); blobGeo.setAttribute('uv', new kit.Attribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); blobGeo.setIndex([0, 2, 1, 0, 3, 2]);
    blob = new kit.Inst(blobGeo, m, cap); blob.count = 0; blob.renderOrder = 1; blob.visible = false; textures.push(t); root.add(blob);
  }
  return {
    tris, sizes, get drawn() { return Object.values(used).filter((k) => k.im.count).length; },
    /** 家具の一覧を渡して用意する（種類の数だけ材質を作る。絵の読み込みは後から届く） */
    mount(parent, items) {
      root = new kit.Group(); dummy = new kit.Group(); parent.add(root); used = {}; const n = {};
      for (const it of items) n[it.m] = (n[it.m] || 0) + 1;
      for (const [k, c] of Object.entries(n)) { const q = kind(k, c); if (q) used[k] = q; }
      makeBlob(Math.max(1, items.length));
    },
    /** 選んだ家具を並べる。off = 家の中心の世界座標 */
    show(list, off) {
      if (!root) return; const c = {}; let b = 0;
      for (const it of list) {
        const q = used[it.m]; if (!q) continue; const i = c[it.m] || 0; c[it.m] = i + 1;
        dummy.position.set(off.x + it.x, off.y + it.y, off.z + it.z); dummy.rotation.set(0, it.yaw, 0); dummy.scale.set(it.s, it.s, it.s); dummy.updateMatrix(); q.im.setMatrixAt(i, dummy.matrix);
        if (it.g) { const z = sizes[it.m]; dummy.position.y += 0.012; dummy.scale.set(z[0] * it.s * 1.35, 1, z[2] * it.s * 1.35); dummy.updateMatrix(); blob.setMatrixAt(b++, dummy.matrix); }
      }
      for (const [k, q] of Object.entries(used)) { q.im.count = c[k] || 0; q.im.visible = q.im.count > 0; if (q.im.count) { q.im.instanceMatrix.needsUpdate = true; q.im.boundingSphere = null; } }
      blob.count = b; blob.visible = b > 0; if (b) { blob.instanceMatrix.needsUpdate = true; blob.boundingSphere = null; }
    },
    dispose() {
      if (root) root.removeFromParent(); for (const q of Object.values(used)) { q.g.dispose(); q.m.dispose(); q.im.dispose && q.im.dispose(); }
      if (blob) { blob.material.dispose(); blobGeo.dispose(); blob.dispose && blob.dispose(); } for (const t of textures) t.dispose(); textures = []; used = {}; root = blob = null;
    },
  };
}
