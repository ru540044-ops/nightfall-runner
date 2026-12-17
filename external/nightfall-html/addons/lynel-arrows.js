// ライネルの矢・予兆の表示と当たり判定。計算（aimDirs / stepArrow / hitsPlayer）は純ロジック、表示は kit（Three.js のクラス）を受け取って作る
export function aimDirs(from, to, count, spread) {
  const dx = to.x - from.x, dz = to.z - from.z, base = Math.atan2(dx, dz), flat = Math.hypot(dx, dz) || 1;
  const dy = (to.y - from.y) / flat, out = [];
  for (let i = 0; i < count; i++) {
    const a = base + (i - (count - 1) / 2) * spread, h = Math.hypot(1, dy);
    out.push({ x: Math.sin(a) / h, y: dy / h, z: Math.cos(a) / h });
  }
  return out;
}
export function stepArrow(a, dt) {
  a.x += a.dx * a.speed * dt; a.y += a.dy * a.speed * dt; a.z += a.dz * a.speed * dt; a.age += dt;
  return a.age < a.life;
}
// プレイヤーの体（足元 p から高さ 1.7m、半径 r）に当たったか
export function hitsPlayer(a, p, r) { return Math.hypot(a.x - p.x, a.z - p.z) < r && a.y > p.y - 0.2 && a.y < p.y + 1.9; }

export function createArrows({ kit, scene, solid, harm, getPlayer, cfg, dmgNow, max = 12 }) {
  const pool = [], line = [];
  const mat = new kit.Basic({ color: 0xffd9a0 }), aimMat = new kit.Basic({ color: 0xff3020, transparent: true, opacity: 0.35, depthWrite: false });
  const geo = new kit.Box(0.07, 0.07, 1.3), lineGeo = new kit.Box(1, 0.03, 1);
  const live = [];
  for (let i = 0; i < max; i++) { const m = new kit.Mesh(geo, mat); m.visible = false; scene.add(m); pool.push({ m, on: false }); }
  for (let i = 0; i < 2; i++) { const m = new kit.Mesh(lineGeo, aimMat); m.visible = false; scene.add(m); line.push(m); }
  function fire(from, to) {
    for (const d of aimDirs(from, to, cfg.arrow.count, cfg.arrow.spread)) {
      const slot = pool.find((s) => !s.on); if (!slot) break;
      slot.on = true; slot.m.visible = true;
      slot.a = { x: from.x, y: from.y, z: from.z, dx: d.x, dy: d.y, dz: d.z, speed: cfg.arrow.speed, age: 0, life: cfg.arrow.life };
      slot.m.rotation.set(-Math.asin(d.y), Math.atan2(d.x, d.z), 0); live.push(slot);
    }
  }
  function update(dt) {
    const pl = getPlayer();
    for (let i = live.length - 1; i >= 0; i--) {
      const s = live[i], a = s.a;
      let alive = stepArrow(a, dt);
      if (alive && solid(a.x, a.y - 1.1, a.z)) alive = false;
      if (alive && pl && hitsPlayer(a, pl, cfg.arrow.hitR)) { harm(dmgNow(), { x: a.x - a.dx, y: a.y, z: a.z - a.dz }); alive = false; }
      if (!alive) { s.on = false; s.m.visible = false; live.splice(i, 1); } else s.m.position.set(a.x, a.y, a.z);
    }
  }
  // 予兆の帯: i=0 狙い線 / i=1 突進の道筋。from→to の地面に細長く出す
  function showLine(i, from, to, width, groundY) {
    const m = line[i], dx = to.x - from.x, dz = to.z - from.z, len = Math.hypot(dx, dz) || 0.01;
    m.visible = true; m.scale.set(width, 1, len); m.position.set((from.x + to.x) / 2, groundY + 0.08, (from.z + to.z) / 2); m.rotation.set(0, Math.atan2(dx, dz), 0);
  }
  const hideLines = () => line.forEach((m) => { m.visible = false; });
  function clear() { for (const s of live) { s.on = false; s.m.visible = false; } live.length = 0; hideLines(); }
  function dispose() { clear(); for (const s of pool) scene.remove(s.m); for (const m of line) scene.remove(m); geo.dispose(); lineGeo.dispose(); mat.dispose(); aimMat.dispose(); }
  return { fire, update, showLine, hideLines, clear, dispose, count: () => live.length };
}
