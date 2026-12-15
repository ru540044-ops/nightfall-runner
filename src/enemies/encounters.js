import { bus } from '../core/events.js';
import { SPAWN_POINTS } from '../world/layout.js';

// ストーリーの出現要求（bus 'story:spawn'）を敵プールへ反映: kind = 'wave'（増援）/ 'boss' / 'clear'（全クリア）
// wave: { center:[x,y,z], biter, runner, hunter }。center から 14〜70m の出現候補に、プレイヤーを追尾する状態で出す
export function bindEncounters(spawner) {
  const free = (t) => spawner.pools[t].find((e) => !e.active);
  // 空きが無ければ中心から最も遠い同種を再利用して、要求数を必ず満たす
  function take(t, c, used) {
    const f = free(t); if (f) return f;
    let best = null, bd = -1;
    for (const e of spawner.pools[t]) { if (used.has(e)) continue; const d = Math.hypot(e.x - c[0], e.z - c[2]); if (d > bd && e.state !== 'dying') { bd = d; best = e; } }
    return best;
  }
  function around(c) {
    const pts = SPAWN_POINTS.filter(([x, , z]) => { const d = Math.hypot(x - c[0], z - c[2]); return d > 14 && d < 70; });
    const pool = pts.length ? pts : SPAWN_POINTS;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function wave(d) {
    const used = new Set();
    for (const t of ['biter', 'runner', 'hunter']) for (let i = 0; i < (d[t] || 0); i++) {
      const e = take(t, d.center, used); if (!e) break; used.add(e);
      const [x, y, z] = around(d.center); e.spawn(x + (Math.random() - 0.5) * 3, y, z + (Math.random() - 0.5) * 3);
      e.state = 'chase'; e.hunt = true;
    }
  }
  bus.on('story:spawn', (d) => {
    if (d.kind === 'wave') wave(d);
    else if (d.kind === 'boss') { const b = free('boss'); if (b) b.spawn(d.at[0], d.at[1], d.at[2]); }
    else if (d.kind === 'clear') for (const e of spawner.pools.boss) if (e.active) e.deactivate();
  });
}
