// 管理者限定アイテム（追加 6 種）の配線。全体回復の杖・分身の護符・重力球・天候操作の笛・縄の無限束・全知の眼鏡
// 管理サイトのプレゼントでのみ入手できる（ゲーム内のドロップ・店には出ない）
import { ARMS2, decoyMoves, gravityPull, gravityBlast, scanSummary, whistleHour, passives2 } from './arms-extra.js';
import { aimPoint } from './arms-logic.js';

const NAMES = { walker: '歩く', runner: '走る', bloater: '膨れ', ripper: '裂け頭', crawler: '這う', screamer: '叫び', exploder: '自爆', armored: '鎧', spitter: '毒吐き', leaper: '跳び', shadow: '影', giant: '巨人', hunter: '夜狩り', king: '王', lynel: 'ライネル' };
export function createArms2({ X, G, fx, cd, doc = typeof document !== 'undefined' ? document : null }) {
  let decoy = null, orb = null, lensLeft = 0, whistleLeft = 0, lensEl = null, lensAt = 0, pass = passives2([]), passAt = 0, pulse = 0;
  const wait = (k, label) => { if (cd.ready(k)) return false; G.toast(`${label}はあと ${cd.left(k)} 秒で使える`); return true; };
  const types = () => { try { return G.gear.data().weapons.map((w) => w.type); } catch { return []; } };
  const move = (a, x, z) => { if (X.solid(x, a.p.y, z)) return; a.p.x = x; a.p.z = z; if (a.stun < 0.3) a.stun = 0.3; };   // 動かしている間は元の追跡を止める

  function healrod() {
    if (wait('healrod', '全体回復の杖')) return false;
    cd.set('healrod', ARMS2.healrod.cool);
    G.hp = G.maxHp; if (G.refillImmune) G.refillImmune(); const P = X.player(); P.energy = 1; P.tired = false;
    fx.ring(P.p, 6, 0.8, 0x7dff9a); fx.column(P.p, 5, 0.4, 0.7, 0x7dff9a); fx.flash('#bfffd0', 500); G.toast('癒しの光！ 体力とスタミナが全回復した'); return true;
  }
  function decoyUse() {
    if (wait('decoy', '分身の護符')) return false;
    cd.set('decoy', ARMS2.decoy.cool); const P = X.player();
    decoy = { p: { x: P.p.x, y: P.p.y, z: P.p.z }, left: ARMS2.decoy.secs }; fx.ring(decoy.p, 4, 0.8, 0x9fd8ff); fx.pillar(decoy.p, 14, 0.5, 0.6, 0x9fd8ff);
    G.toast(`分身を置いた！ ${ARMS2.decoy.secs} 秒間、周りの敵が分身へ向かう（ボス級は釣られない）`); return true;
  }
  function orbUse() {
    if (wait('gravorb', '重力球')) return false;
    cd.set('gravorb', ARMS2.gravity.cool); const P = X.player(), c = aimPoint(P.p, P.yaw, ARMS2.gravity.aim);
    orb = { c, left: ARMS2.gravity.secs }; fx.blast(c, 2.5, 0.5, 0x8a5cff); G.toast('重力球！ 敵が引き寄せられる…'); return true;
  }
  function whistle() {
    if (wait('whistle', '天候操作の笛')) return false;
    cd.set('whistle', ARMS2.whistle.cool); const night = X.ls() < 0.28; globalThis.NRT.hour = whistleHour(night); whistleLeft = ARMS2.whistle.secs;
    fx.flash(night ? '#fff3c0' : '#101030', 900); G.toast(night ? '笛の音…夜が明けた（一時的）' : '笛の音…日が沈んだ（一時的）'); return true;
  }
  function lens() {
    if (wait('lens', '全知の眼鏡')) return false;
    cd.set('lens', ARMS2.lens.cool); lensLeft = ARMS2.lens.secs; lensAt = 0; G.toast(`全知の眼鏡！ ${ARMS2.lens.secs} 秒間、周りの敵が見える`); return true;
  }
  function drawLens() {
    if (!doc) return;
    if (!lensEl) { lensEl = doc.createElement('div'); lensEl.id = 'nr-lens'; lensEl.style.cssText = 'position:fixed;left:8px;top:calc(env(safe-area-inset-top,0px) + 64px);z-index:31;max-width:min(60vw,320px);padding:8px 10px;border:1px solid #d9a441;border-radius:8px;background:rgba(10,12,20,.78);color:#ffe9b0;font:12px/1.5 system-ui,sans-serif;pointer-events:none'; doc.body.appendChild(lensEl); }
    if (lensLeft <= 0) { lensEl.style.display = 'none'; return; }
    const s = scanSummary(X.agents() || [], X.player().p), list = Object.entries(s.byType).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${NAMES[k] || k} ${n}`).join(' / ');
    lensEl.style.display = ''; lensEl.textContent = `👁 周囲 ${ARMS2.lens.range}m: ${s.total} 体${list ? '（' + list + '）' : ''}${s.boss ? ` ・ ${NAMES[s.boss.type] || s.boss.type}は${s.boss.dir} ${s.boss.dist}m` : ''}`;
  }
  function use(type) {
    switch (type) {
      case 'healrod': return healrod();
      case 'decoy': return decoyUse();
      case 'gravorb': return orbUse();
      case 'whistle': return whistle();
      case 'lens': return lens();
      case 'ropes': G.toast('縄の無限束: 持っている間、縄が減らない'); return false;
      default: return false;
    }
  }
  function tick(dt) {
    const agents = X.agents() || [], P = X.player();
    if (decoy) {
      decoy.left -= dt; pulse += dt;
      for (const m of decoyMoves(agents, decoy.p, dt)) move(m.a, m.x, m.z);
      if (pulse >= 1) { pulse = 0; fx.ring(decoy.p, 3, 0.7, 0x9fd8ff); }
      if (decoy.left <= 0) decoy = null;
    }
    if (orb) {
      orb.left -= dt; for (const m of gravityPull(agents, orb.c, dt)) move(m.a, m.x, m.z);
      if (orb.left <= 0) {
        for (const { a, dmg } of gravityBlast(agents, orb.c)) { if (a.boss || a.type === 'lynel' || (a.full || 0) >= 100) a.hp = Math.max(1, a.hp - dmg); else X.hurt(a, dmg); }
        fx.blast(orb.c, 16, 0.8, 0x9a6bff); fx.flash('#d9c8ff', 500); orb = null;
      }
    }
    if (whistleLeft > 0) { whistleLeft -= dt; if (whistleLeft <= 0) globalThis.NRT.hour = -1; }   // 時間の上書きをやめ、昼夜の自動進行に戻す
    if (lensLeft > 0) { lensLeft -= dt; lensAt -= dt; if (lensAt <= 0) { lensAt = 1; drawLens(); } if (lensLeft <= 0) drawLens(); }
    const now = Date.now(); if (now - passAt >= 250) {
      passAt = now; pass = passives2(types());
      const R = globalThis.__nrRope; if (pass.infRope && R && R.count() < R.cap) R.add(R.cap - R.count());
    }
    void P;
  }
  return { use, tick, dispose() { if (lensEl) lensEl.remove(); if (whistleLeft > 0) globalThis.NRT.hour = -1; }, state: () => ({ decoy: !!decoy, orb: !!orb, lensLeft, whistleLeft, pass, cd: { healrod: cd.left('healrod'), decoy: cd.left('decoy'), gravorb: cd.left('gravorb'), whistle: cd.left('whistle'), lens: cd.left('lens') } }) };
}
