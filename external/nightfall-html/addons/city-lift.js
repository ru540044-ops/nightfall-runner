// エレベーター: 光る床の上に 1 秒立つと、もう一方の床へ移る。着いた床からは、一度離れるまで動かない。
import { GY } from './city-bounds.js';
const HOLD = 1, WIDE = 1.1;
export function createLifts({ lifts, move }) {
  let on = null, t = 0, wait = null; const over = (p, q) => Math.abs(p.x - q[0]) < WIDE && Math.abs(p.z - q[2]) < WIDE && Math.abs(p.y - (GY + q[1])) < 2.4;
  return {
    /** p = プレイヤーの足元、dt = 前からの秒数。動いたら着いた所の名前を返す */
    step(p, dt) {
      if (wait) { if (over(p, wait)) return null; wait = null; } let hit = null; for (const l of lifts) { if (over(p, l.a)) hit = [l, l.b, l.name[1]]; else if (over(p, l.b)) hit = [l, l.a, l.name[0]]; if (hit) break; }
      if (!hit) { on = null; t = 0; return null; } if (on !== hit[1]) { on = hit[1]; t = 0; } if ((t += dt) < HOLD) return null;
      const to = hit[1]; wait = to; on = null; t = 0; move(to[0], GY + to[1] + 0.1, to[2], hit[2]); return hit[2];
    },
  };
}
