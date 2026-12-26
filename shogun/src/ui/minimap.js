// 小さな地図。赤 = 敵、青 = 味方。触るとそこへ飛ぶ
import { SIZE } from '../world/map.js';
import { el } from './dom.js';
const COLOR = ['#5f7440', '#38502c', '#8a857a', '#4b7f92'], K = 4;
export function createMinimap(root, onJump) {
  const c = el('canvas', 'minimap', null, root), g = c.getContext('2d'), base = document.createElement('canvas');
  c.width = c.height = base.width = base.height = SIZE * K;
  c.setAttribute('role', 'button'); c.setAttribute('aria-label', '地図。触った所を見る');
  const b = base.getContext('2d');
  c.addEventListener('pointerdown', (e) => { const r = c.getBoundingClientRect(); onJump(((e.clientX - r.left) / r.width) * SIZE, ((e.clientY - r.top) / r.height) * SIZE); });
  let key = '', t = 0, map = null;
  const dot = (x, z, r, color) => { g.fillStyle = color; g.beginPath(); g.arc((x + 0.5) * K, (z + 0.5) * K, r, 0, 7); g.fill(); };
  return (s, view, dt) => {
    if ((t -= dt) > 0) return;
    t = 0.15;
    const k = `${s.map.version}|${s.version}`;
    if (k !== key || map !== s.map) {
      key = k; map = s.map;
      for (let i = 0; i < SIZE * SIZE; i++) { b.fillStyle = COLOR[s.map.tiles[i]]; b.fillRect((i % SIZE) * K, Math.floor(i / SIZE) * K, K, K); }
      for (const v of s.buildings) { b.fillStyle = v.type === 'moat' ? COLOR[3] : v.type === 'honjin' ? '#ffffff' : '#e6dcc4'; const r = v.type === 'honjin' ? 1 : 0; b.fillRect((v.x - r) * K, (v.z - r) * K, (r * 2 + 1) * K, (r * 2 + 1) * K); }
    }
    g.drawImage(base, 0, 0);
    if (s.camp) { g.strokeStyle = '#ff4a37'; g.lineWidth = 2; g.strokeRect((s.camp.x - 1.5) * K, (s.camp.z - 1.5) * K, 4 * K, 4 * K); }
    for (const f of s.foes) dot(f.x, f.z, f.general ? 5 : 3.6, f.kind === 'nidatai' ? '#ffd25c' : '#ff3b2a');
    for (const u of s.units) dot(u.x, u.z, 3.6, '#58a6ff');
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.5; const w = view.dist * 0.62 * K; g.strokeRect((view.x + 0.5) * K - w / 2, (view.z + 0.2) * K - w / 3, w, w * 0.66);
  };
}
