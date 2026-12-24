// 体の形を測る（純ロジック）: 頂点の表から、胴の太さ・肩の高さ・頭の大きさを読む。服の飾りを、どの体にもぴったり合わせるため
const TORSO = new Set([0, 1, 2, 3, 5, 9]), NA = 32, DY = 0.03, TAU = Math.PI * 2;
/** pos = 頂点（m）、j = 骨の番号（1 頂点に 4 つ）、k = { h 身長, piv 骨の場所 } */
export function measure(pos, j, k) {
  const H = k.h, NY = Math.ceil((H * 0.52) / DY), y0 = H * 0.42, R = new Float32Array(NA * NY), zc = 0.018, top = new Float32Array(16), n = pos.length / 3, head = { x: 0, z0: 9, z1: -9, top: 0 }, line = H * 0.945, yb = k.piv[6][1] - H * 0.065, band = [9, -9, 9, -9];
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], b = j[i * 4]; if (b === 4) { head.top = Math.max(head.top, y); if (Math.abs(y - line) < 0.022) { head.x = Math.max(head.x, Math.abs(x)); head.z0 = Math.min(head.z0, z); head.z1 = Math.max(head.z1, z); } continue; }
    if (b === 6 && Math.abs(y - yb) < H * 0.03) { band[0] = Math.min(band[0], x); band[1] = Math.max(band[1], x); band[2] = Math.min(band[2], z); band[3] = Math.max(band[3], z); }
    if (Math.abs(z) < 0.05 && y > H * 0.7) { const q = Math.min(15, Math.floor(Math.abs(x) / 0.02)); top[q] = Math.max(top[q], y); } if (!TORSO.has(b)) continue;
    const a = Math.atan2(x, z - zc), r = Math.hypot(x, z - zc), ia = Math.round(((a + TAU) % TAU) / TAU * NA) % NA, iy = Math.round((y - y0) / DY); for (let e = -1; e <= 1; e++) { const q = iy + e; if (q >= 0 && q < NY) { const o = q * NA + ia; if (r > R[o]) R[o] = r; } }
  }
  for (let q = 1; q < 16; q++) if (!top[q]) top[q] = top[q - 1]; top[0] = Math.min(top[0], top[3] + 0.05);
  // 点の無い向きは、となりから埋めて、なめらかにする
  for (let q = 0; q < NY; q++) { const L = R.subarray(q * NA, q * NA + NA); for (let t = 0; t < NA; t++) for (let i = 0; i < NA; i++) if (!L[i]) { const a = L[(i + 1) % NA], b = L[(i + NA - 1) % NA]; if (a || b) L[i] = a && b ? (a + b) / 2 : (a || b); } const C = Float32Array.from(L); for (let i = 0; i < NA; i++) L[i] = Math.max(C[i] * 0.94, (C[i] * 2 + C[(i + 1) % NA] + C[(i + NA - 1) % NA]) / 4); }
  for (let q = NY - 1; q > 0; q--) for (let i = 0; i < NA; i++) if (!R[(q - 1) * NA + i]) R[(q - 1) * NA + i] = R[q * NA + i];
  const B = {
    H, piv: k.piv, zc, /** 腕章の場所: まん中 x・z、半径 x・z、高さ */ band: band[1] > band[0] ? [(band[0] + band[1]) / 2, (band[2] + band[3]) / 2, (band[1] - band[0]) / 2, (band[3] - band[2]) / 2, yb] : [k.piv[6][0] + 0.016, k.piv[6][2], 0.055, 0.055, yb], head: { ...head, x: head.x || H * 0.045, z0: head.z0 > 8 ? -0.07 : head.z0, z1: head.z1 < -8 ? 0.1 : head.z1, line },
    /** 高さ y・向き a（0 = 正面、+ = 左）の、軸からの長さ */
    r(a, y) { const v = Math.max(0, Math.min(NY - 1.001, (y - y0) / DY)), q = Math.floor(v), f = v - q, u = (((a % TAU) + TAU) % TAU) / TAU * NA, i = Math.floor(u) % NA, g = u - Math.floor(u), at = (e) => R[e * NA + i] * (1 - g) + R[e * NA + ((i + 1) % NA)] * g; return at(q) * (1 - f) + at(q + 1) * f; },
    /** 前の面の奥行き */
    front(x, y) { let a = 0; for (let t = 0; t < 14; t++) { const r = B.r(a, y), d = x - Math.sin(a) * r; a += d / Math.max(0.05, r); a = Math.max(-1.45, Math.min(1.45, a)); } return zc + Math.cos(a) * B.r(a, y); },
    back: (x, y) => { let a = Math.PI; for (let t = 0; t < 14; t++) { const r = B.r(a, y), d = x - Math.sin(a) * r; a -= d / Math.max(0.05, r); a = Math.max(Math.PI - 1.45, Math.min(Math.PI + 1.45, a)); } return zc + Math.cos(a) * B.r(a, y); },
    shoulder(x) { const u = Math.min(14.99, Math.abs(x) / 0.02), i = Math.floor(u); return top[i] + (top[i + 1] - top[i]) * (u - i); },
  }; return B;
}
