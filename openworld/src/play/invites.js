// 友だちからの誘いを、街とつなぐ: メッセージ → 引き受けると地図に印 → 着くと友だちが待っている
import { INVITES } from '../sns/lines-more.js';
import { spotAround } from './spots.js';

export function createInvites(X, P, circle, S) {
  const { G, save, hud, clock, sound } = X; let look = 0, seen = false;
  const nameOf = (id) => save.friends[id]?.name || '友だち', mark = (v) => P.mark(v.at, `${nameOf(v.id)}との待ち合わせ`, 1);
  const V = {
    get now() { return S.inv; },
    reply(ok) { const v = circle.reply(ok); if (!v || !ok) return; v.at = { ...spotAround(G.land, Math.random, G.me.x, G.me.z, 180, 620) }; v.land = G.land.id; mark(v); sound.blip(1); },
    step(dt, dh) {
      const end = circle.step(dh); if (end) { if (P.marked?.ask && end.how === 'late') P.unmark(); if (end.how === 'late') { P.pals.up(end.id, -5); hud.say(`${nameOf(end.id)}「ずっと待ってたのに…。」 約束をやぶってしまいました。`, 4.5); } }
      if ((look -= dt) > 0) return; look = 0.5; const v = S.inv; if (!v) { seen = true; const q = circle.maybe(clock.day, G.mode === 'fly' || P.cops.level > 0 || P.stream.on || !!P.work.job || save.dev.batt <= 0, 0.0025); if (q) { hud.say(`［hitokoma］${nameOf(q.id)}「${INVITES[q.k].t}」　スマホのメッセージで、返事ができます。`, 5); sound.blip(1); } return; }
      if (!v.ok || !v.at || v.land !== G.land.id) return; if (!seen) { seen = true; if (!P.marked) mark(v); } if (G.mode !== 'walk' || G.room || P.cops.level > 0 || Math.hypot(G.me.x - v.at.x, G.me.z - v.at.z) > 9) return;
      const q = INVITES[v.k]; S.inv = null; if (P.marked?.ask) P.unmark(); const p = P.pals.meet(v.id, v.at.x + 1.4, v.at.z + 1.4, 14); if (!p) return; let pay = 0; if (q.yen && P.can(q.yen)) { save.yen -= q.yen; pay = q.yen; } save.mood = Math.min(100, save.mood + q.mood); if (pay) save.food = Math.min(100, save.food + q.food); P.fight.bub.say(p, q.hi, 4); P.sns.event('meet'); hud.say(`${nameOf(v.id)}と会えました！${pay ? `　いっしょに食べました（${P.$(pay)}）` : ''}`, 4.5); sound.blip(1);
    },
  }; return V;
}
