// 街の人と話す: 近くの人を止めて、会話の窓を出す
import { lineOf, nameOf } from '../life/talk.js';

export function chat(G, p, { clock, dialog, picks = null }) {
  p.talking = true; p.met = p.met || 0; G.me.play(p.kind.startsWith('kid') ? 'wave' : 'talk', 2.4); G.me.yaw = Math.atan2(p.x - G.me.x, p.z - G.me.z); const end = () => { p.talking = false; p.hold = 2; };
  const say = () => { const more = picks ? picks(p, say) : []; dialog.show({ who: nameOf(p, G.land.id), text: lineOf(p, { hour: clock.hour, rain: clock.w.rain, n: p.met++, extra: G.land.lines }), picks: [{ t: 'もっと話す', f: say }, ...more, { t: 'またね', f: () => { p.talking = false; dialog.close(); } }], close: end, near: p }); }; say();
}
