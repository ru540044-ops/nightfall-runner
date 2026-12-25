// 街のファンと、いっしょに配信する相手: 有名になると声をかけられる。コラボの相手は、横を歩いてくれる
import { isKid } from './fight-rules.js';
import { RIVALS } from './live-grow.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const HELLO = ['あの、配信見てます！', 'えっ、本物！？ ファンです！', '昨日の回、最高でした！', '写真、いいですか？'], GLAD = ['一生の宝物にします！', 'やったー！ 自慢しよう！', '手、洗わないです！', 'これからも応援してます！'], SIDE = ['みんな見てるー？', 'この人、おもしろいでしょ？', '次、どこ行く？', 'コメント、すごい速さだね！', 'うちの視聴者も来てるよ！', 'チャンネル登録、よろしく！'];
/** どれくらい声をかけられるか 0..0.8。subs 登録者、fans SNS のフォロワー */
export const fameOf = (subs, fans) => { const f = subs + fans * 0.3; return f < 100 ? 0 : Math.min(0.8, Math.log10(f / 60) * 0.24); };
export function createLiveFans(X, P) {
  const { G, save, hud, sound } = X, L = save.live; let wait = 14, mate = null, talk = 6;
  const near = () => { const m = G.me; let b = null, d = 8; for (const p of G.crowd.list) { if (isKid(p) || p.tough || p.follow || p.pal || p.fan || p.down > 0 || p.dead || p.fear > 0 || p.up > 0 || p.mad > 0 || p.gawk > 0 || p.talking) continue; const q = Math.hypot(p.x - m.x, p.z - m.z); if (q < d) { d = q; b = p; } } return b; };
  const S = {
    get mate() { return mate; },
    step(dt) {
      for (const p of G.crowd.list) if (p.fan > 0 && !p.talking) p.fan -= dt;
      if ((wait -= dt) < 0) { wait = 11 + Math.random() * 16; if (G.mode === 'walk' && !G.room && !G.dialog.open && P.cops.level <= 0 && !P.arms.id && L.heat < 75 && Math.random() < fameOf(L.subs, save.sns.fans || 0)) { const p = near(); if (p) { p.fan = 13; P.fight.react.gawk(p, 12, true); P.fight.bub.say(p, pick(HELLO), 3.4); } } }
      if (mate) { if (!G.crowd.list.includes(mate) || mate.dead) return S.bye(false); mate.hidden = G.mode === 'car' && (mate.hidden || Math.hypot(mate.x - G.me.x, mate.z - G.me.z) < 9); if (mate.hidden) { mate.x = G.me.x; mate.z = G.me.z; } else if ((talk -= dt) < 0) { talk = 9 + Math.random() * 9; P.fight.bub.say(mate, pick(SIDE), 3); } }
    },
    /** ファンと話した時に増える選択肢 */
    picks(p) {
      if (!(p.fan > 0)) return []; const done = (n, act) => () => { p.fan = 0; p.gawk = 0; G.me.play(act, 1.8); L.subs += n + L.subs * 0.0006; if (save.sns.on) save.sns.fans += n; save.mood = Math.min(100, save.mood + 3); sound.blip(1); P.sns.event('meet'); X.dialog.show({ who: 'ファンの人', text: pick(GLAD), near: p, close: X.dialog.at?.close, picks: [{ t: 'ありがとう！', f: () => { p.talking = false; X.dialog.close(); } }] }); };
      return [{ t: '握手をする', f: done(1, 'bow') }, { t: 'いっしょに写真にうつる', f: done(3, 'wave') }];
    },
    /** コラボの相手を、近くに呼ぶ */
    join(i) {
      const r = RIVALS[i], m = G.me; G.crowd.fill(m.x, m.z, true, G.crowd.list.length + 1); const p = G.crowd.list[G.crowd.list.length - 1]; if (!p || !r) return null; const a = G.cam.yaw; Object.assign(p, { kind: r[1], pal: 'live:' + i, follow: m, talking: false, state: 'walk', on: 0, down: 0, fear: 0, x: m.x + Math.sin(a) * 5, z: m.z + Math.cos(a) * 5 }); mate = p; talk = 3; hud.say(`${r[0]}が、来てくれました！`, 3.5); return p;
    },
    bye(say = true) { const p = mate; mate = null; if (!p) return; p.follow = null; p.hidden = false; p.pal = null; if (G.crowd.join) G.crowd.join(p); p.n = G.land.roads.nearest(p.x, p.z); p.sx = p.x > p.n.x ? 1 : -1; p.sz = p.z > p.n.z ? 1 : -1; p.tx = p.x; p.tz = p.z; p.leg = { t: 'along', d: 0, n: p.n, sx: p.sx, sz: p.sz }; if (say) P.fight.bub.say(p, 'おつかれ！ また、いっしょにやろう！', 3); },
    lost() { mate = null; },
  };
  return S;
}
