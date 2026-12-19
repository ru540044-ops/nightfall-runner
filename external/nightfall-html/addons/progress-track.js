// ゲームの状態を見て「何が増えたか」を数える（記録用）。ゲームの処理には触らない（読むだけ）。
export const BIG_TYPES = ['giant', 'king', 'armored', 'bloater', 'lynel', 'boss'];

export function createTracker({ G, X, day, night = 0.3 }) {
  let prev = null, nightArmed = false; const seen = new WeakSet();
  const alive = () => X.agents() || [];
  const roots = () => { const d = X.deepOn() && X.deepApi(); return d && d.roots ? d.roots.filter((r) => r.on).length : 0; };
  // dt（秒）あたりの増分を返す。最初の呼び出しは基準を作るだけ
  return function sample(dt) {
    const d = G.gear.data(), p = G.player.p, deep = !!X.deepOn();
    const cur = { lv: G.level.lv, scrap: d.scrap | 0, weapons: d.weapons.length, x: p.x, z: p.z, deep, roots: roots(), hp: G.hp };
    const delta = { seconds: Math.min(dt, 1) }; let kills = 0, big = 0;
    for (const a of alive()) if (a.dead && !seen.has(a)) { seen.add(a); if (!a.gone || a.hp <= 0) { kills++; if (BIG_TYPES.includes(a.type) || String(a.type).startsWith('adm_')) big++; } }
    if (kills) delta.kills = kills; if (big) delta.bigKills = big;
    if (prev) {
      if (cur.lv > prev.lv) delta.levelUps = cur.lv - prev.lv;
      if (cur.scrap > prev.scrap) delta.screws = cur.scrap - prev.scrap;
      if (cur.weapons > prev.weapons) delta.weapons = cur.weapons - prev.weapons;
      if (cur.deep && !prev.deep) delta.deepEnters = 1;
      if (cur.deep) delta.deepSeconds = Math.min(dt, 1);
      if (cur.roots > prev.roots) delta.rootsLit = cur.roots - prev.roots;
      if (cur.hp < prev.hp - 0.5) delta.hits = 1;
      const m = Math.hypot(cur.x - prev.x, cur.z - prev.z); if (m > 0 && m < 12 * Math.max(dt, 0.05) + 3) delta.distance = m;   // 瞬間移動（ワープ・出入口）は数えない
    }
    // 夜を生き延びた: 夜になってから朝になるまで死なずに（HP が 0 でない）
    const dv = day(); if (dv < night) nightArmed = true; else if (nightArmed && dv > 0.7) { nightArmed = false; if (cur.hp > 0) delta.nights = 1; }
    prev = cur; return delta;
  };
}
