// 看板: 全部を 1 枚の絵（4 列 × 14 段）にまとめて、1 回で描く。街の外側へ初めて出た時に 1 回だけ作る。
import { GY } from './city-bounds.js';

export const COLS = 4, ROWS = 14;
/** 同じ文の看板は、絵の同じ所を使い回す。戻り値: { list: 絵に描く分, at: 看板ごとの絵の番号 } */
export function signCells(signs) { const list = [], seen = new Map(), at = signs.map((s) => { const k = s.text + '|' + s.sub + '|' + s.bg; if (!seen.has(k)) { seen.set(k, list.length); list.push(s); } return seen.get(k); }); return { list, at }; }
/** 要る段数（絵を小さくするため）。今の街は ROWS のまま */
export const signRows = (signs) => Math.max(1, Math.ceil(signCells(signs).list.length / COLS));
export function drawSigns(ctx, signs, W = 2048, H = 144 * ROWS, rows = ROWS) {
  const w = W / COLS, h = H / rows;
  signs.forEach((s, k) => {
    const x = (k % COLS) * w, y = Math.floor(k / COLS) * h; ctx.fillStyle = s.bg; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#e9eee6'; ctx.lineWidth = 5; ctx.strokeRect(x + 10, y + 10, w - 20, h - 20); ctx.fillStyle = '#f4f6ee'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let f = 62; do { ctx.font = `800 ${f}px sans-serif`; f -= 3; } while (f > 20 && ctx.measureText(s.text).width > w - 56);
    ctx.fillText(s.text, x + w / 2, y + h * 0.42); ctx.font = '700 25px sans-serif'; ctx.fillText(s.sub, x + w / 2, y + h * 0.77);
    ctx.fillStyle = 'rgba(28,20,12,.2)'; for (let q = 0; q < 26; q++) { const a = (q * 197 + k * 71) % w, b = (q * 89 + k * 37) % h; ctx.fillRect(x + a, y + b, 3 + (q * 13) % 26, 2 + (q * 7) % 9); }   // 汚れ
  });
}
/** 看板 1 枚の四隅（左下・右下・右上・左上）と絵の中の位置 */
export function signQuad(s, k, rows = ROWS) {
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw), a = s.w / 2, b = s.w / 7.2, y = GY + s.y, P = (u, v) => [s.x + c * u, y + v, s.z - n * u];
  const u0 = (k % COLS) / COLS, u1 = u0 + 1 / COLS, v1 = 1 - Math.floor(k / COLS) / rows, v0 = 1 - (Math.floor(k / COLS) + 1) / rows;
  return { pos: [P(-a, -b), P(a, -b), P(a, b), P(-a, b)], uv: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], n: [n, 0, c] };
}
export function createSigns({ three, doc, scene, signs, rows = ROWS, name = 'nr-city-signs' }) {
  const cv = doc.createElement('canvas'); cv.width = 2048; cv.height = 144 * rows; const cells = signCells(signs); drawSigns(cv.getContext('2d'), cells.list, 2048, 144 * rows, rows);
  const tex = new three.Texture(cv); tex.colorSpace = 'srgb'; tex.anisotropy = 4;
  const pos = [], uv = [], nor = [];
  signs.forEach((s, k) => { const q = signQuad(s, cells.at[k], rows); for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q.pos[i]); uv.push(...q.uv[i]); nor.push(...q.n); } });
  const g = new three.Geometry(); g.setAttribute('position', new three.Attribute(new Float32Array(pos), 3)); g.setAttribute('normal', new three.Attribute(new Float32Array(nor), 3)); g.setAttribute('uv', new three.Attribute(new Float32Array(uv), 2));
  const m = new three.Std({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.32, roughness: 0.6 });
  const mesh = new three.Mesh(g, m); mesh.frustumCulled = false; mesh.name = name; scene.add(mesh); return mesh;
}
