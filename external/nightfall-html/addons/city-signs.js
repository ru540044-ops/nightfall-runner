// 看板: 全部を 1 枚の絵（2 列 × 8 段）にまとめて、1 回で描く。街の外側へ初めて出た時に 1 回だけ作る。
import { GY } from './city-bounds.js';

export function drawSigns(ctx, signs, W = 1024, H = 1152) {
  const w = W / 2, h = H / 8;
  signs.forEach((s, k) => {
    const x = (k % 2) * w, y = Math.floor(k / 2) * h; ctx.fillStyle = s.bg; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#e9eee6'; ctx.lineWidth = 5; ctx.strokeRect(x + 10, y + 10, w - 20, h - 20); ctx.fillStyle = '#f4f6ee'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let f = 62; do { ctx.font = `800 ${f}px sans-serif`; f -= 3; } while (f > 20 && ctx.measureText(s.text).width > w - 56);
    ctx.fillText(s.text, x + w / 2, y + h * 0.42); ctx.font = '700 25px sans-serif'; ctx.fillText(s.sub, x + w / 2, y + h * 0.77);
    ctx.fillStyle = 'rgba(28,20,12,.2)'; for (let q = 0; q < 26; q++) { const a = (q * 197 + k * 71) % w, b = (q * 89 + k * 37) % h; ctx.fillRect(x + a, y + b, 3 + (q * 13) % 26, 2 + (q * 7) % 9); }   // 汚れ
  });
}
/** 看板 1 枚の四隅（左下・右下・右上・左上）と絵の中の位置 */
export function signQuad(s, k) {
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw), a = s.w / 2, b = s.w / 7.2, y = GY + s.y, P = (u, v) => [s.x + c * u, y + v, s.z - n * u];
  const u0 = (k % 2) / 2, v1 = 1 - Math.floor(k / 2) / 8, v0 = v1 - 1 / 8;
  return { pos: [P(-a, -b), P(a, -b), P(a, b), P(-a, b)], uv: [[u0, v0], [u0 + 0.5, v0], [u0 + 0.5, v1], [u0, v1]], n: [n, 0, c] };
}
export function createSigns({ three, doc, scene, signs }) {
  const cv = doc.createElement('canvas'); cv.width = 1024; cv.height = 1152; drawSigns(cv.getContext('2d'), signs);
  const tex = new three.Texture(cv); tex.colorSpace = 'srgb'; tex.anisotropy = 4;
  const pos = [], uv = [], nor = [];
  signs.forEach((s, k) => { const q = signQuad(s, k); for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q.pos[i]); uv.push(...q.uv[i]); nor.push(...q.n); } });
  const g = new three.Geometry(); g.setAttribute('position', new three.Attribute(new Float32Array(pos), 3)); g.setAttribute('normal', new three.Attribute(new Float32Array(nor), 3)); g.setAttribute('uv', new three.Attribute(new Float32Array(uv), 2));
  const m = new three.Std({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.32, roughness: 0.6 });
  const mesh = new three.Mesh(g, m); mesh.frustumCulled = false; mesh.name = 'nr-city-signs'; scene.add(mesh); return mesh;
}
