// 人の頭の上に出る、短いせりふ（DOM）。同時に 5 つまで
import * as THREE from 'three';
import { BEND } from '../world/bend.js';

export function createBubbles(root, camera) {
  const V = new THREE.Vector3(), box = document.createElement('div'); box.className = 'bubbles'; box.setAttribute('aria-live', 'polite'); root.append(box);
  const L = Array.from({ length: 5 }, () => { const e = document.createElement('div'); e.className = 'bub'; box.append(e); return { e, p: null, t: 0, x: 0, y: 0, w: 0, h: 0 }; });
  return {
    /** p = { x, y, z }（動く人）。kind = 'bad' こわい人・'' ふつう */
    say(p, text, sec = 2.6, kind = '') { let q = L.find((b) => b.p === p) || L.find((b) => b.t <= 0); if (!q) { q = L[0]; for (const b of L) if (b.t < q.t) q = b; } q.p = p; q.t = sec; q.e.textContent = text; q.e.className = 'bub on ' + kind; q.w = q.e.offsetWidth; q.h = q.e.offsetHeight; },
    hush(p) { for (const q of L) if (q.p === p) { q.t = 0; q.p = null; q.e.className = 'bub'; } },
    clear() { for (const q of L) { q.t = 0; q.p = null; q.e.className = 'bub'; } },
    update(dt) { for (let i = 0; i < L.length; i++) { const q = L[i]; if (q.t <= 0) continue; q.t -= dt; if (q.t <= 0) { q.p = null; q.e.className = 'bub'; continue; } BEND.to(q.p.x, (q.p.y || 0) + (q.p.down > 0 ? 0.7 : 1.98 * (q.p.size || 1)), q.p.z, V).project(camera); const off = V.z > 1 || Math.abs(V.x) > 1.05 || V.y < -1; q.e.style.opacity = off ? 0 : ''; q.x = -1e4; if (!off) { let x = Math.max(90, Math.min(innerWidth - 90, (V.x * 0.5 + 0.5) * innerWidth)); let y = Math.max(96, (0.5 - V.y * 0.5) * innerHeight); for (let k = 0; k < i; k++) if (L[k].t > 0 && Math.abs(L[k].x - x) < (L[k].w + q.w) / 2 + 6 && y > L[k].y - L[k].h - 10 && y - q.h < L[k].y + 10) y = L[k].y - L[k].h - 12; q.x = x; q.y = y; q.e.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; } } },
  };
}
