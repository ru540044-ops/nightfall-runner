// 悪い事と警察: 見られたら通報 → 追いかけっこ → 逃げ切る・つかまる
import { createPolice, fine } from '../life/police.js';
import { CIVIC } from '../world/civic/sites.js';
import { half } from './civic-rules.js';
import { spotAround } from './spots.js';

const NAVY = [0.012, 0.022, 0.06], DARK = [0.01, 0.014, 0.03];
export function createCrime(X, P) {
  const { G, save, hud, sound, veil, clock } = X; let C = null, was = 0, told = 0; const S = {
    go() { C = createPolice(G.land, G.solids, { max: X.tier.id === 'low' ? 3 : 5 }); was = 0; }, get level() { return C ? C.level || (C.coming ? 0.5 : 0) : 0; }, get calm() { return C?.calm || 0; }, get units() { return C ? C.units : []; }, clear() { C?.clear(); }, jam: (x, z, r, sec) => C?.jam(x, z, r, sec) || 0, report(n, sec) { C?.report(n, sec); }, fade(sec) { C?.fade(sec); }, bust: (n) => bust(n), /** 交番で自首する */ turnIn: (d) => bust(C?.level || 1, d),
    /** 見ていた人がいるか（近くに人か車がいれば、見られる） */
    seen: (x, z, r = 26) => !G.hid && (G.crowd.list.some((p) => !p.follow && Math.hypot(p.x - x, p.z - z) < r) || G.traffic.cars.some((c) => Math.hypot(c.x - x, c.z - z) < r)),
    steal(kind) { if (kind === 'traffic' || S.seen(G.me.x, G.me.z)) { hud.say(kind === 'traffic' ? '「どろぼう！ 警察を呼んで！」' : 'だれかに見られました。通報されたようです。', 4); C.report(1, 5); } else hud.say('だれにも見られていないようです…。', 3); save.stats.crime = (save.stats.crime || 0) + 1; if (C && !C.level && !C.coming) P.fence.meet(); },
    hurt(v) { if (v > 3.5) { hud.say('人にぶつかりました！ 救急車が呼ばれました。', 3.5); C.report(v > 12 ? 2 : 1, 3); } }, crash(c) { if (c?.police) C.report(1, 0.2); },
    step(dt) {
      const m = G.me, r = G.ride; if (G.mode === 'fly' || !C) return; const e = C.step(dt, { x: m.x, y: m.y, z: m.z, v: S.free ? 9 : r ? Math.hypot(r.vx, r.vz) : m.speed || 0, car: !!r, inside: P.heist.inside, hid: G.hid }); if (e === 'chase') { P.sns.event('chase'); hud.say('パトカーが来ます！ 見えない所まで逃げましょう。', 4.5); sound.blip(0); } else if (e === 'lost') { hud.say('逃げ切りました。もう大丈夫です。', 4); sound.blip(1); if (r) r.hot = false; P.heist.safe(); } else if (e === 'busted') bust(C.last || 1);
      if (C.level && C.level > was && was) hud.say(`手配レベルが ${C.level} に上がりました！`, 3); was = C.level; told -= dt; if (C.grab > 0.4 && told < 0) { told = 6; hud.say('「止まりなさい！ 警察です！」', 2); } hud.wanted(C.level, C.calm > 1.5); let d = 1e9; for (const u of C.units) if (C.level) d = Math.min(d, Math.hypot(u.x - m.x, u.z - m.z)); S.near = d;
    },
    draw(cars, people, D, see) { if (!C) return; const us = G.land.base === 'us'; for (const u of C.units) { if (see(u.x, u.z, 12)) cars.add({ kind: us ? 'cruiser' : 'police', x: u.x, y: u.y + 0.02, z: u.z, yaw: u.yaw, color: G.land.paint[us ? 'cruiser' : 'police'] ?? 0xf4f4f4, roll: u.roll, steer: u.steer, brake: u.brake, lights: 1, turn: C.level ? 2 : 0 }, D(u)); } },
    people(people, D) { if (!C) return; for (const u of C.units) if (u.man) people.add({ kind: 'suit', x: u.man.x, y: u.man.y, z: u.man.z, yaw: u.man.yaw, clip: u.man.clip, t: u.man.t, fromT: 0, blend: 1, top: NAVY, low: DARK, hair: null, cap: 1, blood: u.man.blood || 0, seed: 0.3 }, D(u.man)); }, near: 1e9, /** 管理者: つかまらない */ free: false,
  };
  function bust(n, own = null) {
    const took = P.heist.caught(), f = own ? half(fine(n, save.yen)) : fine(n, save.yen), d = own || P.civic.near1('koban', G.me.x, G.me.z); C.clear(); const hot = G.ride && !G.ride.owned; P.work.quit('仕事は、とりやめになりました。'); X.dialog.close(); X.gauge.stop(); P.basket.stop(); P.fight.reset(); P.stream.stop('警察につかまって、配信が切れました。'); veil.set(true, own ? '自首しました' : 'つかまりました', `罰金 ${P.$(f)} を払いました。${took ? `\n${took}は、取り上げられました。` : '反省しました。'}`); G.mode === 'car' && G.exit(); if (hot) G.rides = G.rides.filter((r) => r.owned); P.hold = 3.4; P.after = () => { save.yen -= f; if (G.room) P.rooms.drop(); clock.pass(took ? 9 : 3); const s = d || spotAround(G.land, Math.random, G.me.x, G.me.z, 120, 260); G.place([s.x, 0.2, s.z, s.yaw || 0]); veil.set(false); hud.say(`${d ? CIVIC[d.id].name : '警察署'}から出てきました。盗んだ物は、持ち主に返されました。`, 5); };
  }
  return S;
}
