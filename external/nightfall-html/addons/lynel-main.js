// ライネルの配線: 元ゲームの敵 1 体を「ライネル」に作り替え、行動・矢・突進・咆哮・報酬・復活を足す
// 元ゲームに任せるもの: 描画（人型の上半身）、追跡の移動、近接の被ダメージ、攻撃を受けて倒れる処理
import { LYNEL } from './lynel-data.js';
import { createBrain, S } from './lynel-brain.js';
import { createModel } from './lynel-model.js';
import { createArrows } from './lynel-arrows.js';
import { pickSpots, planReward, fitWeapons } from './lynel-spawn.js';
import { createScaler } from './level-scale.js';

const C = LYNEL, KEY = 'nr-lynel', BAG = 20;
export function createLynel({ X, G, storage, rnd = Math.random }) {
  const scaler = createScaler(), brain = createBrain(C, rnd);
  let agent = null, model = null, arrows = null, spots = [], spotIdx = 0, ready = false, failed = false, clock = 0, deadAt = null;
  let dir = { x: 0, z: 1 }, kills = 0;
  try { kills = JSON.parse(storage.getItem(KEY) || '{}').kills | 0; } catch { kills = 0; }
  const save = () => { try { storage.setItem(KEY, JSON.stringify({ kills })); } catch { /* 容量 */ } };
  const flat = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
  const pos = () => X.player().p;

  function setup() {
    const agents = X.agents(), Ne = X.ne();
    if (!agents || !agents.length || !Ne || !X.scene()) return false;
    const roamers = agents.filter((a) => a.roam != null && !a.boss && !a.night && !a.mutant && a.home);
    const p = pos();
    spots = pickSpots(roamers.map((a) => a.home), { sites: X.sites() || [], player: p, n: 3, gap: C.spotGap, far: C.homeFar, maxFar: C.homeMax, rnd, ok: (h) => !X.safeAt(h) });
    if (!spots.length) { failed = true; return false; }
    agent = roamers.find((a) => a.home === spots[0]) || roamers[0];
    convert(agent);
    const kit = X.kit(), scene = X.scene();
    model = createModel({ kit, scene });
    arrows = createArrows({ kit, scene, solid: X.solid, harm: X.harm, getPlayer: () => pos(), cfg: C, dmgNow: () => C.arrow.dmg * scaler.dmgMul() });
    return true;
  }
  function convert(a) {
    a.type = 'lynel'; a.roam = null; a.boss = false; a.night = false; a.hunt = false; a.dead = a.gone = false;
    a.full = a.hp = X.ne().lynel.hp; a.__nrMul = scaler.hpMul(); a.stun = 0; a.rage = a.leap = a.rest = 0; a.kick.setScalar(0);
    Object.defineProperty(a, 'lift', { configurable: true, get: () => C.lift, set() { /* 元ゲームの 0 代入を無視 */ } });
  }
  function relocate() {
    const p = pos(); const far = spots.filter((s) => flat(s, p) >= C.homeFar);
    const s = far.length ? far[(spotIdx += 1) % far.length] : spots[(spotIdx += 1) % spots.length];
    const a = agent; a.home.copy(s); a.p.copy(s); a.x = s.x; a.min = s.z - 5; a.max = s.z + 5;
    a.dead = a.gone = false; a.hp = a.full; a.stun = 0; a.kick.setScalar(0); a.rage = a.leap = a.rest = 0; a.hunt = false;
    brain.reset(); deadAt = null; G.toast('遠くで蹄の音がする…強大な何かが目を覚ました');
  }
  const bow = (a) => ({ x: a.p.x + dir.x * 0.8, y: a.p.y + C.lift + 1.9, z: a.p.z + dir.z * 0.8 });
  const chest = () => { const p = pos(); return { x: p.x, y: p.y + 1.0, z: p.z }; };

  function onEvent(e, a, d) {
    if (e === 'alert') G.toast('ライネルがこちらに気づいた！');
    else if (e === 'leave') { a.hunt = false; a.p.copy(a.home); arrows.clear(); }
    else if (e === 'windStart') { dir = { x: (pos().x - a.p.x) / (d || 1), z: (pos().z - a.p.z) / (d || 1) }; }
    else if (e === 'arrow') { arrows.fire(bow(a), chest()); arrows.hideLines(); }
    else if (e === 'chargeEnd') arrows.hideLines();
    else if (e === 'roar') {
      G.toast('ライネルの咆哮！ 周りのゾンビが暴れ出した');
      for (const o of X.agents()) if (o !== a && !o.dead && o.p.distanceTo(a.p) < C.roar.radius) o.rage = C.roar.rage;
    }
  }
  function drive(a, dt) {
    const step = C.charge.speed * dt, nx = a.p.x + dir.x * step, nz = a.p.z + dir.z * step;
    if (X.solid(nx, a.p.y, nz) || X.safeAt({ x: nx, y: a.p.y, z: nz })) { brain.abortCharge(); arrows.hideLines(); return; }
    a.p.x = nx; a.p.z = nz;
  }
  function tick(dt) {
    if (!X.active() || failed || G.deep) return;   // 地下にいる間は、地上のライネルは止める
    const Ne = X.ne(), agents = X.agents();
    if (!Ne || !agents) return;
    scaler.sync(Ne, agents, X.lv(), globalThis.__nrLive ? globalThis.__nrLive.mul('enemy') : 1);
    if (!ready) { try { ready = setup(); } catch (e) { failed = true; console.error('[lynel]', e); } if (!ready) return; }
    clock += dt; const a = agent;
    if (a.dead) {
      model.update({ visible: false }); arrows.update(dt); arrows.hideLines();
      if (deadAt == null) { deadAt = clock; Ne.lynel.speed = C.speed; brain.reset(); }
      else if (clock - deadAt >= (globalThis.__nrLive ? globalThis.__nrLive.lynelRespawn(C.respawnSec) : C.respawnSec)) relocate();
      return;
    }
    const p = pos(), d = flat(a.p, p), yaw = Math.atan2(p.x - a.p.x, p.z - a.p.z);
    const r = brain.step({ dt, dist: d, dy: p.y - a.p.y, hpRatio: a.hp / a.full, safe: !!X.safe() });
    Ne.lynel.speed = C.speed * r.speedMul; a.hunt = r.hunt;
    if (a.stun > 0.28) a.stun = 0.28;
    for (const e of r.events) onEvent(e, a, d);
    if (r.state === S.CHARGE) drive(a, dt);
    if (r.state === S.AIM) arrows.showLine(0, bow(a), chest(), 0.5, a.p.y);
    else if (r.state === S.WIND) arrows.showLine(1, a.p, { x: a.p.x + dir.x * C.charge.speed * C.charge.dur, z: a.p.z + dir.z * C.charge.speed * C.charge.dur }, 2.0, a.p.y);
    arrows.update(dt);
    model.update({ p: a.p, yaw, t: clock, move: r.state === S.CHARGE ? 1 : r.speedMul > 0.3 && r.hunt ? 0.8 : 0.1, headY: C.lift + C.size * 1.75,
      enraged: r.enraged, aim: brain.progress(), visible: d < 150 });
  }
  function onKill(a) {
    if (a !== agent) return;
    kills += 1; save();
    const tiers = {}; for (const t of [5, 6, 7]) tiers[t] = X.tiers(t);
    const plan = planReward(C, tiers, rnd), d = G.gear.data();
    const fit = fitWeapons(plan.weapons, d.weapons.length, BAG, C.reward.bagFullScrews);
    for (const w of fit.put) d.weapons.push({ type: w.type, grade: 'std', mat: null, dur: X.dur(w.type, 'std') });
    if (fit.put.length) G.gear.load(d);
    G.gear.gain(plan.screws + fit.screws);
    const names = fit.put.map((w) => `【${X.tierName(w.tier)}】${X.wname(w.type)}`).join('、');
    G.toast(`ライネルを倒した！ ネジ +${plan.screws + fit.screws}${names ? '　' + names : ''}${fit.lost ? '　（持ち物がいっぱいで' + fit.lost + '個はネジに）' : ''}`);
  }
  function dispose() { model && model.dispose(); arrows && arrows.dispose(); }
  return { tick, onKill, dispose, scaler, state: () => ({ ready, failed, kills, state: brain.state(), alive: !!agent && !agent.dead, spots: spots.length, agent, arrows: arrows ? arrows.count() : 0, hpMul: scaler.hpMul(), model }),
    // テスト・DEV 用: ライネルをプレイヤーの前 dist m に置く
    summon(dist = 20) { if (!agent) return false; const p = pos(); agent.dead = agent.gone = false; agent.hp = agent.full; agent.home.set(p.x, p.y, p.z + dist); agent.p.copy(agent.home); agent.x = p.x; agent.min = p.z + dist - 5; agent.max = p.z + dist + 5; brain.reset(); return true; } };
}
