// 手に持つノートパソコンの形: 本体・キー・開くふた・光る画面・支える両手。カメラに付けるので、いつも画面の下のまん中に見える。
// 武器ではない（敵に当たらない・落とさない・売れない）。明かりは足さず、画面と手前の淡い光だけで光って見せる。
import { Forge } from './weapon-forge.js';

const W = 0.31, D = 0.215, OPEN = 1.9, SCREEN = [384, 240];
/** 下から支える右手（左手は左右を返す）。本体の右の端に合わせる */
export function forgeCarry(f) {
  f.ball('glove', [0.171, -0.02, 0.046], 0.034, { k: [0.72, 0.6, 1.35], seg: 14, rows: 8 });
  for (let i = 0; i < 4; i++) { const z = 0.078 - i * 0.022, r = [0.0098, 0.0108, 0.011, 0.0105][i]; f.tube('glove', [[0.166, -0.012, z], [0.177, -0.022, z - 0.003], [0.162, -0.032, z - 0.006], [0.12, -0.027, z - 0.01], [0.075, -0.021, z - 0.012]], (u) => r * (u > 0.9 ? 0.86 : 1), { seg: 9, shade: (a) => (a === 2 ? 0.8 : 1) }); f.ball('glove', [0.181, -0.021, z - 0.003], 0.011, { seg: 8, rows: 5, shade: 1.25 }); }
  f.tube('glove', [[0.166, -0.012, 0.086], [0.18, 0.006, 0.066], [0.171, 0.0175, 0.04], [0.15, 0.0185, 0.018]], (u) => 0.0145 - u * 0.0035, { seg: 10, shade: (a) => (a === 1 ? 1.15 : 1) });
  const arm = (u) => [0.172 + u * 0.13, -0.022 - u * 0.24, 0.082 + u * 0.3];
  f.tube('glove', [0, 0.1, 0.2, 0.3].map(arm), (u) => 0.029 + u * 0.005, { seg: 14 }); f.tube('strap', [0.15, 0.165, 0.21, 0.225].map(arm), (u) => (u > 0.1 && u < 0.9 ? 0.0365 : 0.033), { seg: 14, shade: 1.1 });
  f.tube('sleeve', [0.28, 0.3, 0.36, 0.45, 0.6, 0.8, 1].map(arm), (u) => (u < 0.02 ? 0.034 : 0.043 + u * 0.016 + 0.002 * Math.sin(u * 38)), { seg: 16, shade: (i, j) => 0.92 + 0.16 * ((i * 3 + j) % 4 === 0) }); return f;
}
export function forgeBase(f) {
  f.box('body', [0, 0, 0], [W, 0.013, D], { b: 0.004 }); f.box('body', [0, 0.0068, -0.02], [W - 0.03, 0.001, 0.108], { b: 0.001, shade: 0.05 });
  for (let r = 0; r < 5; r++) for (let k = 0; k < 13; k++) if (r < 4 || k < 3 || k > 8) f.box('body', [-0.1295 + k * 0.0216, 0.0084, -0.0625 + r * 0.0212], [0.0186, 0.0026, 0.0178], { b: 0.001, shade: 0.16 });
  f.box('body', [0, 0.0084, 0.0223], [0.1262, 0.0026, 0.0178], { b: 0.001, shade: 0.16 }); f.box('body', [0, 0.0068, 0.072], [0.1, 0.0012, 0.056], { b: 0.001, shade: 1.45 }); return f;   // 空白のキー・指で動かす板
}
export function forgeLid(f) { f.box('body', [0, 0, D / 2], [W, 0.007, D], { b: 0.003 }); f.box('body', [0, -0.0038, D / 2 + 0.002], [W - 0.012, 0.001, D - 0.014], { b: 0.001, shade: 0.16 }); f.box('body', [0, 0.0042, D / 2], [0.05, 0.0012, 0.05], { b: 0.001, shade: 2.2 }); return f; }

export function createLaptop({ X, doc, tools, camera }) {
  const kit = X.kit(), { geometry, shaded, base } = tools, mesh = (g, m) => { const o = new kit.Mesh(g, m); o.castShadow = false; o.frustumCulled = false; return o; };
  const root = new kit.Group(), lid = new kit.Group(), body = base.alloy.clone(); body.color = base.alloy.color.clone().setRGB(0.42, 0.47, 0.55); body.vertexColors = true; body.onBeforeCompile = base.alloy.onBeforeCompile; body.customProgramCacheKey = shaded(base.alloy).customProgramCacheKey;
  for (const p of Object.values(forgeBase(new Forge()).finish(0.35))) root.add(mesh(geometry(p), body)); for (const p of Object.values(forgeLid(new Forge()).finish(0.35))) lid.add(mesh(geometry(p), body)); lid.position.set(0, 0.0105, -D / 2 + 0.004); root.add(lid);
  const quad = (v, n) => { const g = new kit.Geometry(); g.setAttribute('position', new kit.Attribute(new Float32Array(v), 3)); g.setAttribute('normal', new kit.Attribute(new Float32Array([...n, ...n, ...n, ...n]), 3)); g.setAttribute('uv', new kit.Attribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const cv = doc.createElement('canvas'); [cv.width, cv.height] = SCREEN; const tex = new kit.Texture(cv); tex.colorSpace = 'srgb'; tex.generateMipmaps = false; tex.minFilter = 1006;
  const a = W / 2 - 0.012, y = -0.0046; lid.add(mesh(quad([-a, y, 0.016, a, y, 0.016, a, y, D - 0.008, -a, y, D - 0.008], [0, -1, 0]), new kit.Basic({ map: tex })));
  const glow = mesh(quad([-0.14, 0.0102, 0.09, 0.14, 0.0102, 0.09, 0.14, 0.0102, -0.09, -0.14, 0.0102, -0.09], [0, 1, 0]), new kit.Basic({ color: 0x4fb4ff, transparent: true, opacity: 0.07, depthWrite: false })); root.add(glow);
  let hands = null; const G2 = Object.entries(forgeCarry(new Forge()).finish(0.35)).map(([k, p]) => [k, geometry(p)]);
  const grow = (m) => { if (hands || !m) return; hands = [1, -1].map((s) => { const h = new kit.Group(); h.scale.x = s; for (const [k, g] of G2) h.add(mesh(g, shaded(m[k === 'sleeve' ? 1 : 0]))); root.add(h); return h; }); };
  camera.add(root); root.visible = false; let open = 0, last = '';
  /** 画面の絵。文字が変わった時だけ描き直す */
  function paint(lines, clock) {
    const key = clock + JSON.stringify(lines); if (key === last) return; last = key; const c = cv.getContext('2d'); if (!c) return; const [w, h] = SCREEN, g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0d2a4a'); g.addColorStop(1, '#1b1240'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#050b16cc'; c.fillRect(0, 0, w, 26); c.fillStyle = '#dff3ff'; c.font = '700 14px system-ui,sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('NIGHT OS', 10, 14); c.textAlign = 'right'; c.fillText(clock, w - 10, 14); c.textAlign = 'center';
    lines.slice(0, 6).forEach((l, i) => { const x = 64 + (i % 3) * 128, t = 78 + Math.floor(i / 3) * 104; c.fillStyle = '#ffffff1f'; c.fillRect(x - 54, t - 42, 108, 92); c.fillStyle = '#fff'; c.font = '46px system-ui,sans-serif'; c.fillText(l.icon, x, t - 8); c.font = '700 21px system-ui,sans-serif'; c.fillText(l.label, x, t + 34); if (l.badge) { c.fillStyle = '#ff5a4a'; c.fillRect(x + 28, t - 40, 24, 22); c.fillStyle = '#1a0503'; c.font = '700 16px system-ui,sans-serif'; c.fillText(String(l.badge), x + 40, t - 28); } });
    tex.needsUpdate = true;
  }
  return {
    paint, get shown() { return root.visible; }, group: root,
    draw(show, stride, dt, gloves) {
      grow(gloves); if (!show) { root.visible = false; open = 0; return; } root.visible = true; open = Math.min(1, open + dt * 3); const k = open * open * (3 - 2 * open), g = Math.max(0, Math.min(1, (1.1 - camera.aspect) / 0.65)), bob = Math.sin(stride) * 0.006;
      lid.rotation.x = -OPEN * k; root.scale.setScalar(1 - 0.24 * g); root.position.set(Math.cos(stride * 0.5) * 0.004, -0.295 + 0.05 * g + bob - (1 - k) * 0.12, -0.56); root.rotation.x = 0.34;
    },
  };
}
