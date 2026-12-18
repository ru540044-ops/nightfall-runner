// 管理者限定アイテム（ゲーム内のドロップ・店には出ない。管理サイトのプレゼントでのみ入手）の配線。
// 武器枠に入る道具: 神の杖・核ミサイル・戦闘機・戦車・時計・財布（使う）、護符・靴（持っているだけで効く）、無限ガトリングは通常の銃として動く
import { ARMS, rodPlan, passives, createCooldowns } from './arms-logic.js';
import { createFx } from './arms-fx.js';
import { createHeavy } from './arms-heavy.js';
import { createArms2 } from './admin-arms2.js';

export function createArms({ X, G }) {
  const cd = createCooldowns(); let fx = null, heavy = null, extra = null, frozenLeft = 0, pass = passives([]), clock = 0, ready = false;
  const types = () => { try { return G.gear.data().weapons.map((w) => w.type); } catch { return []; } };
  function setup() { const sc = X.scene(); if (!sc) return false; fx = createFx({ kit: X.kit(), scene: sc }); heavy = createHeavy({ X, G, fx }); extra = createArms2({ X, G, fx, cd }); return true; }

  function rod() {
    const p = X.player().p, plan = rodPlan(X.agents() || [], p); let n = 0;
    for (const { a, dmg, boss } of plan) { if (boss) { a.hp = Math.max(1, a.hp - dmg); n += 1; } else if (dmg > 0) { X.hurt(a, dmg); n += 1; }   // ボス級は直接削る（コンボ倍率などで倒しきらない）
      fx.beam({ x: a.p.x, y: a.p.y + 40, z: a.p.z }, { x: a.p.x, y: a.p.y + 1, z: a.p.z }, 0.3, 0.35, 0xdfe9ff); fx.ring(a.p, 2.2, 0.4, 0xbfd8ff); }
    fx.flash('#cfe0ff', 500); G.toast(n ? `神の杖！ ${n} 体を打ち抜いた` : '神の杖…周りに敵がいない'); return true;
  }
  function watch() {
    if (!cd.ready('watch')) { G.toast(`時間停止はあと ${cd.left('watch')} 秒で使える`); return false; }
    cd.set('watch', ARMS.watch.cool); frozenLeft = ARMS.watch.secs; fx.flash('#d8e8ff', 700); G.toast(`時間が止まった！ ${ARMS.watch.secs} 秒間、敵は動けない`); return true;
  }
  function wallet() { G.gear.gain(ARMS.wallet.screws); G.toast(`黄金の財布！ ネジ +${ARMS.wallet.screws}`); return true; }
  // 使うと呼ばれる（元ゲームの攻撃処理から）。true を返したときだけ耐久を減らす
  function use(type) {
    if (!ready) return false;
    switch (type) {
      case 'nuke': return heavy.nuke();
      case 'jet': if (!cd.ready('jet')) { G.toast(`戦闘機はあと ${cd.left('jet')} 秒で呼べる`); return false; } if (!heavy.startJet()) return false; cd.set('jet', ARMS.jet.cool); return true;
      case 'tank': return heavy.startTank();
      case 'rod': return rod();
      case 'watch': return watch();
      case 'wallet': return wallet();
      case 'amulet': G.toast('不死の護符: 持っている間、ダメージを受けず、スタミナも減らない'); return false;
      case 'boots': G.toast('疾風の靴: 持っている間、足が速く、高く跳べ、落下ダメージも無い'); return false;
      default: return extra ? extra.use(type) : false;
    }
  }
  let lastPass = 0;
  function tick(dt) {
    if (!X.active()) return;
    if (!ready) { try { ready = setup(); } catch (e) { console.error('[arms]', e); ready = false; return; } if (!ready) return; }
    clock += dt; cd.tick(dt);
    const nowMs = Date.now(); if (nowMs - lastPass >= 250) { lastPass = nowMs; pass = passives(types()); }
    if (pass.stamina) { const p = X.player(); if (p.energy < 1) p.energy = 1; }
    if (frozenLeft > 0) { frozenLeft = Math.max(0, frozenLeft - dt); for (const a of X.agents() || []) if (a.stun < 0.4) a.stun = 0.4; }
    heavy.tick(dt); extra.tick(dt); fx.update(dt);
  }
  return {
    tick, use, dispose() { heavy && heavy.dispose(); extra && extra.dispose(); fx && fx.dispose(); },
    god: () => pass.god, speedMul: () => pass.speed, jumpMul: () => pass.jump, noFall: () => pass.noFall, noStamina: () => pass.stamina, frozen: () => frozenLeft > 0,
    state: () => ({ ready, frozenLeft, pass, heavy: heavy ? heavy.state() : null, extra: extra ? extra.state() : null, fx: fx ? fx.count() : 0, cd: { watch: cd.left('watch'), jet: cd.left('jet') } }),
  };
}
