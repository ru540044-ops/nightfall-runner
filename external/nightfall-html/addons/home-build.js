// 自宅の 3D 化と当たり判定。箱の表（home-plan.boxesOf）を、材質ごとに 1 つの InstancedMesh にまとめて描く（家 1 軒でドローコール 9 以下）。
// 固体の箱は、ゲームの固体の表（X.solids()）へ足す。作り直し・片付け・ゲーム側の作り直し（RESTART）のあとの再登録にも対応する。
import { boxesOf, GROUND_Y } from './home-plan.js';
import { elevOf } from './home-tiers.js';

const MATS = {
  wall: { c: 0xcfc2ab, r: 0.92 }, trim: { c: 0x4a3b2e, r: 0.8 }, roof: { c: 0x3b302b, r: 0.92 }, floor: { c: 0x8c7c66, r: 0.96 },
  metal: { c: 0x59636d, r: 0.45, m: 0.7 }, cloth: { c: 0x6f87a9, r: 1 }, wood: { c: 0x7d5736, r: 0.9 },
  glass: { c: 0xffd78f, r: 0.3, e: 0xffb860, ei: 0.15 }, term: { c: 0x66e6ff, r: 0.3, e: 0x66e6ff, ei: 1.5 },
  // 豪華な家（タワマン・シェルター・セキュリティーハウス）で足した材質
  marble: { c: 0xe8e4dc, r: 0.22, m: 0.05 }, dark: { c: 0x23272d, r: 0.5, m: 0.3 }, water: { c: 0x2a9bd6, r: 0.1, e: 0x1c7fb5, ei: 0.35 },
  warm: { c: 0xffe0a0, r: 0.5, e: 0xffcf80, ei: 1.1 }, concrete: { c: 0x7f8184, r: 0.95 }, earth: { c: 0x4b4034, r: 1 },
};

export function createHomeBuild({ X, G }) {
  let root = null, meshes = [], mats = [], geo = null, mine = [], glass = null, key = '', lit = true; const named = {};
  const k = () => X.kit(), solids = () => X.solids();
  const ground = (id) => GROUND_Y + elevOf(id);   // 小・中・大は道路（y=-18）の上。豪華な家は空中の台の上（elev）

  function remove() {
    if (root) { root.removeFromParent(); for (const m of meshes) m.dispose && m.dispose(); for (const m of mats) m.dispose(); if (geo) geo.dispose(); }
    const s = solids(); if (s && mine.length) { const set = new Set(mine); for (let i = s.length - 1; i >= 0; i--) if (set.has(s[i])) s.splice(i, 1); }
    root = null; meshes = []; mats = []; geo = null; mine = []; glass = null; key = ''; for (const k2 of Object.keys(named)) delete named[k2];
  }
  const applyLit = () => { for (const n of ['warm', 'water']) { const m = named[n]; if (m && m.userData.ei) m.emissiveIntensity = lit ? m.userData.ei : m.userData.ei * 0.03; } };
  // 段階 id を (ox, oz) に建てる。同じ物をもう一度建てても何も起きない
  function build(id, ox, oz) {
    const kit = k(), scene = X.scene(); if (!kit || !scene) return false;
    if (key === `${id}:${ox}:${oz}` && root) return true;
    remove();
    const list = boxesOf(id), gy = ground(id), by = {};
    for (const b of list) (by[b[6]] ||= []).push(b);
    root = new kit.Group(); geo = new kit.Box(1, 1, 1); const dummy = new kit.Group();
    for (const [name, arr] of Object.entries(by)) {
      const d = MATS[name] || MATS.wall;
      const m = new kit.Std({ color: d.c, roughness: d.r, metalness: d.m || 0, emissive: d.e || 0x000000, emissiveIntensity: d.ei || 0 });
      const im = new kit.Inst(geo, m, arr.length); im.frustumCulled = false;
      arr.forEach((b, i) => { dummy.position.set(ox + b[0], gy + b[1], oz + b[2]); dummy.scale.set(b[3], b[4], b[5]); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
      im.instanceMatrix.needsUpdate = true; root.add(im); meshes.push(im); mats.push(m); if (name === 'glass') glass = m; named[name] = m; if (d.ei) m.userData.ei = d.ei;
    }
    scene.add(root);
    const s = solids();
    if (s) for (const b of list) if (b[7]) { const o = { x: ox + b[0] - b[3] / 2, X: ox + b[0] + b[3] / 2, y: gy + b[1] - b[4] / 2, Y: gy + b[1] + b[4] / 2, z: oz + b[2] - b[5] / 2, Z: oz + b[2] + b[5] / 2, nrHome: true }; s.push(o); mine.push(o); }
    applyLit(); key = `${id}:${ox}:${oz}`; return true;
  }
  return {
    build, remove, get built() { return !!root; }, get solidCount() { return mine.length; }, get meshCount() { return meshes.length; },
    // 昼は窓を暗く、夜は明るく。ゲームが固体の表を作り直していたら登録し直す
    tick(day, now = 0) {
      if (glass) glass.emissiveIntensity = lit ? 0.12 + (1 - Math.min(1, Math.max(0, day))) * 1.5 : 0.01;
      const s = solids(); if (root && s && mine.length && Math.floor(now) % 3 === 0 && !s.includes(mine[0])) for (const o of mine) s.push(o);
    },
    // 発電所の入り切り。切ると窓・間接照明・水の光を落とす（端末の光は残す）
    setLights(on) { lit = !!on; applyLit(); },
    get lit() { return lit; },
    ground,
  };
}
