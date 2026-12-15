import { PLAYER } from '../config/player.js';
import { STAMINA } from '../config/player.js';
import { input } from '../input/input-state.js';
import { bus } from '../core/events.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 前方の縁を探す。空中で前進入力中、胸〜頭上の高さに天面があれば登れる
function probe(p, col) {
  const r = PLAYER.radius, M = PLAYER.mantle, dx = -Math.sin(p.yaw), dz = -Math.cos(p.yaw);
  const px = p.x + dx * (r + M.forward), pz = p.z + dz * (r + M.forward);
  let best = null;
  for (const b of col.boxes) {
    if (px < b.minX - 0.02 || px > b.maxX + 0.02 || pz < b.minZ - 0.02 || pz > b.maxZ + 0.02) continue;
    if (b.maxY <= p.y + 0.35 || b.maxY > p.y + p.h + M.reach || (best && b.maxY <= best.maxY)) continue;
    const tx = clamp(p.x + dx * (r + 0.6), b.minX + r, b.maxX - r), tz = clamp(p.z + dz * (r + 0.6), b.minZ + r, b.maxZ - r);
    if (b.maxX - b.minX < 2 * r || b.maxZ - b.minZ < 2 * r) continue;
    if (col.overlaps(tx, b.maxY + 0.02, tz, r, PLAYER.height)) continue;
    best = { maxY: b.maxY, tx, tz };
  }
  return best;
}

export function tryMantle(p, col, stamina) {
  if (p.grounded || p.mantle || input.moveY < 0.3 || stamina.value < 3 || p.vy > 5) return false;
  const hit = probe(p, col);
  if (!hit) return false;
  stamina.spend(STAMINA.mantle);
  p.mantle = { t: 0, from: [p.x, p.y, p.z], to: [hit.tx, hit.maxY + 0.01, hit.tz] };
  p.vx = p.vy = p.vz = 0; p.crouch = false; p.slide = 0;
  bus.emit('mantle', {});
  return true;
}

export function updateMantle(p, dt) {
  const m = p.mantle; m.t += dt / PLAYER.mantle.time;
  const k = Math.min(1, m.t), e = k * k * (3 - 2 * k);
  // 先に上へ、次に前へ（縁に手をかけて体を引き上げる動き）
  const ky = Math.min(1, k * 1.6), kxz = Math.max(0, (k - 0.35) / 0.65);
  p.y = m.from[1] + (m.to[1] - m.from[1]) * (ky * ky * (3 - 2 * ky)) + Math.sin(e * Math.PI) * 0.15;
  p.x = m.from[0] + (m.to[0] - m.from[0]) * kxz; p.z = m.from[2] + (m.to[2] - m.from[2]) * kxz;
  if (k >= 1) { p.x = m.to[0]; p.y = m.to[1]; p.z = m.to[2]; p.mantle = null; p.grounded = true; p.peakY = p.y; }
}
