// 葉の絵（1 枚に 8 種類。起動後に 1 回だけ canvas で描く）と、葉の材質。
import { CELLS, LEAF_COLS, LEAF_ROWS } from './jp-trees.js';
import { seeded } from './city-parts.js';
import { nearOnly, plainAttr } from './jp-surface.js';

const CS = 256, hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
/** 1 種類の葉を、(0, 0) を中心に描く道具。a = 向き、s = 長さ、l = 明るさ */
const LEAFS = {
  leaf(c, s, r, l) { c.fillStyle = hsl(78 + r() * 24, 34 + r() * 14, 20 + l * 20); c.beginPath(); c.moveTo(0, -s); c.quadraticCurveTo(s * 0.62, -s * 0.1, 0, s); c.quadraticCurveTo(-s * 0.62, -s * 0.1, 0, -s); c.fill(); c.strokeStyle = hsl(80, 30, 36 + l * 18); c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, -s); c.lineTo(0, s); c.stroke(); },
  sakura(c, s, r, l) { const f = hsl(342 + r() * 10, 44 + r() * 22, 76 + l * 15); c.fillStyle = f; for (let k = 0; k < 5; k++) { c.save(); c.rotate(k * 1.2566); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * 0.55, -s * 0.35, s * 0.42, -s * 0.95, s * 0.08, -s * 0.98); c.lineTo(0, -s * 0.84); c.lineTo(-s * 0.08, -s * 0.98); c.bezierCurveTo(-s * 0.42, -s * 0.95, -s * 0.55, -s * 0.35, 0, 0); c.fill(); c.restore(); } c.fillStyle = hsl(342, 46, 68 + l * 10); c.beginPath(); c.arc(0, 0, s * 0.14, 0, 7); c.fill(); },
  maple(c, s, r, l) { c.fillStyle = hsl(4 + r() * 20, 68 + r() * 14, 24 + l * 22); c.beginPath(); for (let k = 0; k < 7; k++) { const a = -1.5708 + (k - 3) * 0.72, q = s * [0.5, 0.78, 0.94, 1.05, 0.94, 0.78, 0.5][k]; if (k) c.lineTo(Math.cos(a - 0.36) * s * 0.3, Math.sin(a - 0.36) * s * 0.3); else c.moveTo(0, s * 0.18); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.strokeStyle = c.fillStyle; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, s * 0.7); c.stroke(); },
  ginkgo(c, s, r, l) { c.fillStyle = hsl(46 + r() * 10, 72, 38 + l * 18); c.beginPath(); c.moveTo(0, s * 0.8); c.quadraticCurveTo(s * 0.4, s * 0.1, s, -s * 0.3); c.quadraticCurveTo(s * 0.4, -s, 0, -s * 0.5); c.quadraticCurveTo(-s * 0.4, -s, -s, -s * 0.3); c.quadraticCurveTo(-s * 0.4, s * 0.1, 0, s * 0.8); c.fill(); },
};
const COUNT = { leaf: [230, 9], sakura: [250, 8.5], maple: [190, 12], ginkgo: [210, 9.5] };
function cluster(c, kind, r) {   // 小枝と、奥（暗い）から手前（明るい）へ重ねた葉
  c.strokeStyle = 'rgb(74,58,46)'; for (let k = 0; k < 9; k++) { const a = k * 0.7 + r() * 0.4, L = 70 + r() * 40; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a) * L * 0.5 + r() * 14, Math.sin(a) * L * 0.5, Math.cos(a) * L, Math.sin(a) * L); c.stroke(); }
  const [n, s] = COUNT[kind], tuft = Array.from({ length: 15 }, (_, i) => { const a = i * 2.4 + r() * 0.5, d = Math.sqrt((i + 0.4) / 15) * 92; return [Math.cos(a) * d, Math.sin(a) * d, 17 + r() * 15]; });
  for (let i = 0; i < n; i++) { const t = tuft[Math.floor(r() * 15)], a = r() * 6.28319, d = Math.sqrt(r()) * t[2]; c.save(); c.translate(t[0] + Math.cos(a) * d, t[1] + Math.sin(a) * d); c.rotate(r() * 6.28); LEAFS[kind](c, s * (0.75 + r() * 0.5), r, (i / n) * 0.75 + r() * 0.25); c.restore(); }
}
const needles = (c, x, y, a, L, n, spread, r, h, l) => { for (let k = 0; k < n; k++) { const b = a + (r() - 0.5) * spread; c.strokeStyle = hsl(h + r() * 16, 28 + r() * 12, l + r() * 15); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(b) * L * (0.7 + r() * 0.4), y + Math.sin(b) * L * (0.7 + r() * 0.4)); c.stroke(); } };
const LEAF_PAINT = {
  matsu(c, r) { for (let k = 0; k < 34; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 82; needles(c, Math.cos(a) * d, Math.sin(a) * d, a, 40, 26, 5, r, 96, 13 + (k / 34) * 14); } },
  sugi(c, r) { c.strokeStyle = 'rgb(84,62,44)'; for (let k = -4; k <= 4; k++) { const x = k * 9; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -118); c.quadraticCurveTo(x * 0.8, -40, x * 2.7, 92 - Math.abs(k) * 12); c.stroke(); } for (let i = 0; i < 210; i++) { const t = Math.sqrt(r()), k = (r() - 0.5) * 2, x = k * (18 + t * 86), y = -112 + t * (204 - Math.abs(k) * 40); needles(c, x, y, 1.5708 + k * 0.7, 26, 9, 1.5, r, 84, 13 + (i / 210) * 15); } },
  take(c, r) { c.strokeStyle = 'rgb(120,130,70)'; for (let k = -2; k <= 2; k++) { c.lineWidth = 1.8; c.beginPath(); c.moveTo(0, -116); c.quadraticCurveTo(k * 12, -20, k * 38, 60); c.stroke(); } for (let i = 0; i < 88; i++) { const t = r(), k = (r() - 0.5) * 2, x = k * (14 + t * 84), y = -106 + t * 170, a = 1.5708 + k * 0.55 + (r() - 0.5) * 0.8, L = 36 + r() * 26; c.save(); c.translate(x, y); c.rotate(a - 1.5708); c.fillStyle = hsl(74 + r() * 18, 40 + r() * 14, 24 + (i / 88) * 24); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(5.4, L * 0.35, 0, L); c.quadraticCurveTo(-5.4, L * 0.35, 0, 0); c.fill(); c.restore(); } },
  grass(c, r) { for (let i = 0; i < 120; i++) { const x = (r() - 0.5) * 190, L = 110 + r() * 125, b = (r() - 0.5) * 90; c.fillStyle = hsl(70 + r() * 28, 34 + r() * 14, 20 + (i / 120) * 22); c.beginPath(); c.moveTo(x - 3, 126); c.quadraticCurveTo(x + b * 0.2, 126 - L * 0.6, x + b, 126 - L); c.quadraticCurveTo(x + b * 0.2 + 4, 126 - L * 0.55, x + 4, 126); c.fill(); } },
};
export function paintLeaves(doc) {
  const cv = doc.createElement('canvas'); cv.width = CS * LEAF_COLS; cv.height = CS * LEAF_ROWS; const c = cv.getContext('2d'), r = seeded(9137); CELLS.forEach((kind, i) => { c.save(); c.beginPath(); c.rect((i % LEAF_COLS) * CS + 2, Math.floor(i / LEAF_COLS) * CS + 2, CS - 4, CS - 4); c.clip(); c.translate(((i % LEAF_COLS) + 0.5) * CS, (Math.floor(i / LEAF_COLS) + 0.5) * CS); if (LEAF_PAINT[kind]) LEAF_PAINT[kind](c, r); else cluster(c, kind, r); c.restore(); });
  // 透明な所にも葉の色を入れておく（縁が黒くにじまないように）
  const im = c.getImageData(0, 0, cv.width, cv.height), d = im.data; CELLS.forEach((_, i) => { const x0 = (i % LEAF_COLS) * CS, y0 = Math.floor(i / LEAF_COLS) * CS, s = [0, 0, 0]; let n = 0; for (let y = 0; y < CS; y += 2) for (let x = 0; x < CS; x += 2) { const q = ((y0 + y) * cv.width + x0 + x) * 4; if (d[q + 3] > 200) { for (let j = 0; j < 3; j++) s[j] += d[q + j]; n++; } } const m = s.map((v) => v / Math.max(1, n)); for (let y = 0; y < CS; y++) for (let x = 0; x < CS; x++) { const q = ((y0 + y) * cv.width + x0 + x) * 4, a = d[q + 3]; if (a < 250) { const k = a / 255; for (let j = 0; j < 3; j++) d[q + j] = d[q + j] * k + m[j] * (1 - k); d[q + 3] = Math.max(a, 1); } } });
  return { data: d, width: cv.width, height: cv.height };
}
export function createLeaves({ three, doc }) {
  let mat = null; const U = { uLw: { value: 0 }, uLd: { value: 1 } };
  function material() {
    if (mat) return mat; const p = paintLeaves(doc), t = new three.Texture({ data: new Uint8Array(p.data.buffer), width: p.width, height: p.height }); t.isDataTexture = true; t.flipY = false; t.unpackAlignment = 1; t.generateMipmaps = true; t.minFilter = 1008; t.magFilter = 1006; t.anisotropy = 4; t.colorSpace = 'srgb'; t.needsUpdate = true;
    mat = new three.Std({ map: t, roughness: 0.85, side: 2, alphaTest: 0.42 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 nrCol; varying vec3 vPt; varying float vPf; uniform float uLw;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvPt = pow(nrCol.rgb, vec3(2.2)); vPf = step(31.5, nrCol.a * 255.);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += vec3(sin(uLw + position.x * .7 + position.y), .4 * sin(uLw * 1.7 + position.z), cos(uLw * .8 + position.z * .6)) * .035 * smoothstep(0., 3., position.y + 18.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPt; varying float vPf; uniform float uLd;').replace('#include <map_fragment>', '#include <map_fragment>\n{ float lm = max(0., log2(max(length(dFdx(vMapUv * vec2(1024., 512.))), length(dFdy(vMapUv * vec2(1024., 512.)))))); diffuseColor.a = clamp(diffuseColor.a * (1. + lm * .28), 0., 1.); diffuseColor.rgb *= vPt; }')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (uLd + vPf * max(0., .1 - uLd) * 3.4 * vec3(1., .86, .8));');
    }; mat.customProgramCacheKey = () => 'nr-jp-leaf'; return mat;
  }
  return {
    step(dt, day) { U.uLw.value = (U.uLw.value + dt * 1.3) % 628.3; U.uLd.value = 0.015 + 0.16 * day; },
    mesh(g, cx, cz) { const geo = new three.Geometry(), Attr = plainAttr(three), att = (a, k, n) => new Attr(a, k, n); geo.setAttribute('position', att(g.pos, 3)); geo.setAttribute('normal', att(g.nor, 4, true)); geo.setAttribute('uv', att(g.uv, 2)); geo.setAttribute('nrCol', att(g.col, 4, true)); geo.setIndex(att(g.idx, 1)); geo.computeBoundingSphere(); const m = new three.Mesh(geo, material()); m.position.set(cx, 0, cz); m.name = 'nr-jp-leaf'; m.castShadow = m.receiveShadow = true; m.dispose = () => geo.dispose(); return nearOnly(m, g, cx, cz); },
  };
}
