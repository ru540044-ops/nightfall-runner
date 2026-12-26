// 画面の外にいる敵を、画面のふちの矢印で知らせる（人数つき。触るとそこへ飛ぶ）
import { menIn } from '../play/enemies.js';
import { el } from './dom.js';
const MAX = 5;
export function createMarkers(root, stage, onJump) {
  const pool = Array.from({ length: MAX }, () => {
    const b = el('button', 'marker', null, root); b.type = 'button'; b.hidden = true;
    const arrow = el('i', '', null, b), num = el('b', '', '', b), m = { b, arrow, num, x: 0, z: 0 };
    b.addEventListener('click', () => onJump(m.x, m.z));
    return m;
  });
  const groups = [];
  let t = 0;
  return (s, dt) => {
    if ((t -= dt) > 0) return;
    t = 0.12; groups.length = 0;
    for (const f of s.foes) {
      if (f.guard || f.goal) continue;
      const g = groups.find((v) => Math.hypot(v.x / v.k - f.x, v.z / v.k - f.z) < 9);
      if (g) { g.x += f.x; g.z += f.z; g.k++; g.n += menIn(f); } else groups.push({ x: f.x, z: f.z, k: 1, n: menIn(f) });
    }
    const W = window.innerWidth, H = window.innerHeight, top = H < 500 ? 78 : 112, low = H < 500 ? 104 : 160;
    let i = 0;
    for (const g of groups.sort((a, b) => b.n - a.n)) {
      if (i >= MAX) break;
      const x = g.x / g.k, z = g.z / g.k, p = stage.project(x, z);
      if (!p.behind && p.x > 0 && p.x < W && p.y > 60 && p.y < H - low * 0.6) continue;
      let dx = p.x - W / 2, dy = p.y - H / 2;
      if (p.behind) { dx = -dx; dy = -dy; }
      const m = pool[i++], k = Math.min((W / 2 - 28) / Math.max(1, Math.abs(dx)), (dy < 0 ? H / 2 - top : H / 2 - low) / Math.max(1, Math.abs(dy)));
      m.x = x; m.z = z; m.b.hidden = false;
      m.b.style.transform = `translate(${W / 2 + dx * k - 22}px, ${H / 2 + dy * k - 22}px)`;
      m.arrow.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
      m.num.textContent = g.n; m.b.setAttribute('aria-label', `画面の外の敵 ${g.n}人を見る`);
    }
    for (; i < MAX; i++) pool[i].b.hidden = true;
  };
}
