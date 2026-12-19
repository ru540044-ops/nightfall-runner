// 管理者ボスの配線: 夜に元ゲームの敵 1 体を「プチ管理者→普通→完全→ヘッドadmin」に作り替え、倒すと称号・武器・おめでとうを出す
// 元ゲームに任せるもの: 描画（人型）、追跡の移動（夜の敵と同じ。段差も登る）、被ダメージ。朝の片付けは自分でやる（元ゲームの calm() は追跡が終わったときに night の敵を元へ戻す）
import { fitWeapons } from './lynel-spawn.js';
import { SPAWN, TIERS, typeOf, tierOfType, indexOfId, pickTier, pickSpawnPoint, pickAgent, planBossReward, normalizeSave, hpPercent } from './admin-boss-data.js';
import { createView } from './admin-boss-view.js';
import { createCongrats } from './admin-boss-ui.js';

const KEY = 'nr-adminboss', BAG = 20, SCREW_PER = 200;
export function createAdminBoss({ X, G, storage, doc, scaler = () => null, rnd = Math.random, enabled = () => true }) {
  let save = normalizeSave(storage.getItem(KEY)); const coolAt = {};
  let clock = 0, nightSec = 0, nextAt = 0, retryAt = 0, cur = null, view = null, cong = null, failed = false;
  const persist = () => { try { storage.setItem(KEY, JSON.stringify(save)); } catch { /* 容量いっぱいでも遊びは止めない */ } };
  const pos = () => X.player().p, flat = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
  const hm = () => { const s = scaler(); return s ? s.hpMul() : 1; };
  const night = () => X.ls() < SPAWN.nightBelow;

  // 元ゲームの片付け（calm = zt）と同じ: 元の種類に戻し、生きていれば家に帰して休ませる
  function revert(a) {
    const Ne = X.ne(), dead = a.dead;
    a.boss = a.night = a.hunt = false; a.type = a.was || 'walker'; a.full = Ne[a.type].hp; a.__nrMul = hm(); a.__adm = null;
    if (!dead) { a.hp = a.full; a.p.copy(a.home); a.dead = a.gone = true; a.rest = 0; }
  }
  function convert(a, tier, pt) {
    const Ne = X.ne(), type = typeOf(tier), p = pos();
    a.was = a.type; a.type = type; a.boss = false; a.night = true; a.hunt = true; a.dead = a.gone = false; a.__adm = tier.id;
    a.full = a.hp = Ne[type].hp; a.__nrMul = hm(); a.stun = 0; a.kick.setScalar(0); a.rage = 8; a.lift = a.leap = a.rest = 0; a.burn = null;
    a.p.set(pt.x, p.y, pt.z);
    cur = { agent: a, tier, type, idx: indexOfId(tier.id) };
    G.toast(`${tier.name}が現れた！ 夜の街を歩いている…`);
  }
  function trySpawn(force) {
    const Ne = X.ne(), agents = X.agents(), p = pos();
    const i = force === undefined ? pickTier(save.killed, coolAt, clock, rnd) : force; if (i < 0 || !Ne || !agents) return false;
    const tier = TIERS[i], ag = pickAgent(agents, p);
    const pt = pickSpawnPoint({ solids: X.solids(), player: p, solid: (x, y, z) => X.solid(x, y, z), safeAt: (x, y, z) => X.safeAt({ x, y, z }), rnd });
    if (!ag || !pt) return false;
    convert(ag, tier, pt); return true;
  }
  function setup() {
    const kit = X.kit(), scene = X.scene(); if (!kit || !scene) return false;
    view = createView({ kit, scene, doc }); cong = createCongrats({ doc }); return true;
  }
  function tick(dt) {
    if (failed || !enabled() || !X.active()) return;
    const Ne = X.ne(), agents = X.agents(); if (!Ne || !agents) return;
    if (!view) { try { if (!setup()) return; } catch (e) { failed = true; console.error('[admin-boss]', e); return; } }
    clock += dt;
    if (G.deep || X.deepOn()) { if (view) view.hide(); return; }   // 地下には出さない
    if (cur) {
      const a = cur.agent;
      if (a.type !== cur.type) { view.hide(); cur = null; nextAt = clock + SPAWN.gapSec; return; }   // 追跡が終わって元ゲームが元に戻した
      if (X.ls() > SPAWN.dayAbove) { revert(a); view.hide(); cur = null; nextAt = clock + SPAWN.gapSec; G.toast('夜が明けた…管理者は姿を消した'); return; }   // 朝: 元ゲームは追跡が終わるまで戻さないので、自分で戻す
      if (a.dead) { view.hide(); if (cur.deadAt == null) cur.deadAt = clock; else if (clock - cur.deadAt > 20) { cur = null; nextAt = clock + SPAWN.gapSec; } return; }
      if (a.stun > cur.tier.stunCap) a.stun = cur.tier.stunCap;
      if (flat(a.p, pos()) > SPAWN.farDespawn) { revert(a); view.hide(); cur = null; nextAt = clock + SPAWN.gapSec; return; }
      view.update({ p: a.p, size: Ne[cur.type].size, color: cur.tier.color, name: cur.tier.name, pct: hpPercent(a.hp, a.full), cam: X.camera(), t: clock });
      return;
    }
    if (!night() || G.hp <= 0 || X.safe()) { nightSec = 0; return; }
    nightSec += dt;
    if (nightSec < SPAWN.firstSec || clock < nextAt || clock < retryAt) return;
    if (!trySpawn()) retryAt = clock + SPAWN.retrySec;
  }
  function onKill(a) {
    const tier = a && tierOfType(a.type); if (!tier) return;
    const first = !save.titles.includes(tier.id); save.killed[tier.id] += 1; if (first) save.titles.push(tier.id); persist();
    coolAt[tier.id] = clock + tier.respawnSec; if (cur && cur.agent === a) { view.hide(); cur = null; nextAt = clock + SPAWN.gapSec; }
    const pools = {}; for (const t of [5, 6, 7]) pools[t] = X.tiers(t);
    const plan = planBossReward(tier, pools, { first, rnd }), d = G.gear.data();
    const fit = fitWeapons(plan.weapons, d.weapons.length, BAG, SCREW_PER);
    for (const w of fit.put) d.weapons.push({ type: w.type, grade: 'std', mat: null, dur: X.dur(w.type, 'std') });
    if (fit.put.length) G.gear.load(d);
    const screws = plan.screws + fit.screws; G.gear.gain(screws);
    const names = fit.put.map((w) => (w.tier === 8 ? `【管理者の証】${X.wname(w.type)}` : `【${X.tierName(w.tier)}】${X.wname(w.type)}`));
    const lines = [`ネジ +${screws}`, ...names]; if (fit.lost) lines.push(`持ち物がいっぱいで ${fit.lost} 個はネジに換えました`);
    if (cong) cong.show({ title: first ? tier.title : '', name: tier.name, lines });
    G.toast(`${tier.name}を倒した！ ネジ +${screws}`);
    const next = TIERS[indexOfId(tier.id) + 1]; if (first && next) G.toast(`${next.name}の気配が…夜に現れるようになった`);
  }
  const titlesHtml = () => `<h2>称号（管理者ボス）</h2>` + TIERS.map((t) => { const n = save.killed[t.id], got = save.titles.includes(t.id);
    return `<div class="row"><b class="${got ? 'on2' : ''}">${got ? '★ ' : ''}${t.title}</b><i>${got ? `${n} 回` : '未討伐'}</i></div>`; }).join('');
  function dispose() { view && view.dispose(); cong && cong.dispose(); }
  return { tick, onKill, dispose, titlesHtml, congrats: (o) => { if (cong) cong.show(o); }, titles: () => save.titles.slice(), killed: () => ({ ...save.killed }),
    state: () => ({ active: !!cur, tier: cur ? cur.tier.id : null, agent: cur ? cur.agent : null, failed, nightSec, clock, killed: { ...save.killed }, viewVisible: !!view && view.group.visible, congShown: !!cong && cong.shown }),
    // テスト・DEV 用: 指定の階級（0〜3）を今すぐ出す（夜でなくてもよい）
    summon(i = 0) { if (cur || !view) return false; return trySpawn(i); },
    reset() { save = normalizeSave(null); persist(); for (const k of Object.keys(coolAt)) delete coolAt[k]; },
  };
}
