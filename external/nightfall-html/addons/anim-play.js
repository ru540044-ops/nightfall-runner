// 攻撃アニメの再生。元の武器の動きに、選んだ動きの差分を足す（transform と角度だけ。ドローコールは増えない）。
// 振り始めで動きを選び（武器の種類・連続技の段・間隔）、当たった敵には動きごとの反応（怯み・のけぞり）を足す。
import { ANIMS } from './anim-data.js';
import { pickAnim, offsetAt, nextCombo, envelope } from './anim-pick.js';
const GAIN = 0.7;           // 元の動きに足すときの強さ（大きすぎると武器が画面から外れる）
const MELEE = new Set(['melee', 'sweep']);
export function createAnimPlayer({ G, now = () => performance.now() / 1000, rng = Math.random }) {
  let cur = null, lastC = 1, combo = { n: 0, t: -1e9 }, forced = null, pending = [], lastIdx = -1, swings = 0;
  const stats = () => { try { return G.gear.stats() || {}; } catch { return {}; } };
  function begin() {
    combo = nextCombo(combo, now()); const s = stats();
    lastIdx = pickAnim({ kind: s.kind, combo: combo.n, cool: s.cool }, rng); cur = ANIMS[lastIdx]; swings++;
  }
  return {
    // 武器の姿勢の最後に呼ぶ。t = 武器の位置のグループ、e = 武器の回転、c = 振りの位相（0〜.51、待機は 1）
    apply(t, e, c) {
      if (!forced && c < lastC - 0.25) begin();
      lastC = c;
      const a = forced ? forced.a : cur; if (!a) return;
      const p = forced ? forced.c : c; if (p >= 0.51) return;
      const o = offsetAt(a, p);
      t.position.x += o.pos[0] * GAIN; t.position.y += o.pos[1] * GAIN; t.position.z += o.pos[2] * GAIN;
      e.rotation.x += o.rot[0] * GAIN; e.rotation.y += o.rot[1] * GAIN; e.rotation.z += o.rot[2] * GAIN;
    },
    // 画面の揺れ（カメラに足す）。当たりの瞬間に最大
    cam(camera) {
      const a = forced ? forced.a : cur; if (!a) return;
      const w = envelope(forced ? forced.c : lastC).hit; if (!w) return;
      camera.rotation.x -= a.cam[0] * w * 0.04; camera.rotation.z += a.cam[1] * w * 0.03;
    },
    onHit(agent, dmg, crit, quiet) {
      if (quiet || forced || !cur || !agent || !MELEE.has(stats().kind)) return;
      pending.push({ agent, stun: cur.react.stun, knock: cur.react.knock });
    },
    tick(dt) {
      if (forced) { forced.c += dt * 0.72; if (forced.c >= 0.51) forced = null; }
      for (const p of pending) {
        const a = p.agent; if (a.dead || a.gone) continue;
        a.stun = Math.max(a.stun || 0, p.stun); if (a.kick && a.kick.multiplyScalar) a.kick.multiplyScalar(p.knock);
      }
      pending.length = 0;
    },
    play(i) { const a = ANIMS[Math.max(0, Math.min(ANIMS.length - 1, i | 0))]; forced = { a, c: 0 }; return a.id; },
    get catalog() { return ANIMS.map((a) => ({ id: a.id, name: a.name, cat: a.cat })); },
    get current() { return forced ? forced.a : cur; }, get index() { return lastIdx; }, get swings() { return swings; }, get playing() { return !!forced; },
  };
}
