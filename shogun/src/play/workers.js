// 村人: 森と岩山へ行って、木と石を本陣へ運ぶ（尽きるまでくり返す）
import { WORKER } from '../core/config.js';
import { SIZE, CENTER, GRASS, FOREST, ROCK, tileAt, setTile } from '../world/map.js';
export function sendWorker(s, x, z) {
  const t = tileAt(s, x, z);
  if (t !== FOREST && t !== ROCK) return false;
  const w = s.workers.find((v) => v.mode === 'idle');
  if (!w) return false;
  Object.assign(w, { mode: 'go', tx: x, tz: z, timer: 0, carry: null });
  return true;
}
/** 目的地へ進む。着いたら true */
export function walk(o, x, z, step) {
  const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz);
  if (d <= step) { o.x = x; o.z = z; return true; }
  o.x += (dx / d) * step; o.z += (dz / d) * step;
  return false;
}
/** 同じ種類の、いちばん近いマス（6 マス以内） */
function nearest(s, type, x, z) {
  let best = null, bd = 37;
  for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) {
    const d = dx * dx + dz * dz;
    if (d < bd && tileAt(s, x + dx, z + dz) === type) { bd = d; best = [x + dx, z + dz]; }
  }
  return best;
}
export function tickWorkers(s, dt) {
  for (const w of s.workers) {
    if (w.mode === 'go') { if (walk(w, w.tx, w.tz, WORKER.speed * dt)) { w.mode = 'work'; w.timer = WORKER.work; } } else if (w.mode === 'work') {
      if ((w.timer -= dt) > 0) continue;
      const t = tileAt(s, w.tx, w.tz);
      if (t === FOREST || t === ROCK) {
        w.carry = t === FOREST ? 'wood' : 'stone';
        const i = w.tz * SIZE + w.tx;
        if (--s.map.amount[i] <= 0) setTile(s, w.tx, w.tz, GRASS);
        w.kind = t;
      }
      w.mode = 'back';
    } else if (w.mode === 'back' && walk(w, CENTER, CENTER, WORKER.speed * dt)) {
      if (w.carry) s.res[w.carry] += WORKER.carry[w.carry];
      w.carry = null;
      const again = tileAt(s, w.tx, w.tz) === w.kind ? [w.tx, w.tz] : nearest(s, w.kind, w.tx, w.tz);
      if (again) Object.assign(w, { mode: 'go', tx: again[0], tz: again[1] }); else w.mode = 'idle';
    }
  }
}
