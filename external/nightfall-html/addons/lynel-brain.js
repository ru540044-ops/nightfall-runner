// ライネルの行動を決める状態機械（純ロジック）。移動は元ゲームの追跡に任せ、ここは「いま何をするか」と速度倍率だけ返す
export const S = Object.freeze({ IDLE: 'idle', CHASE: 'chase', AIM: 'aim', WIND: 'wind', CHARGE: 'charge', RECOVER: 'recover', ROAR: 'roar' });
const STILL = 0.02;   // 溜め中はほぼ動かない（0 にしない）

export function createBrain(cfg, rnd = Math.random) {
  let state = S.IDLE, t = 0, aggro = false, roared = false, total = 1;
  const cd = { arrow: 2, charge: 4 };   // 気づいた直後にすぐ撃たない
  const enter = (s, sec) => { state = s; t = sec; total = Math.max(sec, 1e-6); };
  function step({ dt, dist, dy = 0, hpRatio = 1, safe = false }) {
    const ev = [], enraged = hpRatio <= cfg.enrageHp, k = enraged ? 1.4 : 1;
    cd.arrow = Math.max(0, cd.arrow - dt * k); cd.charge = Math.max(0, cd.charge - dt * k);
    if (!aggro) {
      if (!safe && dist < cfg.aggro && Math.abs(dy) < 3.5) { aggro = true; enter(S.CHASE, 0); ev.push('alert'); }
    } else if (safe || dist > cfg.leash || Math.abs(dy) > 8) { aggro = false; enter(S.IDLE, 0); ev.push('leave'); }
    if (!aggro) return { state, speedMul: 1, hunt: false, events: ev, enraged };
    let speedMul = 1;
    if (state === S.CHASE) {
      const a = cfg.arrow, c = cfg.charge;
      const canCharge = cd.charge <= 0 && dist >= c.minDist && dist <= c.maxDist && Math.abs(dy) < 3;
      const canArrow = cd.arrow <= 0 && dist >= a.minRange && dist <= a.range && Math.abs(dy) < a.maxDy;
      if (enraged && !roared) { roared = true; enter(S.ROAR, cfg.roar.time); ev.push('roar'); }
      else if (canCharge && (!canArrow || rnd() < 0.5)) { enter(S.WIND, c.windup); ev.push('windStart'); }
      else if (canArrow) { enter(S.AIM, a.windup); ev.push('aimStart'); }
      else speedMul = enraged ? 1.25 : 1;
    } else {
      t -= dt;
      if (state === S.AIM) { speedMul = STILL; if (t <= 0) { ev.push('arrow'); cd.arrow = cfg.arrow.cooldown; enter(S.RECOVER, cfg.recover.arrow); } }
      else if (state === S.WIND) { speedMul = STILL; if (t <= 0) { enter(S.CHARGE, cfg.charge.dur); ev.push('chargeStart'); } }
      else if (state === S.CHARGE) { speedMul = STILL; if (t <= 0) { cd.charge = cfg.charge.cooldown; enter(S.RECOVER, cfg.recover.charge); ev.push('chargeEnd'); } }
      else if (state === S.ROAR) { speedMul = 0; if (t <= 0) enter(S.CHASE, 0); }
      else if (state === S.RECOVER) { speedMul = 0.25; if (t <= 0) enter(S.CHASE, 0); }
    }
    return { state, speedMul, hunt: true, events: ev, enraged };
  }
  return {
    step, state: () => state, aggro: () => aggro, progress: () => (state === S.AIM || state === S.WIND ? 1 - Math.max(0, t) / total : 0),
    abortCharge() { if (state === S.CHARGE) { cd.charge = cfg.charge.cooldown; enter(S.RECOVER, cfg.recover.charge); } },
    reset() { state = S.IDLE; aggro = false; roared = false; cd.arrow = 2; cd.charge = 4; t = 0; },
    cooldowns: () => ({ ...cd }),
  };
}
