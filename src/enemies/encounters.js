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
  // 出現位置: center と同じ高さの足場を center の周り 7〜16m でランダムに探す（屋上戦なら同じ屋上）。見つからなければ候補点から
  function around(c) {
    const col = spawner.lastCtx?.collision;
    if (col) for (let i = 0; i < 24; i++) {
      const a = Math.random() * 6.283, r = 7 + Math.random() * 9, x = c[0] + Math.cos(a) * r, z = c[2] + Math.sin(a) * r;
      if (Math.abs(col.groundY(x, z, 0.4, c[1] + 0.5) - c[1]) < 0.3 && !col.overlaps(x, c[1] + 0.1, z, 0.4, 1.8)) return [x, c[1], z];
    }
    const pts = SPAWN_POINTS.filter(([x, , z]) => { const d = Math.hypot(x - c[0], z - c[2]); return d > 14 && d < 70; });
    const pool = pts.length ? pts : SPAWN_POINTS;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function wave(d) {
    const used = new Set();
    for (const t of ['biter', 'runner', 'hunter']) for (let i = 0; i < (d[t] || 0); i++) {
      const e = take(t, d.center, used); if (!e) break; used.add(e);
      const [x, y, z] = around(d.center); e.spawn(x, y, z);
      e.state = 'chase'; e.hunt = true;
    }
  }
  bus.on('story:spawn', (d) => {
    if (d.kind === 'wave') wave(d);
    else if (d.kind === 'boss') { const b = free('boss'); if (b) b.spawn(d.at[0], d.at[1], d.at[2]); }
    else if (d.kind === 'clear') for (const e of spawner.pools.boss) if (e.active) e.deactivate();
  });
}
