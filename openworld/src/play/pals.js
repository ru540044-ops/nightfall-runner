// 友だち: 連絡先の交換・電話で呼ぶ・いっしょに歩く・ごはん・贈り物
import { nameOfLand } from './tour.js';
import { WOMEN, nameOf } from '../life/talk.js';
import { bond } from './data.js';
import { GOODS } from './shops.js';
import { add, warm } from './wallet.js';

const LIKE = { manju: 9, kokeshi: 7, yunohana: 8, rose: 16, sunflower: 9, plush: 10, robot: 9, fruit: 8, donuts: 8, photo: 7, novel: 6, record: 10, bread: 4, snack: 3, party: 9, shades: 7, phones: 14, console: 18, guitar: 16, case: 4, sticker: 3, tools: 4 };
const THANKS = ['えっ、いいの？ ありがとう！', 'これ、ほしかったんだ！', '大切にするね。'], WITH = ['次はどこへ行こうか。', 'この道、いい感じだね。', 'おなか、すかない？', '写真、撮ろうよ！', 'いっしょだと、いつもの街も違って見えるね。'], CALL = ['今から行くね！', 'ちょうどひまだったんだ。すぐ行く！', 'OK、待ってて。'];
export function createPals(X, P) {
  const { G, save, hud, dialog, clock, sound } = X, pick = (a) => a[Math.floor(Math.random() * a.length)]; let pal = null, chatIn = 40;
  const F = () => save.friends, up = (id, n) => { const f = F()[id]; if (!f) return; const a = bond(f.v), k = warm(f, n, clock.day), b = bond(f.v); if (a !== b) { hud.say(`${f.name}と「${b}」になりました！`, 4.5); sound.blip(1); } return k; };
  function bring(id, f) {
    const m = G.me, near = G.crowd.nearest(m.x, m.z, 60); G.crowd.fill(m.x, m.z, true, G.crowd.list.length + 1); const p = G.crowd.list.find((q) => q.pal === id) || G.crowd.list[G.crowd.list.length - 1] || near; if (!p) return null; Object.assign(p, { kind: f.kind, top: f.top, low: f.low, hair: f.hair, skin: f.skin, size: f.size, seed: f.seed, pal: id, follow: m, talking: false, state: 'walk', on: 0, down: 0, fear: 0 }); if (Math.hypot(p.x - m.x, p.z - m.z) > 42) { const a = G.cam.yaw; p.x = m.x + Math.sin(a) * 24; p.z = m.z + Math.cos(a) * 24; } pal = p; P.pins(); return p;
  }
  const S = {
    get pal() { return pal; }, bond,
    /** 話している時に増える選択肢 */
    picks(p, again) {
      if (p.kind.startsWith('kid')) return []; if (p.pal) return withPal(p, again); if (p.met < 2) return []; return [{ t: '連絡先を交換する', f: () => { const kind = p.seed * 100 % 1; if (kind < 0.24) { p.met = 1; return dialog.show({ who: nameOf(p, G.land.base), text: 'うーん、まだよく知らないから…。もう少し話してからね。', picks: [{ t: 'そうだね', f: again }], near: p, close: dialog.at?.close }); } const id = G.land.id + Math.floor(p.seed * 1e6); F()[id] = { name: nameOf(p, G.land.base), kind: p.kind, land: G.land.id, top: p.top, low: p.low, hair: p.hair, skin: p.skin, size: p.size, seed: p.seed, v: 8, day: 0, up: 0 }; p.pal = id; hud.say(`${F()[id].name}と、連絡先を交換しました。スマホで呼べます。`, 5); sound.blip(1); again(); } }];
    },
    call(id) {
      const f = F()[id]; if (!f) return; if (pal) return hud.say('今は、ほかの人といっしょです。'); if (f.land !== G.land.id) return hud.say(`${f.name}は、${nameOfLand(f.land)}にいます。`); if (clock.hour < 6) return hud.say('こんな時間に、電話は悪いですね。'); if (P.cops.level) return hud.say('今は、それどころではありません！');
      const m = G.me; if (bring(id, f)) hud.say(`${f.name}「${pick(CALL)}」`, 4);
    },
    /** 待ち合わせの場所にいる。着いたら、いっしょに歩く */
    meet(id, x, z, n = 12) { const f = F()[id]; if (!f) return null; if (pal && pal.pal !== id) S.bye(false); const p = pal || bring(id, f); if (p && Math.hypot(p.x - x, p.z - z) > 6) { p.x = x; p.z = z; } up(id, n); return p; }, up,
    bye(t = true) { if (!pal) return; const f = F()[pal.pal]; pal.follow = null; pal.hidden = false; if (G.crowd.join) G.crowd.join(pal); pal.n = G.land.roads.nearest(pal.x, pal.z); pal.sx = pal.x > pal.n.x ? 1 : -1; pal.sz = pal.z > pal.n.z ? 1 : -1; pal.tx = pal.x; pal.tz = pal.z; pal.leg = { t: 'along', d: 0, n: pal.n, sx: pal.sx, sz: pal.sz }; if (t && f) hud.say(`${f.name}「今日はありがとう。またね！」`, 4); pal = null; P.pins(); },
    /** 店で食べたり歌ったりすると、いっしょに楽しむ */
    treat(it) { if (!pal) return; const f = F()[pal.pal]; if (!f) return; const yen = Math.round((it.yen || 0)); if (yen && P.can(yen)) { save.yen -= yen; hud.say(`${f.name}の分も、ごちそうしました。`, 3); } up(pal.pal, 5 + (it.mood || 0) * 0.25); },
    step(dt) { if (!pal) return; if (P.cops.level >= 1) { const f = F()[pal.pal]; hud.say(`${f?.name}「ちょっと、何したの！？ 帰る！」`, 4); f && (f.v = Math.max(0, f.v - 6)); return S.bye(false); } pal.hidden = G.mode === 'car' && Math.hypot(pal.x - G.me.x, pal.z - G.me.z) < 9 || (pal.hidden && G.mode !== 'walk'); if (pal.hidden) { pal.x = G.me.x; pal.z = G.me.z; } chatIn -= dt; if (chatIn < 0) { chatIn = 45 + Math.random() * 40; hud.say(`${F()[pal.pal].name}「${pick(WITH)}」`, 3.5); up(pal.pal, 3); save.mood = Math.min(100, save.mood + 3); } },
    /** 自分が友だちを殴った・撃った・はねた: 仲が悪くなって、いっしょの人は帰る */
    hurt(p) { const f = F()[p.pal]; if (!f) return; f.v = Math.max(0, f.v - 12); hud.say(`${f.name}「なんでこんな事するの…」 仲が悪くなりました。`, 4); if (pal === p) S.bye(false); },
    lost() { pal = null; },
  };
  function withPal(p, again) {
    const f = F()[p.pal]; if (!f) return []; const o = [{ t: '贈り物をする', off: !Object.keys(save.bag).some((k) => LIKE[k]), f: () => dialog.show({ who: f.name, text: 'え、何かくれるの？', near: p, close: dialog.at?.close, picks: [...Object.keys(save.bag).filter((k) => LIKE[k]).map((k) => ({ t: `${GOODS[k][0]} × ${save.bag[k]}`, f: () => { add(save, k, -1); up(p.pal, LIKE[k]); G.me.play('bow', 1.2); dialog.show({ who: f.name, text: pick(THANKS), near: p, close: dialog.at?.close, picks: [{ t: 'どういたしまして', f: again }] }); } })), { t: 'やめておく', f: again }] }) }];
    o.push(pal === p ? { t: 'ここで別れる', f: () => { dialog.close(); S.bye(); } } : { t: 'いっしょに歩こう', off: !!pal, f: () => { dialog.close(); p.talking = false; p.follow = G.me; pal = p; P.pins(); hud.say(`${f.name}「いいよ、行こう！」`, 3); } }); return o;
  } void WOMEN; return S;
}
