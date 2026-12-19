// 階級の能力の配線。サーバーの位置送信の返事（me.powers）を受け取り、ゲームの倍率（速さ・ジャンプ・落下・近接・最大体力）と、
// 毎フレームの差し戻し（スタミナ消費・被ダメージ・自然回復）に反映する。対戦（サーバーが判定）には影響しない。`?nopower` で止まる。
import { cleanPowers, mulOf, fallMul, giveBack, regenStep, NONE } from './power-core.js';

export function createPower({ G, X, enabled = () => true }) {
  let p = { ...NONE }, tier = null, prevE = null, prevHp = null;
  const on = () => enabled() && !!X.active();
  return {
    // 位置送信の返事から。最大体力が増えたぶんは、いまの体力にも足す（満タンのまま増える）
    onPresence(r) {
      if (!enabled() || !r || !r.me) return;
      const next = cleanPowers(r.me.powers); tier = typeof r.me.tier === 'string' ? r.me.tier : null;
      const add = next.hp - p.hp; p = next;
      if (add > 0) { try { G.hp = Math.min(G.maxHp, G.hp + add); } catch { /* 体力が読めないときは増やさない */ } }
      if (add < 0) { try { G.hp = Math.min(G.maxHp, G.hp); } catch { /* 同上 */ } }
    },
    // 元のコードから読む倍率（ここを通すだけ。能力がなければ 1・0）
    get speed() { return mulOf(p, 'speed'); }, get jump() { return mulOf(p, 'jump'); }, get melee() { return mulOf(p, 'melee'); },
    get fall() { return fallMul(p); }, get hpAdd() { return p.hp; },
    tick(dt) {
      if (!on()) { prevE = prevHp = null; return; }
      let P = null; try { P = X.player(); } catch { P = null; }
      if (P && typeof P.energy === 'number') { const back = giveBack(prevE, P.energy, p.stamina); if (back) P.energy = Math.min(1, P.energy + back); prevE = P.energy; }
      let hp = null; try { hp = G.hp; } catch { hp = null; }
      if (hp != null) {
        const back = giveBack(prevHp, hp, p.guard); if (back) { hp = Math.min(G.maxHp, hp + back); G.hp = hp; }
        const nx = regenStep(hp, G.maxHp, p.regen, dt); if (nx !== hp) { hp = nx; G.hp = hp; }
        prevHp = hp;
      }
    },
    get powers() { return { ...p }; }, get tier() { return tier; },
  };
}
