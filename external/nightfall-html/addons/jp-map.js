// 日本の地図（大きい地図とミニマップ）。c は、世界の x・z がそのまま使える向きにしてある
import { CX, CZ } from './city-bounds.js';
import { A0, A1, AVE_H, AVE_V, B0, B1, BANK, JX, JZ, RING, ZONES, kindOf, lotOf, streetV } from './jp-plan.js';
const TINT = { house: '#8f8672', mansion: '#b9a47e', zakkyo: '#a58f9a', tower: '#7f93ad', screen: '#d86a9a', konbini: '#3f9a78', yoko: '#b5683a', shrine: '#b5452f', parking: '#5f666c', park: '#6f9b4a', field: '#93ab4a' };
export function createJpMap({ win }) {
  let paths = null; const near = new Map();
  const rect = (a, b) => { const [u0, u1, v0, v1] = lotOf(a, b).r; return [u0 + 1.4 + JX, v0 + 1.4 + JZ, u1 - u0 - 2.8, v1 - v0 - 2.8]; };
  const all = () => { if (paths) return paths; paths = new Map(); for (let a = A0; a <= A1; a++) for (let b = B0; b <= B1; b++) { const k = kindOf(a, b); if (!TINT[k]) continue; if (!paths.has(k)) paths.set(k, new win.Path2D()); paths.get(k).rect(...rect(a, b)); } return paths; };
  return {
    /** full = 地図全体。そうでなければ eye のまわりだけ（ミニマップは毎回描くので軽くする） */
    draw(c, full, eye, solids = []) {
      const x0 = A0 * CX + JX, z0 = B0 * CZ + JZ, w = (A1 - A0 + 1) * CX, d = (B1 - B0 + 1) * CZ; c.fillStyle = '#39433f'; c.fillRect(x0, z0, w, d); c.fillStyle = '#33482f'; c.fillRect(x0, z0, CX * 2, d); c.fillRect(x0 + w - CX * 2, z0, CX * 2, d); c.fillRect(x0, z0, w, CZ); c.fillRect(x0, z0 + d - CZ, w, CZ);
      for (const q of ZONES) { c.fillStyle = q.map; c.fillRect(q.u0 + JX, q.v0 + JZ, q.u1 - q.u0, q.v1 - q.v0); } c.fillStyle = '#1f4a60'; c.fillRect(2 * CX + JX, 1238 + JZ, 58 * CX, 56 * CZ - 1238);
      if (full) for (const [k, p] of all()) { c.fillStyle = TINT[k]; c.fill(p); } else { const a = Math.floor((eye.x - JX) / CX), b = Math.floor((eye.z - JZ) / CZ); for (let i = a - 5; i <= a + 5; i++) for (let j = b - 5; j <= b + 5; j++) { const key = i * 1000 + j; if (!near.has(key)) { const k = kindOf(i, j); near.set(key, TINT[k] ? [TINT[k], ...rect(i, j)] : null); } const q = near.get(key); if (q) { c.fillStyle = q[0]; c.fillRect(q[1], q[2], q[3], q[4]); } } }
      c.fillStyle = '#8f979d'; for (const k of AVE_V) for (let b = B0 + 1; b < B1; b++) if (streetV(k, b)) c.fillRect(k * CX - 7 + JX, b * CZ + JZ, 14, CZ); for (const k of AVE_H) { c.fillRect(x0 + CX * 2, k * CZ - 7 + JZ, w - CX * 4, 14); }
      c.fillStyle = '#2f6f8a'; c.fillRect(x0 + CX * 2, BANK[0] + JZ, w - CX * 4, BANK[1] - BANK[0]); c.fillStyle = '#8f979d'; for (const k of AVE_V) c.fillRect(k * CX - 7 + JX, BANK[0] + JZ, 14, BANK[1] - BANK[0]);
      const a = (RING.a0 + 0.5) * CX + JX, b = (RING.a1 + 0.5) * CX + JX, e = (RING.b0 + 0.5) * CZ + JZ, f = (RING.b1 + 0.5) * CZ + JZ, q = 86; c.lineWidth = 9; for (const [col, dash] of [['#e8ecec', []], ['#23272b', [16, 16]]]) { c.strokeStyle = col; c.lineWidth = dash.length ? 5 : 9; if (c.setLineDash) c.setLineDash(dash); c.beginPath(); c.moveTo(a + q, e); c.lineTo(b - q, e); c.quadraticCurveTo(b, e, b, e + q); c.lineTo(b, f - q); c.quadraticCurveTo(b, f, b - q, f); c.lineTo(a + q, f); c.quadraticCurveTo(a, f, a, f - q); c.lineTo(a, e + q); c.quadraticCurveTo(a, e, a + q, e); c.stroke(); } if (c.setLineDash) c.setLineDash([]);
      c.fillStyle = 'rgba(16,22,28,.55)'; for (const s of solids) c.fillRect(s.x - s.w / 2, s.z - s.d / 2, s.w, s.d);
    },
  };
}
