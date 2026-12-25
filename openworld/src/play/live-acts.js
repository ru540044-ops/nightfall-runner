// 配信のネタの体の動き: 街を紹介・おどる・歌う・からむ・車道にすわる・店で騒ぐ
import { reactOf } from './fight-rules.js';
import { stageOf } from './stream-rules.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)], TEASED = ['なんですか、急に！', 'やめてください、撮らないで！', 'えっ、ちょっと…！'], DRIVER = ['どけーー！', '危ないだろ！', '何やってんだ！'];
export const SCOLD = ['いいかげんにしろ！', '迷惑なんだよ！', 'みんな困ってるぞ！'];
/** S = 配信の係（S.run・S.event・S.check・S.near・S.onRoad） */
export function createActs(X, P, S) {
  const { G, save, hud, sound } = X, L = save.live, F = P.fight; let act = null;
  function doIt(k, clip, sec, step = null) {
    const m = G.me; if (P.arms.id || P.cash.on) P.arms.away(); m.play(clip, sec); act = { k, t: sec, step }; if (k === 'sing') sound.blows.sing(sec); S.event(k);
    if (k !== 'tour') for (const p of G.crowd.list) { const d = Math.hypot(p.x - m.x, p.z - m.z); if (d < 9 && d > 1.4 && p.seed > 0.35 && !p.tough) F.react.gawk(p, sec * (0.6 + p.seed * 0.5), p.seed > 0.6); }
  }
  const A = {
    get on() { return !!act; }, clear() { act = null; },
    step(dt) { if (!act) return; act.t -= dt; act.step?.(dt); if (act && (act.t <= 0 || !G.me.act)) act = null; },
    tour: () => doIt('tour', 'talk', 4), dance: () => doIt('dance', 'dance', 7), /** お金をばらまく */ money() { P.arms.away(); P.cash.put(true); P.cash.toss(); }, sing: () => doIt('sing', 'sing', 6),
    tease() {
      const p = S.near(5); if (!p) return hud.say('近くに、からむ相手がいません。', 2.5); const m = G.me; m.yaw = Math.atan2(p.x - m.x, p.z - m.z); F.react.gawk(p, 3, false); p.gawk = 2.4; doIt('tease', 'tease', 2.6); F.bub.say(p, pick(TEASED), 2.6);
      P.after2(2.2, () => { if (p.down > 0 || p.up > 0) return; if (reactOf(p) === 'fight' || (stageOf(L.heat) >= 2 && Math.random() < 0.4)) { F.bub.say(p, pick(SCOLD), 2.4, 'bad'); F.react.anger(p, 14); } else F.react.flee(p, 5); });
    },
    road() {
      const m = G.me; if (!S.onRoad) return hud.say('車道に出てから、選んでください。', 2.8); let honk = 1.2, more = 5;
      doIt('road', 'floor', 1e6, (dt) => {
        if ((honk -= dt) < 0) { honk = 1.6 + Math.random() * 2; const c = G.traffic.cars.find((q) => q.v < 3 && Math.hypot(q.x - m.x, q.z - m.z) < 16); if (c) { sound.horn(); F.bub.say({ x: c.x, y: 0.4, z: c.z, size: 1 }, pick(DRIVER), 2, 'bad'); if (S.run) S.run.hype = Math.min(1.5, S.run.hype + 0.07); } }
        if ((more -= dt) < 0) { more = 5; L.heat = Math.min(100, L.heat + 2.5); S.check('road'); }
      }); if (act) act.t = 1e6; hud.say('歩くと、立ち上がります。', 2.5);
    },
    shop() { const c = P.corner.on ? P.corner : P.store; doIt('shop', 'dance', 5); c.panic(); sound.blows.sing(4); P.after2(3.6, () => { if (!S.run || !G.room) return; hud.say('店員「お客様、お帰りください！ もう来ないで！」', 4); P.store.empty(); P.heist.ban(P.rooms.opt); (P.corner.on ? P.corner : P.store).exit(); }); },
  };
  return A;
}
