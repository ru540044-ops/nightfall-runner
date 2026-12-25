// 早い移動: 電車（駅から駅へ・乗っている時にとばす）とタクシー。地図の印を押した時の選び方も、ここで決める
import { CARS, GAP } from '../life/rail.js';
import { spotAt } from './spots.js';
import { WALK, ahead, byRail, nearStop, skip, stopsOf, taxi, trip, walkMin } from './transit-rules.js';

const MID = ((CARS - 1) / 2) * GAP, far = (m) => (m < 995 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1) + ' km');
export function createTransit(X, P) {
  const { G, save, clock, veil, hud, dialog, sound } = X, $ = P.$, free = () => G.mode === 'walk' && !G.room && P.cops.level < 1 && !(P.hold > 0);
  /** 画面を暗くして着く。at = [x, 高さ, z, 向き] */
  const travel = (title, sub, min, at, said) => { dialog.close(); if (P.work.job) P.work.quit(); veil.set(true, title, sub); P.hold = 2.6; P.after = () => { clock.pass(min / 60); G.place(at); P.wait = 1; if (said) P.after2(1.6, () => hud.say(said, 4)); }; sound.blip(1); };
  /** 駅 b のホームの上 */
  const platform = (b) => { if (G.rail.real) { const q = P.station.arrive(b.name, b.x, b.z); if (q) return q.at; const s = spotAt(G.land, b.x, b.z); return [s.x, 0.2, s.z, 0]; } let q = null; for (const t of G.rail.trains) for (const s of t.stops) if (s.name === b.name) q = s; return q && (q.along ? [b.x, 7.4, b.z + 7.4, 0] : [b.x + 7.4, 7.4, b.z, 0]); };
  const T = {
    WALK, trip, stops: () => (G.rail ? stopsOf(G.land) : []),
    cab(s, d, name) { const c = taxi(d); if (!free() || !P.pay(c.fare)) return; travel('タクシー', `${name}まで`, c.min, [s.x, 0.2, s.z, 0]); },
    rail(b, c) { const at = platform(b); if (!at || !free() || !P.pay(c.fare)) return; travel('電車', `${c.a.name} → ${b.name}`, c.min, at, `${b.name}に着きました。`); },
    /** スマホの画面: 移動 */
    page(phone, page) {
      const m = G.me, close = () => phone.toggle(false), ok = free(), S = T.stops(), why = G.mode !== 'walk' ? '車から降りると使えます。' : G.room ? '外に出ると使えます。' : P.cops.level > 0 ? '警察に追われている間は、使えません。' : 'タクシーは、選ぶとすぐに着きます。';
      const M = P.marked, L = [...(M ? [{ name: `地図の印（${M.name}）`, x: M.x, z: M.z, top: 2 }] : []), ...P.home.spots.map((q) => ({ name: q.o.name, x: q.x, z: q.z, top: 1 })), ...G.land.areas.filter((a) => a.name && (a.x1 - a.x0) * (a.z1 - a.z0) > 9000 && !/洋|川|湾/.test(a.name)).map((a) => ({ name: a.name, x: (a.x0 + a.x1) / 2, z: (a.z0 + a.z1) / 2, top: 0 }))].map((a) => { const s = a.top === 2 ? a : spotAt(G.land, a.x, a.z); return { ...a, s, d: Math.hypot(s.x - m.x, s.z - m.z) }; }).sort((a, b) => b.top - a.top || a.d - b.d);
      return { title: '移動', text: why, rows: [...(S.length ? [{ t: '電車で行く', sub: `いちばん近い駅: ${nearStop(S, m).s.name}（${far(nearStop(S, m).d)}）`, f: page(() => T.trains(close)) }] : []), ...L.map((a) => { const c = taxi(a.d); return { t: a.name, sub: `タクシー・${far(a.d)}`, note: $(c.fare), off: !ok || save.yen < c.fare || a.d < 120, f: () => { close(); T.cab(a.s, a.d, a.name); } }; })] };
    },
    /** スマホの画面: 電車 */
    trains(close) {
      const m = G.me, S = T.stops(), n = nearStop(S, m), near = n.d <= WALK, ok = free() && near;
      return { title: '電車', text: near ? `「${n.s.name}」から乗ります（駅まで歩いて ${walkMin(n.d)} 分）。` : `駅が遠すぎます（${far(n.d)}）。駅の近くまで行くと、乗れます。`, rows: [{ t: `「${n.s.name}」まで道案内`, note: '道案内', f: () => { close(); P.mark(spotAt(G.land, n.s.x, n.s.z), n.s.name); } }, ...S.filter((q) => q !== n.s).map((q) => { const c = trip(n.s, q), min = c.min + walkMin(n.d); return { t: q.name, sub: `約 ${min} 分${c.change ? '・乗りかえ 1 回' : ''}`, note: $(c.fare), off: !ok || save.yen < c.fare, f: () => { close(); T.rail(q, { ...c, min, a: n.s }); } }; })] };
    },
    /** 乗っている電車で、降りる駅を選ぶ */
    choose(t) { const L = ahead(t, MID); if (!L.length) return; dialog.show({ who: '車内の案内', text: '選ぶと、その駅の近くまで進みます。', picks: [...L.map((q) => ({ t: q.name, note: `約 ${q.min} 分`, f: () => { dialog.close(); if (G.train !== t) return; veil.set(true, '電車', `まもなく ${q.name}`); P.hold = 1.8; P.after = () => { const now = ahead(t, MID).find((e) => e.i === q.i); if (now) { clock.pass(skip(G.rail.trains, t, now.m) / t.top / 3600 * 1.3); G.rail.step(0); } P.wait = 1; }; } })), { t: 'このまま乗る' }] }); },
    /** 地図の印をつけた後: 歩いている時だけ、早い行き方も聞く */
    offer(s) {
      if (!free() || P.work.job) return; const m = G.me, d = Math.hypot(s.x - m.x, s.z - m.z); if (d < 400) return; const c = taxi(d), r = byRail(T.stops(), m, s);
      dialog.show({ who: '地図の印', text: `ここから ${far(d)} です。どうやって行きますか？`, picks: [{ t: '自分で行く（道案内）' }, { t: `タクシー（約 ${c.min} 分）`, note: $(c.fare), off: save.yen < c.fare, f: () => T.cab(s, d, '地図の印') }, ...(r ? [{ t: `電車で ${r.b.name}（約 ${r.min} 分）`, note: $(r.fare), off: save.yen < r.fare, f: () => T.rail(r.b, r) }] : [])] });
    },
  }; return T;
}
