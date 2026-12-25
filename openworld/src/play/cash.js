// お金をばらまく（まとめ役）: 札束を持つ・金額を変える・まく・人が拾う・自分で拾いなおす・パトカーが遅れる・ヤンキーが飛びつく・配信が盛り上がる
import { createScramble } from '../life/scramble.js';
import { createCashView } from '../render/cash.js';
import { createPile } from './cash-pile.js';
import { AIR, AUTO, CALL, GAP, JAM, MEN, MOOD, REACH, STEPS, SUBS, eventOf, levelOf, nameOf, split, stepsOf } from './cash-rules.js';

const MATE = ['ちょっと、本気！？', 'もったいないよ！', 'わ、すごい…！'], pick = (a) => a[Math.floor(Math.random() * a.length)];
export function createCash(X, P) {
  const { G, save, hud, sound, scene, shower, I } = X, F = P.fight, small = X.tier.id === 'low', pile = createPile(), view = createCashView(scene), folk = createScramble({ pile, react: F.react, say: (p, t, s) => F.bub.say(p, t, s), most: small ? MEN.low : MEN.all });
  let on = false, gratis = false, cool = 0, jam = 0, told = 0, best = -1, spot = null, sweep = 0, back = 0, backT = 0, extra = 0; const us = () => G.land.base === 'us', yen = (i = save.cash) => stepsOf(us())[i], W = { ray: (...a) => G.solids.ray(...a), ground: (x, z, y) => G.solids.ground(x, z, y, 0.05) };
  const flag = () => { hud.root.dataset.cash = on ? 'on' : 'off'; };
  /** 手の場所と、まく向き */
  function hand() {
    if (G.mode === 'car') { const r = G.ride, k = us() ? 1 : -1, c = Math.cos(r.yaw), s = Math.sin(r.yaw), w = r.model.W / 2; return { x: r.x + c * w * k, y: r.y + 1.25, z: r.z - s * w * k, dx: c * k, dz: -s * k }; }
    const m = G.me, z = m.size || 1; return { x: m.x + Math.sin(m.yaw) * 0.4, y: m.y + 1.75 * z, z: m.z + Math.cos(m.yaw) * 0.4, dx: Math.sin(m.yaw), dz: Math.cos(m.yaw) };
  }
  const outside = () => !G.room && !G.seat && (G.mode === 'walk' || G.mode === 'car') && !F.out && !(P.hold > 0);
  /** y 円を飛ばす。gift = 管理者のタダの分（自分では拾えない） */
  function fly(y, gift) {
    const i = levelOf(y, us()), h = hand(), [far, wide] = REACH[i], big = i >= 3; pile.throw(split(y, us()), h, h.dx, h.dz, far, wide, W, gift); view.tint(G.land.base); shower.toss(h.x, h.y + 0.2, h.z, h.dx, h.dz, Math.round(AIR[i] * (small ? 0.45 : 1)), us() ? 0x9ab894 : 0xdcc9a0, 1.6 + i * 0.75);
    spot = { x: h.x + h.dx * far, z: h.z + h.dz * far, i: Math.max(i, spot && pile.count ? spot.i : 0) }; sweep = 0; extra = Math.max(extra, small ? Math.min(6, CALL[i][1]) : CALL[i][1]); sound.blows.bills(1 + i * 0.25); if (i >= 2) sound.show.cheer(0.05 + i * 0.025); save.stats.scatter = (save.stats.scatter || 0) + y; save.mood = Math.min(100, save.mood + MOOD[i]);
    if (told <= 0 || i > best) { P.sns.event(eventOf(i)); told = 9; best = i; } if (P.stream.on) { const n = SUBS[i] * (0.7 + Math.random() * 0.6); save.live.subs += n; P.stream.run.got += n; if (save.sns.on) save.sns.fans += Math.round(n * 0.4); }
    if (P.pals.pal && Math.random() < 0.5) F.bub.say(P.pals.pal, pick(MATE), 2.2);
    if (i >= JAM.from && jam <= 0 && P.cops.level > 0 && P.cops.jam(spot.x, spot.z, JAM.r, JAM.sec)) { jam = JAM.rest; hud.say('お札に人が集まって、パトカーが進めません！', 3); }
    const T = P.toughs.lure(spot.x, spot.z, CALL[i][0] + 6); let n = 0; for (const p of T) if (folk.join(p, spot.x, spot.z, Math.max(2, i))) n++; if (n && told > 8.9) hud.say(us() ? 'ギャングが、お札に飛びつきました！' : 'ヤンキーが、お札に飛びつきました！', 2.6); return big;
  }
  const S = {
    pile, folk, get on() { return on; }, get extra() { return extra; }, get name() { return nameOf(save.cash, us()); }, get short() { return !gratis && save.yen < yen(); }, /** 画面に出す文字 */ get text() { return `1 回 ${S.name}${gratis ? '・タダ' : ''}`; }, get free() { return gratis; },
    /** 管理者: まいても減らない。まいた分は、自分では拾えない */ gratis(v) { const was = gratis; gratis = v; if (v && !on) { P.arms.away(); S.put(true); } else if (!v && was) S.put(false); /* うっかり自分のお金をまかないように、しまう */ }, get held() { return us() ? 'cashus' : 'cash'; },
    /** 札束を手に持つ・しまう */
    put(v) { if (v === on) return; on = v; flag(); if (v) { G.people.arms.warm(S.held); view.tint(G.land.base); hud.say(`札束。「まく」で、1 回 ${S.name}をばらまきます。金額は${I.touch ? '「金額」' : ' K キー'}で変えられます。`, 4); } },
    /** 1 回の金額を変える */ more() { save.cash = (save.cash + 1) % STEPS.length; sound.blip(1); hud.say(`1 回 ${S.name}${S.short ? `（今のお金では、足りません）` : ''}`, 2); },
    /** 1 回まく */
    toss() {
      if (cool > 0 || !outside()) return; const i = save.cash, y = yen(); if (S.short) { cool = 0.8; sound.blip(0); return hud.say(`お金が足りません。1 回 ${S.name}で、今は ${P.$(save.yen)} です。`, 3); } const gift = gratis; if (!gift) save.yen -= y; cool = GAP[i]; if (G.mode === 'walk') { if (Math.hypot(I.x, I.y) < 0.2 && !G.lens) G.me.yaw = G.cam.yaw + Math.PI; G.me.act = null; G.me.play(i >= 3 ? 'fling' : 'toss', i >= 3 ? 0.9 : 0.5); P.after2(i >= 3 ? 0.36 : 0.2, () => outside() ? fly(y, gift) : gift || (save.yen += y)); } else fly(y, gift);
    },
    /** 管理者: タダでまく */ gift(y) { if (!outside()) return false; if (G.mode === 'walk') { G.me.act = null; G.me.play('fling', 0.9); } fly(y, true); return true; },
    clear() { pile.clear(); folk.clear(); spot = null; extra = 0; back = 0; }, lost() { S.clear(); S.put(false); },
    /** 車に、よけてもらう */ blocks(list) { for (const p of folk.men) list.push({ x: p.x, z: p.z, r: 0.4, vx: 0, vz: 0 }); },
    step(dt) {
      cool -= dt; jam -= dt; told -= dt; if (on && G.mode === 'car' && (I.take('hit') || (save.cash <= AUTO && I.hold.has('cash')))) S.toss(); if (G.room && pile.count) S.clear(); pile.step(dt); folk.step(dt, G.crowd.list); if (!pile.count) { spot = null; best = -1; if (extra > 0 && (extra -= dt * 1.5) < 0) extra = 0; } if (backT > 0 && (backT -= dt) <= 0 && back) { hud.say(`${P.$(back)} を拾いなおしました。`, 2.4); sound.cash(); back = 0; }
      if (spot && (sweep -= dt) < 0) { sweep = 0.35; folk.call(G.crowd.list, spot.x, spot.z, CALL[spot.i][0], spot.i); }
      if (!pile.count || G.mode !== 'walk' || F.out || !(G.me.speed > 0.4)) return; const m = G.me;   /* 立ち止まっている間は、足もとのお札を拾わない */
      for (const q of pile.pool) if (q.on && q.t > q.sec + 0.7 && Math.abs(q.y - m.y) < 1 && Math.hypot(q.x - m.x, q.z - m.z) < 0.85) { const v = pile.take(q, true); if (!q.gift) { save.yen += v; back += v; } backT = 0.7; sound.blows.bills(0.35); }
    },
    draw(see) { view.draw(pile, see); },
  }; flag(); return S;
}
