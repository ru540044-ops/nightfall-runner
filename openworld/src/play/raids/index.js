// 強盗のまとめ役: 11 種の決まり（時間・道具・休み）・下見・仲間・場所・街に置く物。中身は 1 つ 1 ファイル
import { TOYS_RAID } from '../../world/raid/parts.js';
import { BRANDS } from '../../world/shop/brands.js';
import { TOOLS } from '../heist-rules.js';
import { createAtm } from './atm.js';
import { createCargo } from './cargo.js';
import { createBurglary } from './home.js';
import { createMuseum } from './museum.js';
import { createNight } from './night.js';
import { createSneak } from './room.js';
import { CREW, RAIDS, REST, edge, hoursText, openAt } from './table.js';
import { createVan } from './van.js';

const TOOL = Object.fromEntries(TOOLS.map(([k, n]) => [k, n])), LANDS = { jp: '日本', us: 'アメリカ' }, HERE = new Set(['shop', 'lux', 'sneak', 'day', 'bank']);   // HERE = 本物の街でもできる強盗
export function createRaids(X, P) {
  const { G, save, hud, dialog, clock, sound, gear } = X, H = () => save.heist, plan = () => H().plan; let cur = null, aim = null; gear.use(TOYS_RAID);
  const R = {
    get now() { return cur?.id || ''; }, get aim() { return aim; },
    /** 下見・仲間・道具のきき目。始めた時の物を、終わるまで使う */
    edge: (id) => (cur?.id === id ? cur.e : edge(plan(), id, H())), use(id) { if (cur?.id === id) return; cur = { id, e: edge(plan(), id, H()) }; plan().now = id; },
    /** 盗んだ: 次にできる日と、下見の片づけ */
    done(id) { if (REST[id]) H().rest[id] = clock.day + REST[id]; const p = plan(); p.did[id] = (p.did[id] || 0) + 1; delete p.scout[id]; if (aim?.id === id) aim = null; P.pins(); },
    /** 何も盗まずに出た */ undo() { cur = null; plan().now = ''; },
    /** 逃げ切った・つかまった: 仲間は、1 回の仕事で帰る */
    over(caught) { const p = plan(); if (caught) R.cargo.lose(''); if (!p.now) return; p.now = ''; cur = null; if (p.crew.length) { hud.say(caught ? '仲間は、先に逃げました。' : `${p.crew.map((k) => CREW[k].n).join('・')}「いい仕事だった。またな」`, 4); p.crew = []; } },
    rest: (id) => Math.max(0, (H().rest[id] || 0) - clock.day),
    /** できない理由。chase = 追われていてもよい */
    no(id, chase = false) { const Q = RAIDS[id]; if (G.land.real && !HERE.has(id)) return `${G.land.name}では、まだできません。`; if (Q.land && Q.land !== G.land.id) return `${LANDS[Q.land]}でだけ、できます。`; if (!chase && P.cops.level > 0) return '警察がいる間は、無理です。'; if (R.rest(id)) return `警戒がきびしくなっています。あと ${R.rest(id)} 日待ちましょう。`; if (!openAt(id, clock.hour)) return `今はできません。（${hoursText(id)}）`; const t = Q.need.filter((k) => !H()[k]); return t.length ? `「${t.map((k) => TOOL[k]).join('」「')}」が必要です。夜、盗難商から買えます。` : ''; },
    confirm(who, text, f) { dialog.show({ who, text: `${text}\nつかまると、盗んだ物は全部取り上げられます。`, near: { x: G.me.x, z: G.me.z }, picks: [{ t: 'やる', f: () => { dialog.close(); f(); } }, { t: 'やめる' }] }); },
    hire(k) { const p = plan(), C = CREW[k]; if (p.crew.includes(k) || !P.pay(C.yen)) return; p.crew.push(k); hud.say(`${C.n}「まかせろ。次の仕事で、力になる」`, 4); },
    /** 運転手のジン: 逃げる時に、速い車を用意する */
    ride() { if (!cur?.e.car || cur.car || G.room) return; cur.car = 1; P.after2(0.2, () => { if (G.mode !== 'walk') return; const r = P.cars.spawn(G.land.id === 'us' ? 'muscle' : 'drift', 0x15171a); r.owned = false; r.lent = 1; hud.say('ジン「車は、すぐそこだ。乗れ！」', 4); }); },
    /** 仕事の場所 { x, z, name }。決まった場所がない時は null */
    place(id) {
      const m = G.me, near = (L) => L.reduce((a, b) => (!a || Math.hypot(b.x - m.x, b.z - m.z) < Math.hypot(a.x - m.x, a.z - m.z) ? b : a), null), at = (q, name) => (q ? { x: q.x, z: q.z, name } : null);
      if (id === 'atm') return at(near(R.atm.spots), 'ATM'); if (id === 'home') return at(near(R.home.spots), '留守の豪邸'); if (id === 'cargo') return at(R.cargo.at, '港のトラック'); if (id === 'museum') return at(R.museum.doors.back, '美術館の裏口'); if (id === 'van') return at(R.van.car, '現金輸送車'); if (id === 'lux' || id === 'sneak') { const d = near(P.store.doors.filter((q) => BRANDS[q.id].rank === 'lux')); return at(d, d && (d.name || BRANDS[d.id].name)); } if (id === 'vault' && G.land.id === 'us') return { x: 2848, z: 56, name: 'カジノ街' }; return null;
    },
    /** 下見に行く: 着いたら、きき目がつく */
    go(id, look) { const q = R.place(id); if (!q) return; aim = look ? { id, x: q.x, z: q.z } : null; P.mark(id === 'van' ? q : { x: q.x, z: q.z }, q.name); if (look) hud.say('近くまで行くと、下見ができます。', 3.5); },
    scouted(id) { const p = plan(); if (p.scout[id]) return; p.scout[id] = 1; sound.blip(1); hud.say('下見をしました。次の仕事が、少しやりやすくなります。', 4); }, tool: (k) => TOOL[k],
    lay() { aim = null; for (const k of ['atm', 'van', 'cargo', 'home']) R[k].lay(); },
    near(m) { return m.y > 4 ? null : R.museum.near(m) || R.night.door(m) || R.home.near(m) || R.cargo.near(m) || R.van.near(m) || R.atm.near(m); },
    /** 地図の印: 美術館と、下見をした豪邸 */
    pins() { const f = R.museum.doors.front, L = [{ x: f.x, z: f.z, mark: '美', color: '#e6d9a8' }]; if (plan().scout.home && !R.rest('home')) for (const q of R.home.spots) L.push({ x: q.x, z: q.z, mark: '留', color: '#b79aff' }); return L; },
    step(dt) {
      R.van.step(dt); R.cargo.step(dt); if (cur?.e.car && P.cops.level >= 1 && P.cops.calm > 0.6 && !cur.fade) { cur.fade = 1; P.cops.fade(6); } if (aim) { const q = aim.id === 'van' ? R.van.car : aim; if (q && Math.hypot(q.x - G.me.x, q.z - G.me.z) < (aim.id === 'van' ? 26 : 15)) { const id = aim.id; aim = null; if (P.marked) P.unmark(); R.scouted(id); P.pins(); } }
      if (G.room) return; gear.begin(); R.atm.draw(G.me); R.cargo.toys(); P.civic.toys(); P.local.toys(); gear.end();
    },
    draw(cars, D, see) { if (!G.room) R.cargo.draw(cars, D, see); }, people(people, D) { R.van.people(people, D); },
  };
  R.sneak = createSneak(X, P); R.atm = createAtm(X, P); R.van = createVan(X, P); R.cargo = createCargo(X, P); R.home = createBurglary(X, P); R.night = createNight(X, P); R.museum = createMuseum(X, P); return R;
}
