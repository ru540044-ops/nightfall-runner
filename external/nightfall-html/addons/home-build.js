// 自宅の 3D 化と当たり判定。箱の表（home-plan.planOf）を、材質の組（home-mats の BATCHES）ごとに 1 つの InstancedMesh にまとめて描く。
//  - いつも描く箱（建物・庭）+ 今いる階の箱（家具・幅木など）。階が変わったときだけ並べ直す
//  - 家具のモデルは home-models（近い順に、三角形の上限まで）
//  - 固体の箱は、ゲームの固体の表（X.solids()）へ足す。作り直し・片付け・ゲーム側の作り直し（RESTART）のあとの再登録にも対応する
import { planOf, GROUND_Y } from './home-plan.js';
import { tierOf, elevOf, garageW, GH } from './home-tiers.js';
import { BATCHES, matOf, HIDDEN } from './home-mats.js';
import { bevelGeo, linRGB, patchSurface } from './home-surface.js';
import { createModels, chooseItems } from './home-models.js';

const NO_SHADOW = new Set(['glass', 'water', 'lamp', 'led']);
// 部屋の中の明るさ: 灯りの色（線形）と、夜・昼の強さ
const GLOW = [1, 0.78, 0.55], NIGHT = 0.4, DAY = 0.3;

export function createHomeBuild({ X, G, assets = null, doc = globalThis.document }) {
  let root = null, batches = {}, geos = [], mine = [], key = '', lit = true, plan = null, off = null, models = null, shown = {}, moved = null, tier = null, wait = 0;
  const surf = {}, k = () => X.kit(), solids = () => X.solids();
  const ground = (id) => GROUND_Y + elevOf(id);   // 空中の台の上面
  const U = { uLo: { value: null }, uHi: { value: null }, uLo2: { value: null }, uHi2: { value: null }, uGlow: { value: null }, uWin: { value: 1 }, uTime: { value: 0 } };

  function texture(name) {   // 写真の質感。1 度だけ読み込んで使い回す
    if (surf[name] || !assets || !assets.surfaces[name] || !doc) return surf[name] || null;
    const img = new doc.defaultView.Image(), t = new (k().Texture)(img); t.version = 0; t.wrapS = t.wrapT = 1000; t.anisotropy = 4; t.colorSpace = 'srgb';
    img.onload = () => { t.needsUpdate = true; }; img.src = 'data:image/webp;base64,' + assets.surfaces[name]; return (surf[name] = t);
  }
  function geometry(kind) {
    const kit = k(); if (geos[kind]) return geos[kind]; if (kind === 'plain') return (geos.plain = new kit.Box(1, 1, 1));
    const g = bevelGeo(kind === 'soft'), o = new kit.Geometry(); o.setAttribute('position', new kit.Attribute(new Float32Array(g.pos), 3)); o.setAttribute('normal', new kit.Attribute(new Float32Array(g.nor), 3)); o.setAttribute('uv', new kit.Attribute(new Float32Array(g.face), 2)); o.setIndex(g.idx); return (geos[kind] = o);
  }
  function material(name) {
    const b = BATCHES[name], kit = k(), map = b.tex ? texture(b.tex) : null, o = { roughness: b.r, metalness: b.m || 0 }; if (map) o.map = map; if (map && b.bump) { o.bumpMap = map; o.bumpScale = b.bump; }
    if (b.glass) { o.transparent = true; o.opacity = b.glass; o.depthWrite = false; } if (b.warm) { o.emissive = 0xffcf90; o.emissiveIntensity = 1.3; }
    const m = new kit.Std(o), own = patchSurface(m, U, { tileV: { x: (b.size || [1])[0], y: (b.size || [1, 1])[1] }, bev: b.bev, aoV: { x: (b.ao || [0])[0], y: (b.ao || [0, 0])[1] }, grain: b.grain, face: !!b.bev, water: b.water, light: b.light && !b.warm ? 1 : 0 });
    return { m, own };
  }
  function remove() {
    if (root) { root.removeFromParent(); for (const q of Object.values(batches)) { q.im.dispose && q.im.dispose(); q.m.dispose(); } for (const g of Object.values(geos)) g.dispose(); if (models) models.dispose(); }
    const s = solids(); if (s && mine.length) { const set = new Set(mine); for (let i = s.length - 1; i >= 0; i--) if (set.has(s[i])) s.splice(i, 1); }
    root = models = plan = off = moved = null; batches = {}; geos = {}; mine = []; key = ''; shown = {};
  }
  // 階 f の箱を並べる（いつも描く箱は先頭に 1 度だけ入れてある）
  const dummy = () => (dummy.g ||= new (k().Group)());
  function put(q, i, b) { const d = dummy(); d.position.set(off.x + b[0], off.y + b[1], off.z + b[2]); d.scale.set(b[3], b[4], b[5]); d.updateMatrix(); q.im.setMatrixAt(i, d.matrix); q.im.setColorAt(i, q.color(b[6])); }
  // at（家の中心から見たプレイヤー）から R m より遠い箱は並べない。3 m 動くか、階が変わったら並べ直す
  function showFloor(f, at = null, R = 24) {
    if (shown.floor === f && (!at || (shown.at && Math.hypot(at.x - shown.at.x, at.z - shown.at.z) < 3))) return; shown.floor = f; shown.at = at && { x: at.x, z: at.z };
    for (const q of Object.values(batches)) {
      let n = q.base; for (const b of q.floors[f] || []) if (!at || Math.hypot(Math.max(0, Math.abs(b[0] - at.x) - b[3] / 2), Math.max(0, Math.abs(b[2] - at.z) - b[5] / 2)) < R) put(q, n++, b);
      q.im.count = n; q.im.visible = n > 0; q.im.instanceMatrix.needsUpdate = true; if (q.im.instanceColor) q.im.instanceColor.needsUpdate = true; q.im.boundingSphere = null;
    }
  }
  // 段階 id を (ox, oz) に建てる。同じ物をもう一度建てても何も起きない
  function build(id, ox, oz) {
    const kit = k(), scene = X.scene(); if (!kit || !scene) return false;
    if (key === `${id}:${ox}:${oz}` && root) return true;
    remove(); plan = planOf(id); tier = tierOf(id); off = { x: ox, y: ground(id), z: oz }; root = new kit.Group(); geos = {};
    const hh = (tier.floors || 1) * (tier.fh || tier.h), V = (x, y, z) => new kit.Vec3(x, y, z);
    U.uLo.value = V(ox - tier.w / 2, off.y - 0.1, oz - tier.d / 2); U.uHi.value = V(ox + tier.w / 2, off.y + hh, oz + tier.d / 2); U.uGlow.value = V(0, 0, 0);
    U.uLo2.value = V(ox + tier.w / 2, off.y - 0.1, oz + tier.d / 2 - tier.gd); U.uHi2.value = V(ox + tier.w / 2 + garageW(tier), off.y + GH, oz + tier.d / 2); U.uWin.value = id === 'shelter' ? 0 : 1;
    const by = {}; plan.boxes.forEach((b, i) => { if (b[6] === HIDDEN) return; const n = matOf(b[6])[0], q = (by[n] ||= { all: [], floors: {} }), f = plan.tags[i]; if (f === null || f === undefined) q.all.push(b); else (q.floors[f] ||= []).push(b); });
    for (const [name, q] of Object.entries(by)) {
      const B = BATCHES[name], cap = q.all.length + Math.max(0, ...Object.values(q.floors).map((l) => l.length)), { m, own } = material(name), im = new kit.Inst(geometry(B.soft ? 'soft' : B.bev ? 'hard' : 'plain'), m, cap), cols = {};
      const o = (batches[name] = { im, m, own, base: q.all.length, floors: q.floors, color: (mat) => (cols[mat] ||= { c: linRGB(matOf(mat)[1]), toArray(a, i) { a[i] = this.c[0]; a[i + 1] = this.c[1]; a[i + 2] = this.c[2]; return a; } }) });
      im.castShadow = !NO_SHADOW.has(name); im.receiveShadow = true; if (B.glass) im.renderOrder = B.water ? 2 : 3; q.all.forEach((b, i) => put(o, i, b)); im.count = q.all.length; root.add(im);
    }
    if (assets && assets.models && plan.items.length && doc) { models = createModels({ kit, doc, data: assets.models, U }); models.mount(root, plan.items); }
    scene.add(root); scene.traverse((o) => { if (o.isDirectionalLight) o.userData.day = -1; });   // 影を描き直させる
    const s = solids();
    if (s) for (const b of plan.boxes) if (b[7]) { const o = { x: ox + b[0] - b[3] / 2, X: ox + b[0] + b[3] / 2, y: off.y + b[1] - b[4] / 2, Y: off.y + b[1] + b[4] / 2, z: oz + b[2] - b[5] / 2, Z: oz + b[2] + b[5] / 2, nrHome: true }; s.push(o); mine.push(o); }
    key = `${id}:${ox}:${oz}`; showFloor(0); light(1); return true;
  }
  // 灯り: 夜は部屋じゅうを暖かく照らす。昼も少しつける。発電所を切ると消える
  function light(day) {
    const n = 1 - Math.min(1, Math.max(0, day)), g = lit ? (U.uWin.value ? DAY + (NIGHT - DAY) * n : NIGHT) : 0.012; if (U.uGlow.value) U.uGlow.value.set(GLOW[0] * g, GLOW[1] * g, GLOW[2] * g);
    if (batches.led) batches.led.own.uSelf.value = lit ? 1.15 : 0.06; if (batches.lamp) batches.lamp.m.emissiveIntensity = lit ? 1.3 : 0.02;
  }
  // 近くの家具だけを並べる。1 m 動くか、階が変わったら選び直す
  function around(P) {
    const at = { x: P.x - off.x, y: P.y - off.y, z: P.z - off.z }, fh = tier.fh || 4, floors = tier.floors || 1, far = Math.hypot(at.x, at.z) > 70 || at.y < -12 || at.y > floors * fh + 12;
    root.visible = Math.hypot(at.x, at.z) < 420; if (!root.visible) return;
    const touch = !!(doc && doc.defaultView.matchMedia && doc.defaultView.matchMedia('(pointer: coarse)').matches);
    showFloor(far ? -1 : Math.min(floors - 1, Math.max(0, Math.floor((at.y + 0.6) / fh))), far ? null : at, touch ? 15 : 24);
    if (!models) return; if (moved && moved.far === far && Math.hypot(at.x - moved.x, at.z - moved.z) < 1 && Math.abs(at.y - moved.y) < 0.8) return; moved = { ...at, far };
    const r = far ? { list: [], tris: 0 } : chooseItems(plan.items, at, models.tris, { range: touch ? 20 : 30, budget: touch ? 42000 : 90000, fh: tier.lux ? fh : tier.h + 0.1 });
    shown.items = r.list.length; shown.tris = r.tris; models.show(r.list, off);
  }
  return {
    build, remove, get built() { return !!root; }, get solidCount() { return mine.length; }, get meshCount() { return Object.keys(batches).length + (models ? models.drawn + 1 : 0); }, get batchCount() { return Object.keys(batches).length; }, get shown() { return { ...shown, boxes: Object.values(batches).reduce((a, q) => a + q.im.count, 0) }; },
    // 毎フレーム（重い処理は 0.2 秒ごと）。ゲームが固体の表を作り直していたら登録し直す
    tick(day, now = 0) {
      if (!root) return; U.uTime.value = now % 1000;
      if (now >= wait || now < wait - 1) { wait = now + 0.2; light(day); const p = X.player && X.player(); if (p && p.p) around(p.p); }
      const s = solids(); if (s && mine.length && Math.floor(now) % 3 === 0 && !s.includes(mine[0])) for (const o of mine) s.push(o);
    },
    // 発電所の入り切り。切ると部屋の灯りを落とす
    setLights(on) { lit = !!on; if (root) light(0); wait = 0; },
    get lit() { return lit; },
    ground,
    dispose() { remove(); for (const t of Object.values(surf)) t.dispose(); },
  };
}
