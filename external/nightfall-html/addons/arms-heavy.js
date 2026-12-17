// 核ミサイル・戦闘機・戦車（管理者限定）。プレイヤーには一切ダメージを与えない
import { ARMS, aimPoint, nukePlan, jetAt, hitsWithin, nearestTarget, tankSlot, stepToward } from './arms-logic.js';

export function createHeavy({ X, G, fx }) {
  const kit = X.kit(); const jobs = []; let tank = null, jet = null;
  const yawOf = () => X.player().yaw || 0;
  const P = () => X.player().p;
  const group = () => { const g = new kit.Group(); X.scene().add(g); return g; };
  const part = (g, shape, color, x, y, z, sx, sy, sz) => { const m = new kit.Mesh(shape, new kit.Std({ color, roughness: 0.6, metalness: 0.3 })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; };
  const drop = (g) => { g.traverse((o) => { if (o.material) o.material.dispose(); }); X.scene().remove(g); };
  const box = new kit.Box(1, 1, 1), cyl = new kit.Cyl(1, 1, 1, 10), cone = new kit.Cone(1, 1, 8);

  // ---- 核ミサイル: 3 秒後に着弾 ----
  function nuke() {
    const c = aimPoint(P(), yawOf(), ARMS.nuke.aim); jobs.push({ k: 'nuke', t: ARMS.nuke.delay, c, beam: 0 });
    G.toast(`核ミサイル発射！ ${ARMS.nuke.delay} 秒後に着弾（半径 ${ARMS.nuke.radius}m）`); return true;
  }
  function nukeBlast(c) {
    const plan = nukePlan(X.agents() || [], c, (p) => X.safeAt(p));
    for (const a of plan) { X.hurt(a, ARMS.nuke.kill); fx.beam({ x: a.p.x, y: a.p.y + 60, z: a.p.z }, { x: a.p.x, y: a.p.y, z: a.p.z }, 0.5, 0.5, 0xffd080); }
    fx.blast(c, ARMS.nuke.radius, 1.4); fx.ring(c, ARMS.nuke.radius * 1.2, 1.2); fx.column(c, 70, 9, 1.6); fx.flash('#fff6d8', 1600);
    G.toast(`核ミサイルが着弾！ ${plan.length} 体が消し飛んだ`);
  }

  // ---- 戦闘機: 上空を通過して機銃掃射と爆撃 ----
  function startJet() {
    if (jet) return false; const o = { ...P() }, yaw = yawOf(), g = group();
    part(g, cyl, 0x8a94a0, 0, 0, 0, 0.9, 7, 0.9).rotation.x = Math.PI / 2; part(g, cone, 0x8a94a0, 0, 0, 3.9, 0.9, 2, 0.9).rotation.x = Math.PI / 2;
    part(g, box, 0x6a7480, 0, 0, 0.5, 9, 0.18, 2.4); part(g, box, 0x6a7480, 0, 0, -3, 3.2, 0.15, 1.2); part(g, box, 0xb04040, 0, 0.9, -3, 0.15, 1.6, 1.2);
    jet = { o, yaw, g, u: 0, gun: 0, bombed: false }; G.toast('戦闘機が来る！ 空爆開始'); return true;
  }
  function tickJet(dt) {
    const j = jet; if (!j) return; j.u += dt / ARMS.jet.secs; const c = jetAt(j.o, j.yaw, Math.min(1, j.u));
    j.g.position.set(c.x, c.y, c.z); j.g.rotation.y = j.yaw + Math.PI; j.gun -= dt;
    const ground = { x: c.x, y: j.o.y, z: c.z };
    if (j.gun <= 0) { j.gun = ARMS.jet.gunGap; const t = hitsWithin(X.agents() || [], ground, ARMS.jet.gunR); for (const a of t) { X.hurt(a, ARMS.jet.gun); fx.beam(c, a.p, 0.15, 0.12, 0xffe08a); } fx.beam(c, ground, 0.12, 0.1, 0xffe08a); }
    if (!j.bombed && j.u >= ARMS.jet.bombAt) { j.bombed = true; for (const a of hitsWithin(X.agents() || [], ground, ARMS.jet.bombR)) X.hurt(a, ARMS.jet.bomb); fx.blast(ground, ARMS.jet.bombR, 0.9); fx.ring(ground, ARMS.jet.bombR * 1.3, 0.8); }
    if (j.u >= 1) { drop(j.g); jet = null; }
  }

  // ---- 戦車: 60 秒間ついてきて、近くの敵を自動で撃つ ----
  function startTank() {
    if (tank) { tank.t = ARMS.tank.life; G.toast('戦車の稼働時間をのばした'); return true; }
    const p = P(), s = tankSlot(p, yawOf()), g = group();
    part(g, box, 0x4a5a3a, 0, 0.7, 0, 3.4, 1.2, 5); part(g, box, 0x2a2a2a, -1.8, 0.45, 0, 0.7, 0.9, 5.4); part(g, box, 0x2a2a2a, 1.8, 0.45, 0, 0.7, 0.9, 5.4);
    const tur = new kit.Group(); part(tur, box, 0x56683f, 0, 1.55, 0, 2, 0.8, 2.4); const bar = part(tur, cyl, 0x30363c, 0, 1.6, 2.2, 0.28, 3.4, 0.28); bar.rotation.x = Math.PI / 2; g.add(tur);
    g.position.set(s.x, p.y, s.z); tank = { g, tur, t: ARMS.tank.life, fire: 0.6, x: s.x, z: s.z }; G.toast(`戦車が出動！ ${ARMS.tank.life} 秒間、敵を自動で撃つ`); return true;
  }
  function tickTank(dt) {
    const k = tank; if (!k) return; k.t -= dt; const p = P();
    const to = stepToward({ x: k.x, z: k.z }, tankSlot(p, yawOf()), ARMS.tank.speed * dt); k.x = to.x; k.z = to.z; k.g.position.set(k.x, p.y, k.z);
    const tg = nearestTarget(X.agents() || [], k.g.position, ARMS.tank.range, (q) => X.safeAt(q)); k.fire -= dt;
    if (tg) { k.tur.rotation.y = Math.atan2(tg.p.x - k.x, tg.p.z - k.z) - k.g.rotation.y;
      if (k.fire <= 0) { k.fire = ARMS.tank.gap; const from = { x: k.x, y: p.y + 1.7, z: k.z }; fx.beam(from, { x: tg.p.x, y: tg.p.y + 0.9, z: tg.p.z }, 0.22, 0.16, 0xffd070);
        X.hurt(tg, ARMS.tank.shell); for (const a of hitsWithin(X.agents() || [], tg.p, ARMS.tank.splashR)) if (a !== tg) X.hurt(a, ARMS.tank.splash); fx.blast({ x: tg.p.x, y: tg.p.y + 0.8, z: tg.p.z }, ARMS.tank.splashR * 0.7, 0.4); } }
    if (k.t <= 0) { drop(k.g); tank = null; G.toast('戦車が撤収した'); }
  }
  function tick(dt) {
    for (let i = jobs.length - 1; i >= 0; i--) {
      const j = jobs[i]; j.t -= dt; j.beam -= dt; if (j.beam <= 0) { j.beam = 0.18; fx.pillar(j.c, 70, 0.7, 0.22); }
      if (j.t <= 0) { jobs.splice(i, 1); nukeBlast(j.c); }
    }
    tickJet(dt); tickTank(dt);
  }
  function dispose() { if (jet) drop(jet.g); if (tank) drop(tank.g); jet = tank = null; jobs.length = 0; box.dispose(); cyl.dispose(); cone.dispose(); }
  return { nuke, startJet, startTank, tick, dispose, state: () => ({ jobs: jobs.length, jet: !!jet, jetU: jet ? +jet.u.toFixed(2) : 0, tank: !!tank, tankT: tank ? +tank.t.toFixed(1) : 0 }) };
}
