// 犬 10 匹の本体（ゲームとの配線）。豪華な家のとき、家の台の上を見回る。「ついてくる」にした犬（最大 2 匹）は街でも一緒に歩き、近くの敵に噛みつく。
// ボス級（ライネル・adminboss）には噛みつかない。地下では出さない。`?nophone` で止まる。
import { tierOf, elevOf } from './home-tiers.js';
import { deckRect } from './lux-yard.js';
import { GROUND_Y } from './home-plan.js';
import { makeDogs, stepDog, pickFollowers, biteDmg, ringPoint } from './dogs-logic.js';
import { createDogView } from './dogs-view.js';

export function createDogs({ G, X, home, enabled = () => true, model = null }) {
  const view = createDogView({ X, data: model }); let dogs = [], key = '', ids = [], bites = 0;
  const baseY = () => GROUND_Y + elevOf(home.tier);
  const lux = () => !!home.tierInfo.lux && !!home.pos;
  function rebuild() {
    const t = home.tierInfo, p = home.pos, k = `${t.id}:${p.x}:${p.z}`; if (k === key) return; key = k;
    dogs = makeDogs(deckRect(t), p.x, p.z, baseY()); apply();
  }
  function apply() { const rect = deckRect(home.tierInfo), p = home.pos; dogs.forEach((d) => { const f = ids.includes(d.id); if (d.follow && !f && p) { const q = ringPoint(rect, 2.2, d.u); d.x = p.x + q.x; d.z = p.z + q.z; d.y = baseY(); } d.follow = f; }); }
  const api = {
    get dogs() { return dogs; }, get count() { return dogs.length; }, get followers() { return ids; }, get bites() { return bites; }, get meshCount() { return view.meshCount; },
    follow(list) { ids = pickFollowers(list); apply(); return ids; },
    tick(dt) {
      if (!enabled() || !lux() || X.deepOn()) { view.update(dogs, false); return; }
      rebuild(); const P = G.player.p, pos = home.pos, t = home.tierInfo, by = baseY(), h = Math.min(dt, 0.1);
      const nearHome = Math.hypot(P.x - pos.x, P.z - pos.z) < 130 && Math.abs(P.y - by) < 90;
      const foes = []; for (const a of X.agents() || []) { if (a.dead || a.gone || a.boss || a.type === 'lynel' || (a.full || 0) >= 100) continue; if (Math.hypot(a.p.x - P.x, a.p.z - P.z) < 60 || (nearHome && Math.hypot(a.p.x - pos.x, a.p.z - pos.z) < 60)) foes.push({ ref: a, x: a.p.x, y: a.p.y, z: a.p.z }); }
      const ctx = { rect: deckRect(t), cx: pos.x, cz: pos.z, baseY: by, player: { x: P.x, y: P.y, z: P.z }, foes };
      for (const d of dogs) { if (!d.follow && !nearHome) continue; const hit = stepDog(d, h, ctx); if (hit) { X.hurt(hit.ref, biteDmg(G.level.lv)); bites += 1; } }
      view.update(dogs, nearHome || ids.length > 0);
    },
    dispose() { view.dispose(); dogs = []; key = ''; },
  };
  return api;
}
