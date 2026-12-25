// ブランドの店の中: 入る・見る・さわる・試着・かごに入れる・お会計・紙袋を受け取る
import { ALWAYS } from '../world/always.js';
import { buildRoom } from '../world/home/build.js';
import { BRANDS, brandDoors } from '../world/shop/brands.js';
import { SHOPS } from '../world/shop/plans.js';
import { WOMEN } from '../life/talk.js';
import { DEV, getDev, phoneOf, specOf } from './devices.js';
import { STOCK, outfit } from './goods.js';
import { UP } from './room.js';
import { add } from './wallet.js';

const WRAP = { lux: 'お箱に入れて、リボンをおかけしました。出口まで、お持ちいたします。', tech: '箱をあけたら、すぐ使えます。データも移しておきました。', norm: 'ありがとうございます。またお越しください。', low: 'ありがとうございましたー！ またどうぞー！' };
export const hoursOf = (rank) => (rank === 'lux' ? [10.5, 20] : [10, 21.5]);
export function createStore(X, P) {
  const { G, save, dialog, hud, clock, sound } = X, R = P.rooms; let doors = [], id = '', cart = [], staff = [], guests = [], hello = false, wearing = null; const at = () => ({ x: G.me.x, z: G.me.z }), say = (text, picks) => dialog.show({ who: BRANDS[id]?.name || '', text, picks, near: at() });
  const act = (label, f) => ({ what: 'act', label, f }), sum = () => cart.reduce((a, k) => a + STOCK[k].yen, 0), mine = (k) => DEV[k] ? save.dev.have.includes(k) : STOCK[k].wear ? save.closet.includes(k) : false;
  const S = {
    get doors() { return doors; }, get id() { return id; }, get cart() { return cart; },
    /** 国が変わった時 */
    lay() { doors = brandDoors(G.land.id); },
    /** 通りから、入口の近くにいる店 */
    door(m) { return m.y < 3 ? doors.find((d) => Math.hypot(d.x - m.x, d.z - m.z) < 2.3) || null : null; },
    open(k, h = clock.hour) { if (ALWAYS.on) return true; const [a, b] = hoursOf(BRANDS[k].rank); return h >= a && h < b; },
    enter(d) {
      const B = BRANDS[d.id], [a, b] = hoursOf(B.rank), T = (h) => `${Math.floor(h)}:${h % 1 ? '30' : '00'}`; if (P.cops.level > 0) return hud.say('警察に追われている間は、店に入れません。', 3); if (P.heist.shut(d)) return hud.say(P.heist.shut(d), 3.5); if (!S.open(d.id)) return hud.say(`${d.name || B.name}は閉まっています。（${T(a)}〜${T(b)}）`, 4);
      R.from([d.x, 0.2, d.z, d.yaw]); sound.bell(); P.fade(B.en, d.name || B.name, 0.9, () => { id = d.id; const Q = { ...SHOPS[id], shop: 1 }, o = [d.x - Q.door[0], UP, d.z - Q.door[1]]; cart = []; hello = false; const man = ([kind, x, z, yaw = 0, top, low], g) => ({ kind, x: o[0] + x, y: UP, z: o[2] + z, yaw, home: yaw, clip: 'idle', t: x * 1.7 + z, fromT: 0, blend: 1, from: null, size: 1, skin: 1, top, low, hair: null, guest: g, wait: 4 + x, to: null }); staff = Q.staff.map((q) => man(q)); guests = Q.guests.map((q) => { const m = man(q.slice(0, 4), 1); G.people.kind(m.kind); return m; }); for (const s of staff) G.people.kind(s.kind); R.open(buildRoom(Q, Q.tone, o, id), { x: d.x, z: d.z, view: Q.view, lit: 1, stand: 1.75, near: S.near, people: S.people, step: S.step, leave: S.leave }); hud.say(`「${B.hi}」`, 4.5); });
    },
    run() { P.fade('', '', 0.35, () => R.back()); },
    /** 強盗: 店の人は手を上げ、お客はしゃがむ */
    panic() { for (const p of [...staff, ...guests]) { p.hold = 0; p.to = null; p.scared = 1; play(p, p.guest ? 'cower' : 'hands'); } },
    leave() { P.heist.out(); cart = []; staff = []; guests = []; G.trying = null; id = ''; },
    empty() { cart = []; }, exit() { const go = () => P.fade('', '', 0.6, () => R.back()); if (!cart.length) return go(); say('まだ、お会計がすんでいません。', [{ t: 'お会計をする', f: S.till }, { t: '棚にもどして、出る', f: () => { cart = []; go(); } }, { t: '買い物を続ける' }]); },
    near(m) {
      const h = R.data, O = h.at, Q = SHOPS[id], raid = P.heist.on; if (R.atDoor(m, 1)) return act(raid ? '外へ逃げる' : '店を出る', raid ? S.run : S.exit); if (raid) { if (raid.stage !== 'grab') return null; let q = null, e = 1.25; for (const [k, x, z] of Q.sell) { const v = Math.hypot(O[0] + x - m.x, O[2] + z - m.z); if (v < e) { e = v; q = [k, x + z]; } } return q ? P.heist.grab(...q) : null; } if (Math.hypot(O[0] + Q.till[0] - m.x, O[2] + Q.till[1] - m.z) < 1.2) return act(cart.length ? `お会計（${cart.length} 点・${P.$(sum())}）` : '店員さんと話す', cart.length ? S.till : S.ask);
      let b = null, d = 1.25; for (const [k, x, z] of Q.sell) { const v = Math.hypot(O[0] + x - m.x, O[2] + z - m.z); if (v < d) { d = v; b = k; } } if (b) return act(`${STOCK[b].n}を見る`, () => S.look(b)); return staff.some((s) => Math.hypot(s.x - m.x, s.z - m.z) < 1.5) ? act('店員さんと話す', S.ask) : null;
    },
    /** 商品を見る */
    look(k) {
      const g = STOCK[k], own = mine(k), into = () => { cart.push(k); sound.blip(1); G.trying = null; dialog.close(); hud.say(`かごに入れました。（${cart.length} 点・${P.$(sum())}）お会計は、レジでどうぞ。`, 3.5); }, put = { t: own ? 'もう持っています' : `買う（かごに入れる）`, note: P.$(g.yen), off: own || (!!(DEV[k] || g.wear) && cart.includes(k)), f: into };
      if (DEV[k]) return say(`${g.n}　${P.$(g.yen)}\n${DEV[k].text}\n${specOf(k)}`, [{ t: 'さわってみる', f: () => S.touch(k, put) }, put, { t: 'やめる' }]); say(`${g.n}　${P.$(g.yen)}\n${g.text}`, [...(g.wear ? [{ t: '試着する', f: () => S.wear(k, put) }] : [{ t: '手に取ってみる', f: () => { G.me.play('phone', 2.5); say(TOUCH[Math.floor(Math.random() * TOUCH.length)], [put, { t: 'やめる' }]); } }]), put, { t: 'やめる' }]);
    },
    touch(k, put) { G.me.play('phone', 3); const d = DEV[k], now = phoneOf(save); say(d.type === 'phone' ? (d.cam > now.cam ? `今の電話より、写真がずっときれいです。電池は ${d.batt} 時間もちます。（今のは ${now.batt} 時間）` : `今の電話と、写真のきれいさは${d.cam === now.cam ? '同じくらい' : '負けています'}。電池は ${d.batt} 時間です。`) : d.type === 'pad' ? 'ペンで線をひくと、紙のように書けました。' : `動画の書き出しが、${[0, 9, 7, 5, 3, 1][d.speed]} 分で終わりました。`, [put, { t: 'ほかの物を見る' }]); },
    /** 試着: 本当に着て、正面から見る */
    async wear(k, put) { const [who, top, low] = outfit(k, WOMEN.has(save.who)); say('試着室へどうぞ…', [{ t: 'やめる' }]); await G.people.kind(who); if (!id) return; wearing = G.cam.first; G.trying = { who, top, low, hair: save.wear.hair }; G.cam.first = false; G.cam.yaw = G.me.yaw; G.cam.pitch = -0.08; const off = () => { G.trying = null; G.cam.first = wearing; G.cam.snap(); }; G.cam.snap(); dialog.show({ who: BRANDS[id].name, text: 'よくお似合いです。', picks: [{ ...put, f: () => { put.f(); off(); } }, { t: '元の服にもどす' }], near: at(), close: off, aside: 1 }); },
    till() {
      const B = BRANDS[id], all = sum(); if (!cart.length) return S.ask(); say(`${cart.map((k) => STOCK[k].n).join('、')}\n合わせて ${P.$(all)} です。`, [{ t: '払う', note: P.$(all), off: save.yen < all, f: () => {
        if (!P.pay(all)) return; for (const k of cart) S.take(k); const n = cart.length; cart = []; save.stats.shop = (save.stats.shop || 0) + n; save.bags = [...save.bags.filter((q) => q !== B.n), B.n].slice(-2); const s = staff[0]; if (s) { s.clip = 'bow'; s.t = 0; s.hold = 2.4; } save.mood = Math.min(100, save.mood + (B.rank === 'lux' ? 24 : 10)); P.bought?.(id, n); P.sns.event('buy', { b: STOCK[id]?.n || '' }); say(WRAP[B.rank], [{ t: '紙袋を受け取る' }]);
      } }, { t: '最後の 1 つを、もどす', f: () => { cart.pop(); if (cart.length) S.till(); } }, { t: '買い物を続ける' }]);
    },
    /** 買った物を、自分の物にする */
    take(k) { const g = STOCK[k]; if (DEV[k]) getDev(save, k); else if (g.wear) { if (!save.closet.includes(k)) save.closet.push(k); } else { add(save, k); if (g.bag) save.hand = k; } },
    ask() { const L = SHOPS[id].sell.map((q) => q[0]).filter((k) => !mine(k)), k = L[Math.floor(Math.random() * L.length)]; say(k ? `おすすめは、「${STOCK[k].n}」です。${DEV[k]?.text || STOCK[k].text}` : 'いつも、ありがとうございます。', [...(cart.length ? [{ t: 'お会計をする', f: S.till }] : []), { t: '強盗をする', f: () => { const d = doors.find((q) => q.id === id); P.heist.ask('lux', { kind: id, x: d.x, z: d.z }, BRANDS[id].name); } }, { t: 'ありがとう' }]); },
    /** 家に着いた時: 紙袋を片づける */
    putAway() { const n = save.bags.length; save.bags = []; return n; },
    step(dt) {
      const m = G.me, SO = G.solids, turn = (p, a) => { let d = a - p.yaw; d -= Math.round(d / 6.28319) * 6.28319; p.yaw += d * Math.min(1, dt * 4); };
      for (const p of [...staff, ...guests]) { p.t += dt; if (p.blend < 1) p.blend = Math.min(1, p.blend + dt * 4); if (p.scared) { turn(p, Math.atan2(m.x - p.x, m.z - p.z)); continue; } if (p.hold > 0) { p.hold -= dt; if (p.hold <= 0) play(p, 'idle'); continue; } const d = Math.hypot(m.x - p.x, m.z - p.z); if (!p.guest) { turn(p, d < 4 ? Math.atan2(m.x - p.x, m.z - p.z) : p.home); continue; }
        if (p.to) { const a = Math.atan2(p.to[0] - p.x, p.to[1] - p.z), q = Math.hypot(p.to[0] - p.x, p.to[1] - p.z); turn(p, a); if (d < 0.9) { play(p, 'idle'); continue; } play(p, 'walk'); p.x += Math.sin(p.yaw) * dt * 0.8; p.z += Math.cos(p.yaw) * dt * 0.8; SO.push(p, 0.25, UP + 0.4, UP + 1.6); if (q < 0.4 || (p.late -= dt) < 0) { p.to = null; p.wait = 5 + Math.random() * 9; play(p, Math.random() < 0.3 ? 'phone' : 'idle2'); } }
        else if ((p.wait -= dt) < 0) { p.wait = 3; const O = R.data.at, [, x, z] = SHOPS[id].sell[Math.floor(Math.random() * SHOPS[id].sell.length)], X1 = O[0] + x, Z1 = O[2] + z + 0.3; if (Math.hypot(X1 - p.x, Z1 - p.z) > 1 && SO.ray(p.x, UP + 0.6, p.z, X1, UP + 0.6, Z1, 0.2) >= 1) { p.to = [X1, Z1]; p.late = 12; } } }
      if (!hello && staff[0]) { hello = true; const s = staff.reduce((a, b) => (Math.hypot(a.x - m.x, a.z - m.z) < Math.hypot(b.x - m.x, b.z - m.z) ? a : b)); s.clip = 'bow'; s.t = 0; s.hold = 2.2; }
    },
    people(people, D) { for (const p of staff) people.add(p, D(p), p.from); for (const p of guests) people.add(p, D(p), p.from); },
  }, play = (p, clip) => { if (p.clip === clip) return; p.from = p.clip; p.fromT = p.t; p.blend = 0; p.clip = clip; p.t = 0; }, TOUCH = ['ずっしりと、いい手ざわりです。', '光にかざすと、表情が変わります。', '細かい所まで、ていねいに作られています。', '思ったより軽くて、なじみます。'];
  return S;
}
