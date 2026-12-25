// 美術館: 昼は絵と宝物を見る（下見にもなる）。夜は裏口から入って、見回りと光の線をさけて盗む
import { RELIC_Y } from '../../world/raid/parts.js';
import { MUSE, withLasers } from '../../world/raid/plans.js';
import { MUSEUM, museumDoors } from '../../world/raid/sites.js';
import { UP } from '../room.js';
import { RELICS } from './relics.js';

const ENTRY = 1200, act = (label, f) => ({ what: 'act', label, f });
export function createMuseum(X, P) {
  const { G, save, hud, dialog, clock, gear } = X; let folk = [], saw = new Set(), D = null, land = ''; const doors = () => { if (land !== G.land.id) { land = G.land.id; D = museumDoors(land); } return D; };
  const S = {
    get doors() { return doors(); }, name: () => MUSEUM[G.land.id]?.name || '美術館',
    near(m) {
      if (m.y > 3 || G.land.real) return null; const { front: f, back: b } = doors(), d = (q) => Math.hypot(q.x - m.x, q.z - m.z); if (d(f) < 2.6) return act(`${S.name()}に入る`, S.day); if (d(b) < 1.9) return act('美術館の裏口を開ける', S.night); return null;
    },
    day() {
      if (P.cops.level > 0) return hud.say('警察に追われている間は、入れません。', 3); if (P.raids.rest('museum')) return hud.say('盗難の調べのため、しばらく休館です。', 4); if (clock.hour < 9 || clock.hour >= 18) return hud.say(`${S.name()}は閉まっています。（9:00〜18:00）`, 4);
      dialog.show({ who: S.name(), text: `大人 1 枚 ${P.$(ENTRY)}です。8 枚の絵と、4 つの宝物があります。`, near: { x: G.me.x, z: G.me.z }, picks: [{ t: '入る', note: P.$(ENTRY), off: save.yen < ENTRY, f: () => { if (!P.pay(ENTRY)) return; dialog.close(); S.visit(); } }, { t: 'やめる' }] });
    },
    visit() {
      const f = doors().front; saw = new Set(); P.raids.sneak.open({ kind: 'museum', calm: 1, name: S.name(), sub: 'MUSEUM OF ART', plan: MUSE, at: f, yaw: f.yaw, lit: 1, hi: '「ごゆっくり、ご覧ください」', step: S.step, near: S.look, people: (people, D) => { for (const p of folk) people.add(p, D(p), p.from); }, left: () => { folk = []; } });
      const O = [f.x - MUSE.door[0], UP, f.z - MUSE.door[1]]; folk = [...MUSE.staff, ...MUSE.guests].map(([kind, x, z, yaw, top, low], i) => { G.people.kind(kind); return { kind, x: O[0] + x, y: UP, z: O[2] + z, yaw, clip: i < MUSE.staff.length ? 'idle' : 'idle2', from: null, t: x + z, fromT: 0, blend: 1, size: 1, skin: 1, top, low, hair: null, cap: i === 1 ? 1 : 0 }; }); P.raids.scouted('museum');
    },
    look(m) { const q = P.raids.sneak.pick(m, MUSE.sell, 1.5); if (!q) return null; const R = RELICS[q[0]]; return act(`${R.n}を見る`, () => { if (!saw.has(q[0])) { saw.add(q[0]); save.mood = Math.min(100, save.mood + 3); if (saw.size === 12) hud.say('全部の作品を見ました。いい一日です。', 4); } dialog.show({ who: R.n, text: `${R.by}\n${R.text}`, near: { x: G.me.x, z: G.me.z }, picks: [{ t: 'じっくり見た' }] }); }); },
    night() {
      const no = P.raids.no('museum'); if (no) return hud.say(clock.hour >= 9 && clock.hour < 18 ? '裏口には、かぎがかかっています。入口は、正面です。' : no, 4); const b = doors().back; P.raids.confirm(S.name(), '見回りが 2 人います。灯りに入ると見つかります。赤い光の線にも、気をつけてください。', () => P.raids.sneak.open({ kind: 'museum', name: S.name(), sub: '夜', plan: withLasers(MUSE, MUSE.lasers), at: b, yaw: b.yaw, lit: 0.3, lasers: MUSE.lasers, guards: MUSE.guards, hi: '見回りの灯りをさけて、絵を外しましょう。', step: S.step, near: (m) => { const K = P.raids.sneak, q = K.pick(m, MUSE.sell.filter((s) => !K.gone(s[0])), 1.5); return q ? P.heist.grab(q[0], '', q[0][0] === 'y' ? 'そっと、額から外す' : 'ガラスを切る', () => K.hide(q[0])) : null; } }));
    },
    /** 宝物は、動く小物として置く（盗むと消える） */
    step(dt, O) { for (const p of folk) p.t += dt; for (const [k, x, z] of MUSE.relics) if (!P.raids.sneak.gone(k)) gear.put('rel' + k, k, O[0] + x, UP + RELIC_Y, O[2] + z, 0, 0); },
  }; return S;
}
