// AI とゲームの配線: 部品・データ・かせぎ・メール・街の光の層・ドローンの印。街そのもの（建物・当たり判定・敵の数）は変えない。
import { STAGES, createAi } from './ai-core.js';
import { createAiUi, readyParts } from './ai-app.js';
import { CELL, oldBlocks, planCity, slowOne, spotted } from './future-plan.js';
import { createFutureView } from './future-view.js';
import { createFutureFly } from './future-fly.js';

const SPOT = { every: 8, keep: 4 }, SLOW = { every: 10, stun: 1.8 }, NEAR = 330;
const WAYS = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'];
/** 昼 0 〜 夜 1 */
export const nightOf = (ls) => Math.min(1, Math.max(0, (0.62 - ls) / 0.5));
export const wayOf = (dx, dz) => WAYS[Math.round(((Math.atan2(dx, -dz) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8];

export function createAiCity({ G, X, kit, doc, storage, yen, bank = () => null, mail = () => null, ruin = () => null, cell, road, ladders = () => [], boxes = () => [], quality = () => 0, enabled = () => true }) {
  let view = null, fly = null, key = '', near = [], t = 0, spot = SPOT.every, slow = SLOW.every, marked = [], broken = false, extra = null, plan = null; const tell = (kind, v) => { const m = mail(); if (m) m.send(kind, '', v); };
  const wake = () => { key = ''; spot = SPOT.every; slow = SLOW.every; };   // 段階が変わったら、すぐ置き直して、すぐ見回る
  const ai = createAi({ storage, yen, on(ev, v) {
    if (ev === 'stage') { G.announce(`AI 段階 ${v}`, STAGES[v]); G.toast(`🤖 街が変わった: ${STAGES[v]}`); G.sound(440, 1320, 0.9, 0.18); tell(`ai${v}`, v); wake(); }
    else if (ev === 'earn') { const b = bank(); if (b && b.income(v, 'AI のかせぎ')) G.toast(`🤖 AI のかせぎ +¥${v.toLocaleString('en-US')}（銀行へ）`); }
    else if (ev === 'part') G.sound(620, 930, 0.18, 0.1); else wake();
  } });
  const seen = () => {
    const p = G.player.p, b = bank(), R = ruin(); let r = null; if (R) for (const q of R.list()) if (!q.stage) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (!r || d < r.d) r = { d, name: q.name, dist: Math.round(d / 10) * 10, dir: wayOf(q.x - p.x, q.z - p.z) }; }
    return { night: X.ls() < 0.35, bio: api.bioLeft(), debt: b ? b.debt : 0, dueIn: b ? b.dueIn : null, yen: yen.balance, bank: b ? b.balance : 0, ruin: r, unread: mail() ? mail().unread : 0 };
  };
  const ui = createAiUi({ ai, look: seen }), hide = () => { if (view) view.group.visible = fly.group.visible = false; };
  const size = (a) => ((X.ne() || {})[a.type] || {}).size || 1;
  const show = () => (quality() >= 3 && ai.show === 'many' ? 'few' : ai.show);   // 自動で画質が下がっている時は、光も減らす
  const api = {
    core: ai, ui, bioLeft: () => 1, get stage() { return ai.stage; }, get ready() { return readyParts(ai); }, get bio() { return ai.bio; }, get plan() { return plan; },
    /** 夜の明るさ（段階 5 だけ、少し明るい） */
    lift: () => (enabled() && ai.stage >= 5 && ai.show !== 'off' && !X.deepOn() ? 1 + 0.7 * nightOf(X.ls()) : 1),
    earn: (kind) => ai.earnFrom(kind), kill(a, exp = 0) { ai.earnFrom(exp >= 200 ? 'boss' : exp >= 40 ? 'big' : 'kill'); },
    admin(op, n) { if (op === 'data') { ai.gain(n); return `データ ${ai.data}`; } ai.set(n); return `AI 段階 ${ai.stage}「${STAGES[ai.stage]}」`; },
    state: () => ({ stage: ai.stage, show: show(), on: !!view && view.group.visible, made: view ? view.made : 0, marked: marked.length, ...(view ? { ...view.counts(), ...fly.counts() } : {}) }),
    tick(dt) {
      ai.tick(dt); if (broken) return; t += dt; const st = ai.stage, mode = show(), scene = X.scene(); if (!enabled() || !st || !scene || X.deepOn()) return hide();
      if (!view) { try { const three = kit(); view = createFutureView({ three, doc, scene }); fly = createFutureFly({ three, scene, camera: () => X.camera() }); } catch (e) { broken = true; console.error('街の光を出せません', e); return; } key = ''; }
      const p = G.player.p, night = nightOf(X.ls()), k = `${Math.round(p.x / CELL[0])},${Math.round(p.z / CELL[1])},${st},${mode}`; view.group.visible = mode !== 'off'; fly.group.visible = true;
      if (k !== key) { key = k; view.build(plan = planCity({ x: p.x, z: p.z, stage: st, show: mode, cell, road, extra: extra || (extra = oldBlocks(X.solids(), ladders())) })); near = boxes().filter((b) => b.x1 > p.x - NEAR && b.x0 < p.x + NEAR && b.z1 > p.z - NEAR && b.z0 < p.z + NEAR); }
      if (st >= 2 && (spot += dt) >= SPOT.every) { spot = 0; marked = spotted(X.agents(), p); if (marked.length) G.sound(1250, 1700, 0.07, 0.03); } if (marked.length && spot > SPOT.keep) marked = [];
      if (st >= 4 && (slow += dt) >= SLOW.every) { const a = slowOne(X.agents(), p); if (a) { slow = 0; a.stun = Math.max(a.stun || 0, SLOW.stun); if (!marked.includes(a)) marked = [a, ...marked]; G.sound(1500, 300, 0.12, 0.04); } else slow = SLOW.every; }
      if (mode !== 'off') view.update(t, night); fly.update({ t, night, stage: st, show: mode, p, marked, size, boxes: near });
    },
  };
  return api;
}
