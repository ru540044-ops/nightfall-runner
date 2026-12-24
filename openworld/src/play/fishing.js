// 釣り: 水のそばで糸をたらす → 当たりを待つ → 目もりを止めて引き上げる
import { pickCatch } from './data.js';
import { GOODS } from './shops.js';
import { add } from './wallet.js';

/** 目の前（5〜13 m）に水があるか */
export function waterAhead(land, m) { const s = Math.sin(m.yaw), c = Math.cos(m.yaw); if (m.y > 4.5) return false; let n = 0; for (const d of [5, 8, 11, 14]) { const x = m.x + s * d, z = m.z + c * d; if (land.floor(x, z) < -0.9 || land.water?.(x, z)) n++; } return n >= 2; }
export function createFishing(X, P) {
  const { G, save, hud, sound, gauge } = X; let on = false, wait = 0, bite = 0; const S = {
    get on() { return on; }, start() { on = true; wait = 3 + Math.random() * 7; bite = 0; hud.say('糸をたらしました。ひいたら、すぐに押しましょう。', 3.5); G.me.play('idle2', 3); }, stop() { if (on) { on = false; hud.goal(''); } },
    label: () => (bite > 0 ? 'ひいている！ 引く' : on ? '釣りをやめる' : '釣りをする'),
    use() { if (!on) return S.start(); if (bite > 0) { const [id, , hard] = pickCatch(Math.random); bite = 0; on = false; hud.goal(''); gauge.start({ title: hard > 0.8 ? '大物だ！ 逃がすな！' : '引き上げる', times: hard > 0.8 ? 5 : 3, wide: 0.34 - hard * 0.2 + Math.min(0.08, save.skill.fish * 0.004), speed: 0.62 + hard * 0.5, beat: (k) => sound.blip(k ? 1 : 0), done: (n) => { const need = hard > 0.8 ? 4 : 2; save.skill.fish++; if (n < need) return hud.say('ああ、逃げられました…。'); add(save, id); save.caught++; save.mood = Math.min(100, save.mood + 8); hud.say(id === 'boot' ? '古い長靴でした…。海がきれいになりました。' : `${GOODS[id][0]}が釣れました！ 魚屋で ${P.$(GOODS[id][1])} で売れます。`, 5); sound.cash(); } }); return; } S.stop(); hud.say('釣りをやめました。', 2); },
    step(dt) { if (!on) return; if (G.mode !== 'walk' || (G.me.speed || 0) > 0.6) return S.stop(); hud.goal(bite > 0 ? '釣り　ひいている！' : '釣り　待っています…'); if (bite > 0) { bite -= dt; if (bite <= 0) { hud.say('えさだけ、取られました。', 2.5); wait = 3 + Math.random() * 7; } } else if ((wait -= dt) <= 0) { bite = 1.6; sound.blip(1); } },
  }; return S;
}
