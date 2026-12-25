// カツアゲ（自分がする）: 手を上げた人からお金を取る・話しかけて「金を出せ」とおどす。友だちと子どもには、できない
import { HEAT, answerOf, isKid, purseOf } from './fight-rules.js';
import { nameOf } from '../life/talk.js';

const GIVE = ['こ、これで全部です…！', 'もう行っていいですか…？', '持っていってください！'], NO = ['い、いやです！ 警察を呼びますよ！', '…お断りします。', 'そんなお金、ありません！'], MAD = ['は？ ふざけんな！', 'だれに言ってんだ？', 'なめんなよ！'], pick = (a) => a[Math.floor(Math.random() * a.length)];
export function createMug(X, P) {
  const { G, dialog, save, sound } = X, F = P.fight;
  const S = {
    /** 手を上げている人の前で押すと、お金を取る */
    near(m) { let b = null, d = 2.4; for (const p of G.crowd.list) if (p.up > 0 && !p.paid && !(p.down > 0)) { const q = Math.hypot(p.x - m.x, p.z - m.z); if (q < d) { d = q; b = p; } } return b ? { what: 'act', label: '金を取る', f: () => S.take(b, P.arms.gun) } : null; },
    take(p, gun) { if (p.paid) return; p.paid = 1; const v = purseOf(p, gun); P.earn(v, 'カツアゲ'); F.bub.say(p, pick(GIVE), 2.4); p.up = 0.9; save.stats.mug = (save.stats.mug || 0) + 1; P.sns.event('mug'); if (!(P.cops.level > 0)) F.crime(HEAT.mug, p); },
    /** 話している時に増える選択肢 */
    picks(p) {
      if (isKid(p) || p.pal || p.tough) return []; if (p.paid) return []; return [{ t: '「金を出せ」とおどす', f: () => S.ask(p) }];
    },
    ask(p) {
      const club = P.arms.club, a = answerOf(p, club), who = nameOf(p, G.land.base), end = () => { p.talking = false; }; sound.blip(0); G.me.play('aim', 1.6); if (P.arms.gun) { dialog.close(); return F.react.raise(p, 4); }
      if (a === 'pay') return dialog.show({ who, text: 'ひっ…！ わ、わかりました。これで許してください…。', near: p, close: end, picks: [{ t: 'お金を受け取る', f: () => { dialog.close(); F.react.raise(p, 1); S.take(p, false); } }, { t: 'やっぱりやめる', f: () => { dialog.close(); F.react.flee(p); } }] });
      F.crime(1, p); if (a === 'fight') { dialog.close(); F.bub.say(p, pick(MAD), 2.6, 'bad'); return F.react.anger(p); }
      dialog.show({ who, text: pick(NO), near: p, close: () => { end(); F.react.flee(p); }, picks: [{ t: 'なぐる', f: () => { dialog.close(); p.fear = 0; X.I.once.add('hit'); G.me.yaw = Math.atan2(p.x - G.me.x, p.z - G.me.z); G.cam.yaw = G.me.yaw + Math.PI; } }, { t: 'あきらめる' }] });
    },
  }; return S;
}
