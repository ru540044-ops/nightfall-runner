import { BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, CanvasTexture, SRGBColorSpace } from 'three';
import { makeCanvas } from '../tex/canvas-tex.js';
import { mulberry } from '../tex/window-layout.js';

// 路地に面した壁のネオン看板。配置は決定的な純関数（予約地点と非常階段を避ける）。描画は結合メッシュ 1 つ（アトラス）
export const SIGNS = [
  ['NIGHTFALL', '#3ff0ff'], ['UV', '#b07aff'], ['BAR', '#ff3ad0'], ['24H', '#a8ff3a'], ['薬', '#ff3a4a'], ['ホテル', '#ffb02e'],
  ['RAMEN', '#ff6a3a'], ['CLUB', '#ff3ad0'], ['OPEN', '#3ff0ff'], ['ドラッグ', '#a8ff3a'], ['SOS', '#ff3a4a'], ['CAFE', '#ffb02e'],
];
const COLS = 4, ROWS = 3;

// buildings: [{x,z,w,d,h}]。reserved: [[x,z]]（2m 以内は避ける）、escapes: 非常階段 {b, face, x}。壁の路地側(z<-19 の建物は +z 面、z>1 は -z 面)に 3〜4 枚
export function signPlacements(buildings, seed, reserved = [], escapes = []) {
  const r = mulberry(seed), out = [];
  buildings.forEach((b, bi) => {
    const nz = b.z < 0 ? 1 : -1, wallZ = b.z + nz * b.d / 2;
    if (b.z > -19 && b.z < 1) return;
    const esc = escapes.filter((e) => e.b === bi), n = 3 + Math.floor(r() * 2);
    let x = b.x - b.w / 2 + 2.5;
    for (let i = 0; i < n; i++) {
      const w = 2.6 + r() * 1.8, cx = x + w / 2; x += w + 1.6 + r() * 2.2;
      if (cx + w / 2 > b.x + b.w / 2 - 1) break;
      if (esc.some((e) => cx + w / 2 > e.x - 1 && cx - w / 2 < e.x + 5.5)) continue;
      const y = 5 + r() * 3.5; if (y + 1.2 > b.h - 1) continue;
      if (reserved.some(([rx, rz]) => Math.hypot(rx - cx, rz - wallZ) < 2)) continue;
      out.push({ x: cx, y, z: wallZ + nz * 0.05, nx: 0, nz, w, h: w * 0.42, cell: Math.floor(r() * SIGNS.length), color: null, spill: 7 + r() * 4 });
    }
  });
  for (const s of out) s.color = SIGNS[s.cell][1];
  return out;
}

function atlas() {
  const W = 1024, H = 384, cw = W / COLS, ch = H / ROWS;
  const cv = makeCanvas(W, H, (c) => {
    c.fillStyle = '#07060c'; c.fillRect(0, 0, W, H);
    SIGNS.forEach(([text, col], i) => {
      const x = (i % COLS) * cw, y = Math.floor(i / COLS) * ch;
      c.fillStyle = '#0d0b16'; c.fillRect(x + 6, y + 6, cw - 12, ch - 12);
      c.strokeStyle = col; c.lineWidth = 5; c.shadowColor = col; c.shadowBlur = 14; c.strokeRect(x + 14, y + 14, cw - 28, ch - 28);
      c.fillStyle = col; c.font = `bold ${text.length > 5 ? 52 : 78}px system-ui, "Hiragino Sans", "Noto Sans JP", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, x + cw / 2, y + ch / 2 + 4); c.shadowBlur = 0;
    });
  });
  const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}

export function createNeonSigns(scene, placements) {
  const pos = [], uv = [], idx = [], cw = 1 / COLS, ch = 1 / ROWS;
  for (const s of placements) {
    const tx = -s.nz, tz = s.nx, hw = s.w / 2, y0 = s.y - s.h / 2, y1 = s.y + s.h / 2, base = pos.length / 3;
    const u0 = (s.cell % COLS) * cw, v0 = 1 - (Math.floor(s.cell / COLS) + 1) * ch;
    // 看板は壁側から見て左→右。法線(nx,nz)側から見て文字が正しく読める向き
    pos.push(s.x - tx * hw, y0, s.z - tz * hw, s.x + tx * hw, y0, s.z + tz * hw, s.x + tx * hw, y1, s.z + tz * hw, s.x - tx * hw, y1, s.z - tz * hw);
    uv.push(u0, v0, u0 + cw, v0, u0 + cw, v0 + ch, u0, v0 + ch);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const tex = atlas(), mat = new MeshBasicMaterial({ map: tex });
  const mesh = new Mesh(g, mat); mesh.frustumCulled = false; scene.add(mesh);
  // 昼は消灯気味、夜は HDR（> 1）で Bloom に拾わせる
  return { mesh, setGlow(nf) { mat.color.setScalar(0.3 + 1.9 * nf); }, dispose() { g.dispose(); mat.dispose(); tex.dispose(); scene.remove(mesh); } };
}
