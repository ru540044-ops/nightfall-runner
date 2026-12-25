// ローカル線と踏切を動かす: 電車・下りる棒・赤い灯り・カンカンの音・当たった時
import { createLocal } from '../life/local.js';
import { LOCAL } from '../world/jp/local.js';

/** 動く部品 */
export const GATE_TOYS = {
  gatebar(K) { for (let i = 0; i < 7; i++) K.b(0.45 + i * 0.9, -0.045, 0, 0.9, 0.09, 0.05, i % 2 ? 0x1b1d20 : 0xf2c81c, 'gloss'); K.b(-0.35, -0.12, 0, 0.7, 0.24, 0.16, 0x1b1d20, 'gloss'); },
  gatered(K) { K.t([[0, 0, 0], [0, 0, 0.06]], 0.115, 0xff2414, 'glow', 14); },
};
export function createLocalLine(X, P) {
  const { G, sound, gear, hud } = X; let L = null, t = 0, ding = 0, sore = 0; gear.use(GATE_TOYS);
  return {
    get L() { return L; }, lay() { L = G.land.id === 'jp' ? createLocal() : null; }, blocks: (out) => L?.blocks(out, G.me.x, G.me.z, G.land.roads.side),
    pins: () => (L ? L.gates.filter((_, i) => i % 3 === 1).map((g) => ({ x: g.x, z: g.z, mark: '踏', color: '#ffd84a', minor: 1 })) : []),
    step(dt) {
      if (!L) return; L.step(dt); t += dt; sore -= dt; const m = G.me; if (Math.abs(m.z - LOCAL.z) > 400 || G.room) return; const n = L.near(m.x, m.z); if (n && n.g.shut && n.d < 85 && (ding -= dt) < 0) { ding = 0.46; sound.kan?.(Math.max(0, 1 - n.d / 85)); }
      if (sore <= 0 && m.y < 2.4 && L.hit(m.x, m.z, G.mode === 'car' ? 1.2 : 0.35)) { sore = 3; const s = m.z > LOCAL.z ? 1 : -1, w = L.train.way; sound.crash(14); if (G.mode === 'car') { const r = G.ride; r.vx = w * L.train.v * 0.7; r.vz = s * 8; r.z = LOCAL.z + s * 3.4; r.hp = Math.max(0, r.hp - 40); G.cam.shake = 1.5; hud.say('電車とぶつかりました！ 踏切では、かならず止まりましょう。', 4); } else { m.z = LOCAL.z + s * 2.4; m.vz = s * 4; P.fight.hurt(70, { x: m.x, z: LOCAL.z }); hud.say('あぶない！ 線路の中には、入らないでください。', 4); } }
    },
    /** 棒と灯り（gear の begin と end の間で呼ぶ） */
    toys() { if (!L) return; const m = G.me; for (const g of L.gates) { if (Math.hypot(g.x - m.x, g.z - m.z) > 150) continue; for (const s of [-1, 1]) { const px = g.x - s * (g.half + 0.75), pz = g.z + s * 3.6, k = (g.half * 2 + 0.7) / 6.3, a = (1 - g.k) * 1.42; gear.put(`gb${g.x}${s}`, 'gatebar', px, 0.98, pz, 0, s > 0 ? 0 : Math.PI, a, [k, 1, 1]); if (g.shut) { const q = Math.floor(t * 2.2) % 2 ? 1 : -1; gear.put(`gr${g.x}${s}`, 'gatered', px + q * 0.28, 2.62, pz + s * 0.13, 0, s > 0 ? 0 : Math.PI); } } } },
    draw(cars, D, see) { if (L) for (const c of L.cars) { const d = D(c); if (d < 620 && see(c.x, c.z, 22)) cars.add(c, d); } },
  };
}
