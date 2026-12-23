// 飛行機の受付（光る輪の上に立つと開く）と、飛んでいる間の画面。お金は yen、自分のジェットがあれば無料。
import { createPanel } from './phone-ui.js';
const HOLD = 0.5, NEAR = 1.7;
export function createFlights({ G, X, world, home, doc, jet = () => false }) {
  let ring = [], stay = 0, left = true, busy = false, screen = null, msg = ''; const P = () => G.player.p, say = (m) => { try { G.toast(m); } catch { /* 無視 */ } };
  const nameOf = (id) => world.WORLDS.find((w) => w.id === id).name, gate = () => { const p = P(); return Object.entries(world.GATES).find(([, g]) => Math.hypot(g.x - p.x, g.z - p.z) < NEAR && Math.abs(g.y - p.y) < 1.6); };
  const panel = createPanel({ doc, label: '飛行機の受付', onTab: () => {}, onAct: (id) => { const r = api.go(id.slice(3)); if (r.ok) panel.close(); else { msg = r.msg; paint(); } }, onClose: () => { msg = ''; } }); G.onPause(() => panel.isOpen || busy);
  const state = (to, free) => ({ to, at: world.at(P().x), deep: X.deepOn(), chased: !!G.chased, driving: !!G.driving, jet: jet(), yen: home.yen.balance, free });
  function paint() {
    const at = world.at(P().x), blocks = [{ t: 'p', text: `いまいる国: ${nameOf(at)}`, lead: 1 }, { t: 'kv', k: '持っている yen', v: `¥${home.yen.balance.toLocaleString('en-US')}` }];
    for (const w of world.WORLDS) if (w.id !== at) blocks.push({ t: 'btn', id: 'to:' + w.id, label: `✈ ${w.name}へ飛ぶ`, sub: jet() ? '自分のジェットがあるので無料' : '切符 ¥5,000（往復ではありません）' }); if (msg) blocks.push({ t: 'p', text: msg }); blocks.push({ t: 'p', text: '持ち物・お金・仲間・クエストは、そのまま続きます。帰りも、着いた空港の受付から乗れます。' }); panel.render({ title: '✈ 飛行機の受付', chip: jet() ? '自分のジェット' : '', blocks });
  }
  const show = (to) => { if (!screen) { screen = doc.createElement('div'); screen.className = 'nr-fly'; screen.style.cssText = 'position:fixed;inset:0;z-index:96;background:linear-gradient(#071327,#1c4a7a 60%,#d9a06a);display:grid;place-items:center;opacity:0;pointer-events:none;transition:opacity .35s;color:#fff;font:800 22px/1.6 system-ui,sans-serif;text-align:center;letter-spacing:.06em'; doc.body.append(screen); } screen.replaceChildren(); const a = doc.createElement('div'), b = doc.createElement('div'); a.textContent = '✈'; a.style.cssText = 'font-size:64px;line-height:1'; b.textContent = `${nameOf(to)} へ飛んでいます…`; const c = doc.createElement('div'); c.append(a, b); screen.append(c); screen.style.opacity = '1'; };
  const api = {
    panel, get busy() { return busy; },
    /** 飛ぶ。free = 命令から（お金がいらない） */
    go(to, { free = false } = {}) {
      if (busy) return { ok: false, msg: '飛行中です' }; const r = world.board(state(to, free)); if (!r.ok) return r; if (r.cost && !home.yen.spend(r.cost)) return { ok: false, msg: 'yen が足りません' };
      busy = true; show(to); setTimeout(() => { world.move(G, to); left = false; setTimeout(() => { busy = false; setTimeout(() => { screen.style.opacity = '0'; G.announce(nameOf(to) + 'に着いた', to === 'jp' ? 'WELCOME TO JAPAN' : 'SECTOR 4'); }, 700); }, 250); }, 420); return { ok: true, msg: `${nameOf(to)}へ出発${r.cost ? `（¥${r.cost.toLocaleString('en-US')}）` : ''}` };
    },
    tick(dt) {
      if (!ring.length && X.scene()) build(); const g = X.deepOn() || G.driving ? null : gate(); if (!g) { stay = 0; left = true; return; } if (!left || panel.isOpen || busy) return; if ((stay += dt) < HOLD) return; stay = 0; left = false; if (G.chased) return say('追われている間は、飛行機に乗れません'); msg = ''; paint(); panel.open();
    },
  };
  function build() {
    const k = X.kit(); for (const g of Object.values(world.GATES)) { const o = new k.Group(), a = new k.Mesh(new k.Cyl(1.7, 1.7, 0.08, 28), new k.Basic({ color: 0xffc83d })), b = new k.Mesh(new k.Cyl(1.45, 1.45, 0.1, 28), new k.Std({ color: 0x1b3a5a, roughness: 0.5 })), c = new k.Mesh(new k.Cyl(1.4, 1.4, 6, 18, 1, true), new k.Basic({ color: 0x6fc3ff, transparent: true, opacity: 0.2, depthWrite: false, side: 2 })); a.position.y = 0.06; b.position.y = 0.07; c.position.y = 3.1; o.add(a, b, c); o.position.set(g.x, g.y, g.z); X.scene().add(o); ring.push(o); }
  }
  return api;
}
