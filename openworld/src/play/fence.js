// 盗難商: 夜の路地に立ち、盗品と盗んだ車を買う。道具も売る。場所とほしい物は、毎晩変わる
import { CLUBS, GUNS } from './arms.js';
import { STOCK } from './goods.js';
import { TOOLS, carPrice, catOf, fenceAt, fenceOpen, hotCount, hotPrice, nightOf, wantOf } from './heist-rules.js';
import { CHUNK_D, CHUNK_W } from '../world/jp/grid.js';

const NONE = new Float32Array(0), DARK = [0.012, 0.012, 0.016], LOW = [0.02, 0.02, 0.026];
export function createFence(X, P) {
  const { G, save, hud, dialog, clock, sound, gauge } = X, H = () => save.heist, act = (label, f) => ({ what: 'act', label, f }); const lamp = new Float32Array([0, 0, 1, 0.72, 0.4, 7]); let at = null, key = '', nego = 1, tried = false; const man = { kind: 'jacket', x: 0, y: 0.14, z: 0, yaw: 0, clip: 'idle2', t: 0, fromT: 0, blend: 1, from: null, size: 1.02, skin: 1, top: DARK, low: LOW, hair: DARK, mask: 0 };
  const night = () => nightOf(clock.day, clock.hour), say = (text, picks) => dialog.show({ who: '盗難商', text, picks, near: { x: G.me.x, z: G.me.z } }), bye = { t: '離れる' };
  const cars = () => G.rides.filter((r) => !r.owned && !r.rent && r !== G.ride && Math.hypot(r.x - man.x, r.z - man.z) < 32);
  const S = {
    get spot() { return at && H().met ? { x: at.x, z: at.z } : null; }, get man() { return man; }, /** 足元の灯り（灯りの地図に重ねる） */ get lamp() { return at ? lamp : NONE; },
    /** 初めて盗んだ後に、連絡が来る */
    meet() { const h = H(); if (h.met) return; h.met = 1; key = ''; hud.say('知らない番号から: 「いい腕だ。夜 8 時を過ぎたら、地図の『盗』の所へ来い」', 7); sound.blip(1); },
    lay() { key = ''; at = null; }, near(m) { return at && !G.room && m.y < 3 && Math.hypot(man.x - m.x, man.z - m.z) < 2.6 ? act('盗難商と話す', S.open) : null; },
    open() {
      const h = H(); if (!h.met) { h.met = 1; P.pins(); } if (P.cops.level > 0) return say('「警察を連れてくるな！ まいてから来い」', [bye]); const n = night(); if (h.night !== n) { h.night = n; h.cars = 0; }
      const c = cars(); say(`「いい物はあるか？ 今夜は『${wantOf(n)}』なら高く買う」`, [{ t: '盗品を売る', note: hotCount(h) + ' 点', off: !hotCount(h), f: S.sell }, { t: '盗んだ車を売る', note: c.length ? c.length + ' 台' : '近くに無い', off: !c.length, f: S.garage }, { t: '道具を買う', f: S.tools }, { t: tried ? '値段の交渉（今夜はもう終わり）' : '値段の交渉をする', off: tried, f: S.haggle }, bye]);
    },
    sell() {
      const h = H(), L = Object.keys(h.hot), n = night(), all = L.reduce((a, k) => a + hotPrice(k, h.deals, n, nego) * h.hot[k], 0); if (!L.length) return S.open(); const out = (ids) => { let v = 0; for (const k of ids) { v += hotPrice(k, h.deals, n, nego) * h.hot[k]; h.deals += h.hot[k]; delete h.hot[k]; } P.earn(v, '盗品'); S.sell(); };
      say('「見せてみろ」', [...(L.length > 1 ? [{ t: '全部売る', note: P.$(all), f: () => out(L) }] : []), ...L.map((k) => ({ t: `${STOCK[k]?.n || k}${h.hot[k] > 1 ? ' × ' + h.hot[k] : ''}${catOf(k) === wantOf(n) ? '（ほしい物）' : ''}`, note: P.$(hotPrice(k, h.deals, n, nego) * h.hot[k]), f: () => out([k]) })), { t: '戻る', f: S.open }]);
    },
    garage() { const h = H(), n = night(), L = cars(); if (h.cars >= 3) return say('「今夜は、もう置く場所がない。また明日だ」', [{ t: '戻る', f: S.open }, bye]); say('「ナンバーは、こっちで替えておく」', [...L.slice(0, 5).map((r) => ({ t: r.model.name, note: P.$(carPrice(r.kind, h.deals, n, nego)), f: () => { G.rides.splice(G.rides.indexOf(r), 1); h.cars++; h.deals++; P.earn(carPrice(r.kind, h.deals - 1, n, nego), r.model.name); if (cars().length) S.garage(); else S.open(); } })), { t: '戻る', f: S.open }]); },
    tools() { const h = H(); say('「足がつかない物ばかりだ」', [...TOOLS.map(([k, name, yen, text]) => ({ t: `${name}　${text}`, note: h[k] ? '持っている' : P.$(yen), off: !!h[k] || save.yen < yen, f: () => { if (P.pay(yen)) { h[k] = 1; S.tools(); } } })), { t: '武器を見せてもらう', f: () => P.arms.shop('盗難商', [...CLUBS, ...GUNS], S.tools, '「音がする物は、使う場所を選べよ」') }, { t: '戻る', f: S.open }]); },
    haggle() { dialog.close(); tried = true; gauge.start({ title: '値段の交渉', times: 3, wide: 0.24, speed: 0.95, beat: (k) => sound.blip(k ? 1 : 0), done: (n) => { nego = [0.92, 1, 1.08, 1.16][n]; say(['「足元を見るな。安くするぞ」', '「まあ、いつもの値段だ」', '「口がうまいな。少し上げてやる」', '「負けたよ。今夜だけ、高く買おう」'][n], [{ t: '話を続ける', f: S.open }, bye]); } }); },
    step(dt) { const k = `${G.land.id}:${night()}:${fenceOpen(clock.hour) ? 1 : 0}:${H().met}`; if (k !== key) { const n = key.split(':')[1] !== String(night()); key = k; if (n) { nego = 1; tried = false; } at = fenceOpen(clock.hour) ? fenceAt(G.land, night()) : null; if (at) { man.x = at.x; man.z = at.z; man.yaw = at.yaw; man.set = 0; lamp[0] = at.x + Math.sin(at.yaw) * 1.2; lamp[1] = at.z + Math.cos(at.yaw) * 1.2; } P.pins(); } if (!at) return; if (!man.set && G.loaded.has(Math.floor(at.x / CHUNK_W) + ',' + Math.floor(at.z / CHUNK_D))) { man.set = 1; G.solids.push(man, 0.45, 0.6, 1.7); }   // 街ができたら、木や自販機をよける
      man.t += dt; const m = G.me, d = Math.hypot(m.x - man.x, m.z - man.z); if (d < 9) { let a = Math.atan2(m.x - man.x, m.z - man.z) - man.yaw; a -= Math.round(a / 6.28319) * 6.28319; man.yaw += a * Math.min(1, dt * 4); } const c = dialog.open && d < 4 ? 'listen' : 'idle2'; if (c !== man.clip) { man.from = man.clip; man.fromT = man.t; man.blend = 0; man.clip = c; } if (man.blend < 1) man.blend = Math.min(1, man.blend + dt * 4); },
    people(people, D) { if (at && !G.room) { const d = D(man); if (d < 160) people.add(man, d, man.from); } },
  }; return S;
}
