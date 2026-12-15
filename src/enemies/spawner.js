import { ENEMY_COUNT, ENEMY_POOL } from '../config/enemies.js';
import { CHASE } from '../config/systems.js';
import { SPAWN_POINTS, HOWLER_SPOTS } from '../world/layout.js';
import { Biter } from './biter.js';
import { Runner } from './runner.js';
import { NightHunter } from './night-hunter.js';
import { Howler } from './howler.js';
import { Boss } from './boss.js';
import { bus } from '../core/events.js';
import { diff } from '../core/settings.js';

const CLS = { biter: Biter, runner: Runner, hunter: NightHunter, howler: Howler, boss: Boss };

// 敵プールの生成・出現/消滅管理。同時出現数は config で制限
export function createSpawner(scene) {
  const pools = {};
  for (const t in ENEMY_POOL) pools[t] = Array.from({ length: ENEMY_POOL[t] }, () => new CLS[t](scene));
  const all = Object.values(pools).flat();
  let tick = 0, howlerSlot = 0;

  const activeOf = (t) => pools[t].filter((e) => e.alive && !e.hunt); // 増援(hunt)は通常の出現数に数えず、間引きもしない
  function pickPoint(ctx, min, max) {
    const p = ctx.player, c = [];
    for (const [x, y, z] of SPAWN_POINTS) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < min || d > max) continue;
      if (d < 35 && !ctx.collision.segmentBlocked(x, y + 1.6, z, p.x, ctx.eye[1], p.z)) continue;
      c.push([x, y, z]);
    }
    return c.length ? c[Math.floor(Math.random() * c.length)] : null;
  }
  function top(t, want, ctx, min, max) {
    const free = pools[t].find((e) => !e.active);
    if (!free || activeOf(t).length >= want) return;
    const pt = pickPoint(ctx, min, max); if (pt) free.spawn(pt[0], pt[1], pt[2]);
  }
  function trim(t, want, ctx) {
    const list = activeOf(t); if (list.length <= want) return;
    for (const e of list) if (Math.hypot(e.x - ctx.player.x, e.z - ctx.player.z) > 25 && activeOf(t).length > want) e.deactivate();
  }
  bus.on('noise', (n) => { for (const e of all) if (e.active) e.hear(n); });

  return {
    pools,
    all, alive: () => all.filter((e) => e.alive),
    init(ctx) {
      this.lastCtx = ctx;
      const n = (v) => Math.max(1, Math.round(v * diff().count));
      for (let i = 0; i < n(ENEMY_COUNT.day.biter); i++) top('biter', i + 1, ctx, 25, 90);
      for (let i = 0; i < n(ENEMY_COUNT.day.runner); i++) top('runner', i + 1, ctx, 30, 90);
    },
    update(dt, ctx) {
      this.lastCtx = ctx;
      for (const e of all) if (e.active) e.update(dt, ctx);
      tick -= dt; if (tick > 0) return; tick = 1;
      const w0 = ENEMY_COUNT[ctx.night ? 'night' : 'day'], k = diff().count;
      const want = { biter: Math.max(1, Math.round(w0.biter * k)), runner: Math.max(1, Math.round(w0.runner * k)) };
      top('biter', want.biter, ctx, 25, 90); top('runner', want.runner, ctx, 28, 90);
      trim('biter', want.biter, ctx); trim('runner', want.runner, ctx);
      // ハウラーは固定スポット
      if (ctx.night) {
        for (const h of pools.howler) if (!h.active) { const s = HOWLER_SPOTS[howlerSlot++ % HOWLER_SPOTS.length]; h.spawn(s[0], s[1], s[2]); }
      } else for (const h of pools.howler) if (h.active && Math.hypot(h.x - ctx.player.x, h.z - ctx.player.z) > 12) h.deactivate();
      // ハンターはチェイスレベル分だけ出現
      const hunters = Math.max(ctx.chaseLevel, ctx.mods.nightHunters);
      if (ctx.night && hunters > 0) top('hunter', hunters, ctx, CHASE.hunterSpawnMin, CHASE.hunterSpawnMax);
      if (!ctx.night) for (const h of pools.hunter) if (h.active) h.deactivate();
    },
  };
}
