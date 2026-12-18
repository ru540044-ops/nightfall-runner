// 縄で縛る・吐かせる をゲームにつなぐ。対象は感染者だけ。
// 縛った敵は動けず、殴る・電撃・炎で「吐かせる」ゲージが進み、満タンでネジ・経験値・ヒントが出る。時間切れで縄が切れて暴れる。
import { INFECTED } from './dismember-logic.js';
import { nearestBindable, createBind, hitGauge, tickBind, outcome, reward, ropeCount, addRope, useRope, ROPE_PRICE, ROPE_CAP } from './rope-logic.js';
const DROP = 0.03, MAX_BINDS = 3, CSS = `
#nr-rope{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 118px);transform:translateX(-50%);z-index:30;display:none;flex-direction:column;align-items:center;gap:6px;pointer-events:none;font:600 14px/1.2 system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000}
#nr-rope button{pointer-events:auto;min-width:132px;min-height:44px;padding:8px 16px;border:1px solid #b08a4a;border-radius:10px;background:rgba(40,28,12,.82);color:#ffe9b8;font:inherit;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#nr-rope .bar{width:min(240px,60vw);height:12px;border:1px solid #b08a4a;border-radius:6px;background:rgba(0,0,0,.55);overflow:hidden}
#nr-rope .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#d9a441,#ff7a2f);transform-origin:left}`;
export function createRope({ G, X, storage, doc, win, rng = Math.random }) {
  let binds = [], done = [], rings = [], ui = null, bar = null, btn = null, note = null, acc = 0, nearAgent = null;
  const stats = () => { try { return G.gear.stats() || {}; } catch { return {}; } };
  const toast = (m) => { try { G.toast(m); } catch { /* 画面にまだ出せないとき */ } };
  const count = () => ropeCount(storage);
  function mount() {
    if (ui || !doc || !doc.body) return;
    const st = doc.createElement('style'); st.textContent = CSS; doc.head.append(st);
    ui = doc.createElement('div'); ui.id = 'nr-rope';
    btn = doc.createElement('button'); btn.type = 'button'; btn.addEventListener('click', () => api.bindNearest());
    bar = doc.createElement('div'); bar.className = 'bar'; bar.innerHTML = '<i></i>'; note = doc.createElement('div');
    ui.append(btn, bar, note); doc.body.append(ui);
    win.addEventListener('keydown', (e) => { if (e.code !== 'KeyK' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return; api.bindNearest(); });   // 入力欄に打っているときは縛らない
  }
  function ringsFor(i) {   // 縄の見た目: 敵の胴・腰・脚に巻く細い帯（3 本ぶん。使い回す）
    if (rings[i]) return rings[i];
    const k = X.kit(), g = new k.Group(), geo = new k.Cyl(0.36, 0.36, 0.07, 14, 1, true), mat = new k.Std({ color: 0x8a6a3a, roughness: 0.9, side: 2 });
    for (const y of [0.35, 0.95, 1.5]) { const c = new k.Mesh(geo, mat); c.position.y = y; g.add(c); }
    g.visible = false; X.scene().add(g); return (rings[i] = g);
  }
  function release(b) {
    b.agent.bound = false; binds = binds.filter((x) => x !== b);
    for (const g of rings) if (g && g.userData.owner === b) { g.visible = false; g.userData.owner = null; }
  }
  const api = {
    count, add: (n = 1) => addRope(storage, n), price: ROPE_PRICE, cap: ROPE_CAP, get binds() { return binds; },
    bindAgent(agent) {
      if (binds.length >= MAX_BINDS) return null;
      const b = createBind(agent, 0); b.pin = agent.p.clone(); agent.bound = true; binds.push(b); return b;
    },
    nearest(P) { return nearestBindable(X.agents() || [], P.p, P.yaw, 2.6); },
    bindNearest() {
      if (!X.active || (X.active() === false)) return false;
      const P = X.player(), a = nearestBindable(X.agents() || [], P.p, P.yaw, 2.6); if (!a) { toast('縛れる敵が近くにいない'); return false; }
      if (!useRope(storage)) { toast('縄がない。店で買える'); return false; }
      if (!api.bindAgent(a)) return false;
      toast('縛った！ 殴って吐かせろ'); return true;
    },
    onHit(agent, dmg, crit, quiet) {
      if (!agent || quiet) return;
      const b = binds.find((x) => x.agent === agent);
      if (b) {
        if (agent.hp <= 0) { release(b); return; }
        const s = stats(), r = hitGauge(b, { dmg, zap: !!s.zap, fire: !!s.dot }); if (r.done && !done.includes(b)) done.push(b); return;
      }
      if (agent.hp <= 0 && INFECTED.has(agent.type) && rng() < DROP) { addRope(storage, 1); toast('縄を拾った'); }
    },
    tick(dt) {
      mount();
      for (const b of done) {
        const a = b.agent; release(b); if (a.dead || a.gone) continue;
        const r = reward(rng, X.lv ? X.lv() : 1); G.gear.gain(r.screws); try { G.level.earn(r.exp); } catch { /* 上限など */ }
        toast(`吐かせた！ ネジ +${r.screws}　経験値 +${r.exp}　「${r.hint}」`);
        if (outcome(rng) === 'die') X.hurt(a, Math.max(1, a.hp) + 1); else { a.rage = 6; a.stun = 0; }
      }
      done = [];
      for (const b of [...binds]) {
        const a = b.agent; if (a.dead || a.gone) { release(b); continue; }
        a.stun = Math.max(a.stun || 0, 0.25); a.leap = a.lift = 0; if (a.kick) a.kick.set(0, 0, 0); a.p.copy(b.pin);
        if (tickBind(b, dt) === 'snap') { release(b); a.rage = 6; a.stun = 0; toast('縄が切れた！ 暴れ出す'); }
      }
      // 縄の見た目
      binds.forEach((b, i) => { const g = ringsFor(i), sz = (X.ne() && X.ne()[b.agent.type] && X.ne()[b.agent.type].size) || 1; g.userData.owner = b; g.visible = true; g.position.copy(b.agent.p); g.scale.setScalar(sz); });
      for (let i = binds.length; i < rings.length; i++) if (rings[i]) { rings[i].visible = false; rings[i].userData.owner = null; }
      acc += dt; if (acc < 0.25 || !ui) return; acc = 0;
      const P = X.player(), b0 = binds[0];
      if (b0) { ui.style.display = 'flex'; btn.style.display = 'none'; bar.style.display = ''; bar.firstChild.style.width = b0.gauge + '%'; note.textContent = `吐かせる ${Math.round(b0.gauge)}%　縄 あと ${Math.max(0, Math.ceil(b0.left))} 秒`; return; }
      nearAgent = X.active && X.active() ? nearestBindable(X.agents() || [], P.p, P.yaw, 2.6) : null;
      if (nearAgent) { ui.style.display = 'flex'; bar.style.display = 'none'; btn.style.display = ''; btn.textContent = `🪢 縛る（縄 ${count()}）`; note.textContent = count() ? 'K キーでも縛れる' : '縄がない（店で買える）'; }
      else ui.style.display = 'none';
    },
  };
  return api;
}
