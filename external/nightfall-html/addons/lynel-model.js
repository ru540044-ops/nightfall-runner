// ライネルの馬の体・角・弓を描く。形は lynel-body.js。人型の上半身は敵として zombie-view が描く（巨人の体の、脚を消したもの）
// 向きは +z がプレイヤー側。胴体は後ろ（-z）へ伸びる
import { trunk, leg, tail, horns, bow } from './lynel-body.js';

/** 向きの無い法線（つぶれた面）を上向きにする。残すと、その 1 画素の計算が壊れて、にじみの処理で画面全体が黒くなる */
export function safeNormals(n) { for (let i = 0; i < n.length; i += 3) if (!(Math.hypot(n[i], n[i + 1], n[i + 2]) > 0.5)) { n[i] = n[i + 2] = 0; n[i + 1] = 1; } return n; }

export function createModel({ kit, scene }) {
  const g = new kit.Group(), mats = [], geos = [], keep = (m) => { mats.push(m); return m; }, bump = kit.noise || null;
  const skin = keep(new kit.Std({ vertexColors: true, roughness: 0.62, bumpMap: bump, bumpScale: 1.3 })), bone = keep(new kit.Std({ vertexColors: true, roughness: 0.55 })), hot = keep(new kit.Std({ vertexColors: true, emissive: 0xff2200, emissiveIntensity: 1.2, roughness: 0.4 }));
  const mesh = (d, m, parent = g) => { const geo = new kit.Geometry(), at = (a, n) => new kit.Attribute(new Float32Array(a), n); geo.setAttribute('position', at(d.pos, 3)); geo.setAttribute('color', at(d.col, 3)); geo.setAttribute('uv', at(d.uv, 2)); geo.setIndex(d.idx); geo.computeVertexNormals(); safeNormals(geo.attributes.normal.array); geos.push(geo); const o = new kit.Mesh(geo, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  mesh(trunk(), skin); const legs = [[-0.36, 0.38, 1], [0.36, 0.38, 1], [-0.34, -2.05, 0], [0.34, -2.05, 0]].map(([x, z, front], i) => {
    const d = leg(!!front, i === 1 || i === 2), up = new kit.Group(), low = new kit.Group(); up.position.set(x, front ? 1.45 : 1.48, z); low.position.set(...d.knee); g.add(up); up.add(low); mesh(d.up, skin, up); mesh(d.low, skin, low); return { up, low, front, phase: [0, 0.6, Math.PI, Math.PI + 0.6][i] };
  });
  const tailG = new kit.Group(); tailG.position.set(0, 1.62, -2.6); g.add(tailG); mesh(tail(), skin, tailG);
  const head = mesh(horns(), bone), bowG = new kit.Group(); g.add(bowG); mesh(bow(), bone, bowG);
  scene.add(g); g.visible = false; let fell = -1; const gait = (t, k) => { for (const l of legs) { const a = t * 9 + l.phase, s = Math.sin(a), up = Math.max(0, Math.cos(a)); l.up.rotation.x = s * 0.55 * k; l.low.rotation.x = (l.front ? 1.1 : -0.9) * up * k * (l.front ? 1 : -1); } };
  return {
    group: g,
    // p: 足元の位置、yaw: プレイヤーの向き、t: 経過秒、move: 0〜1 の動き量、headY: 頭の高さ、enraged: 激昂中、aim: 0〜1 の弓の引き
    update({ p, yaw, t, move, headY, enraged, aim, visible }) {
      g.visible = !!visible; if (!visible) return; fell = -1; head.visible = bowG.visible = true;
      g.position.set(p.x, p.y + Math.abs(Math.sin(t * 9)) * 0.07 * move, p.z); g.rotation.set(0, yaw, 0); gait(t, move);
      tailG.rotation.set(0.12 + Math.sin(t * 3) * 0.12 + move * 0.5, 0, Math.sin(t * 2.1) * 0.2);
      head.position.set(0, headY - 0.3, 0.12); head.material = enraged ? hot : bone;
      bowG.position.set(-0.75, headY - 0.9, 0.7); bowG.rotation.set(0, 0.2, 0.1 - aim * 0.25);
    },
    /** 倒れた後: 横に倒れ、8.5 秒で沈んで消える（上半身の死体と同じ長さ） */
    fall(dt) {
      if (fell < 0) { if (!g.visible) return; fell = 0; head.visible = bowG.visible = false; g.userData.y = g.position.y; } fell += dt; if (fell > 10) { g.visible = false; return; }
      const k = Math.min(1, fell / 0.75), e = k * k; g.rotation.z = e * 1.42; g.position.y = g.userData.y + e * 0.3 - Math.max(0, fell - 8.5) * 0.7; for (const l of legs) { l.up.rotation.x = (l.front ? -0.5 : 0.4) * e; l.low.rotation.x = (l.front ? 1.0 : 0.6) * e; }
    },
    dispose() { scene.remove(g); for (const o of geos) o.dispose(); for (const m of mats) m.dispose(); },
  };
}
