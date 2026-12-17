// ライネルの馬の胴体（箱と円柱の組み合わせ）。人型の上半身は元ゲームの敵として描かれるので、ここは下半身・角・弓だけを作る
// 向きは +z がプレイヤー側。胴体は後ろ（-z）へ伸びる
export function createModel({ kit, scene }) {
  const g = new kit.Group(), mats = [], geos = [];
  const mat = (c, r = 0.85) => { const m = new kit.Std({ color: c, roughness: r }); mats.push(m); return m; };
  const body = mat(0x4a3022), dark = mat(0x23160f), horn = mat(0xd8d0bc, 0.5), bow = mat(0x3a2a1a);
  const hornHot = new kit.Std({ color: 0xff3a1a, emissive: 0xff2200, emissiveIntensity: 1.2, roughness: 0.4 }); mats.push(hornHot);
  const box = (m, w, h, d, x, y, z, parent = g) => { const geo = new kit.Box(w, h, d); geos.push(geo); const o = new kit.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  box(body, 1.45, 1.05, 2.7, 0, 1.15, -1.2);            // 腹
  box(body, 1.25, 1.2, 1.1, 0, 1.3, 0.25);              // 胸
  box(dark, 0.9, 0.5, 2.2, 0, 1.78, -1.2);              // 背のたてがみ
  const legs = [];
  for (const [x, z] of [[-0.5, 0.35], [0.5, 0.35], [-0.5, -2.05], [0.5, -2.05]]) {
    const leg = new kit.Group(); leg.position.set(x, 1.0, z); g.add(leg);
    box(dark, 0.32, 1.0, 0.34, 0, -0.5, 0, leg); box(body, 0.36, 0.34, 0.4, 0, -1.0, 0.04, leg); legs.push(leg);
  }
  const tail = new kit.Group(); tail.position.set(0, 1.5, -2.55); g.add(tail); box(dark, 0.22, 0.22, 1.3, 0, -0.1, -0.55, tail); tail.rotation.x = 0.5;
  const hornL = [];   // 頭の位置は呼び出し側が headY で渡す
  const bowG = new kit.Group(); g.add(bowG);
  box(bow, 0.08, 1.8, 0.08, 0, 0, 0, bowG); box(bow, 0.06, 0.06, 0.6, 0, 0.8, 0.28, bowG); box(bow, 0.06, 0.06, 0.6, 0, -0.8, 0.28, bowG);
  for (const s of [-1, 1]) { const h = box(horn, 0.14, 0.7, 0.14, s * 0.28, 0, 0.05); h.rotation.z = -s * 0.5; hornL.push(h); }
  scene.add(g); g.visible = false;
  const ang = (t, f, p) => Math.sin(t * f + p);
  return {
    group: g,
    // p: 足元の位置、yaw: プレイヤーの向き、t: 経過秒、move: 0〜1 の動き量、headY: 頭の高さ、enraged: 激昂中、aim: 0〜1 の弓の引き
    update({ p, yaw, t, move, headY, enraged, aim, visible }) {
      g.visible = !!visible; if (!visible) return;
      g.position.set(p.x, p.y, p.z); g.rotation.y = yaw;
      legs.forEach((l, i) => { l.rotation.x = ang(t, 9, i % 2 ? 0 : Math.PI) * 0.55 * move; });
      tail.rotation.x = 0.5 + ang(t, 3, 0) * 0.15;
      hornL.forEach((h) => { h.position.y = headY + 0.15; h.position.z = 0.1; h.material = enraged ? hornHot : horn; });
      bowG.position.set(-0.75, headY - 0.9, 0.7); bowG.rotation.set(0, 0.2, 0.1 - aim * 0.25);
    },
    dispose() { scene.remove(g); for (const o of geos) o.dispose(); for (const m of mats) m.dispose(); },
  };
}
