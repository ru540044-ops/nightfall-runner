// 地図のまとめ役: 場所の表・お気に入り・行った所の記録・道案内の札。計算は places.js と guide-rules.js、画面は ui/map-search.js と ui/map-guide.js
import { goalOf } from './jobs.js';
import { TITLE } from './shopui.js';
import { WAY, cue, dist, guideOf } from './guide-rules.js';
import { CATS, counted, far, findPlaces, openNow, placeAt, placesOf, shopsNear } from './places.js';

export const SIZES = [['小', 88, 110], ['中', 104, 132], ['大', 140, 184]];
export function createAtlas(X, P) {
  const { G, save, hud, clock, sound, map } = X, D = () => save.map; let list = [], near = [], t = 0, look = 0, cat = '', said = '', total = 0;
  const own = () => { const L = [], add = (name, x, z, mark, color, id = '') => L.push({ id, name, cat: 'home', cats: ['home'], x, z, mark, color, hours: null }); for (const q of P.home.spots) add(q.o.name, q.x, q.z, '家', CATS.home[2], `${G.land.id}:家:${q.o.id}`); for (const r of G.rides) if (r.owned && r !== G.ride) add(r.model.name, r.x, r.z, '車', '#b9e08a'); return L; };
  const here = () => { const j = P.work.job, o = own(); if (j) { const g = goalOf(j); o.push({ id: '', name: '今の仕事の行き先', cat: 'work', cats: ['work'], x: g.x, z: g.z, mark: '仕', color: CATS.work[2], hours: null }); } return [...o, ...near, ...list]; };
  const row = (q, d = Math.hypot(q.x - G.me.x, q.z - G.me.z)) => ({ q, d, open: openNow(q, clock.hour), fav: !!q.id && D().fav.includes(q.id), seen: !!D().seen[q.id] });
  const A = {
    get list() { return here(); }, get near() { return near; }, get cat() { return cat; },
    lay() { list = placesOf(G.land, P.bus.stops); total = counted(list).length; near = []; said = ''; A.size(D().size); map.attach(A.ui); map.search.reset(); }, signs(s) { near = shopsNear(G.land, s, TITLE); },
    /** 地図の画面が使う物 */
    ui: {
      cats: [['fav', '★ お気に入り'], ...Object.entries(CATS).map(([k, v]) => [k, v[0]]), ['seen', '行った所']], far, of: (q) => row(q), look: (q) => map.look(q.x, q.z), count: () => [counted(list).filter((q) => D().seen[q.id]).length, total],
      find: (text, c) => findPlaces(here(), { text, cat: c, x: G.me.x, z: G.me.z, fav: D().fav, seen: D().seen }).map(({ q, d }) => row(q, d)),
      star(q) { const f = D().fav, i = f.indexOf(q.id); if (i < 0) f.push(q.id); else f.splice(i, 1); X.keep(); return i < 0; },
      go(q) { map.toggle(false); P.mark({ x: q.x, z: q.z }, q.name); P.after2(0.4, () => P.transit.offer({ x: q.x, z: q.z })); },
      /** 種類で絞ると、地図にもその印だけを出す */ only(c) { cat = c; map.only = c ? findPlaces(here(), { cat: c, x: G.me.x, z: G.me.z, fav: D().fav, seen: D().seen, max: 120 }).map(({ q }) => q) : null; map.redraw(); }, grow: () => A.grow(),
      /** 地図の上の (px, py) に見えている印の場所。印が無ければ null（その点に行き先の印がつく） */
      at(px, py) { let b = null, m = 18; for (const p of map.only || map.pins) { const [x, y] = map.at(p.x, p.z), d = Math.hypot(x - px, y - py); if (d < m) { m = d; b = p; } } if (!b || map.only) return b; let q = null, n = 30; for (const o of here()) { const d = Math.hypot(o.x - b.x, o.z - b.z); if (!o.near && !o.box && d < n) { n = d; q = o; } } return q; },
    },
    /** 小さい地図の大きさ 0..2 */
    size(n) { D().size = n; map.size(SIZES[n][document.body.classList.contains('has-touch') ? 1 : 2]); return SIZES[n][0]; }, grow() { const n = (D().size + 1) % 3; A.size(n); X.keep(); return SIZES[n][0]; },
    step(dt) {
      if ((look -= dt) < 0) { look = 0.7; if (!G.room && (G.mode === 'walk' || G.mode === 'car')) { const m = G.me, q = placeAt(list, m.x, m.z); if (q && !D().seen[q.id]) { D().seen[q.id] = clock.day; const [a, n] = A.ui.count(); hud.say(`はじめて来た所「${q.name}」（${a} / ${n}）`, 3); save.mood = Math.min(100, save.mood + 2); X.keep(); } } }
      if ((t -= dt) > 0) return; t = 0.15; const R = !G.room && (G.mode === 'walk' || G.mode === 'car') ? map.route : null; if (!R) { said = ''; return X.guide.set(null); }
      const w = G.mode === 'car' ? G.ride : G.me, v = Math.hypot(w.vx || 0, w.vz || 0), g = guideOf([[w.x, w.z], ...R.slice(1)], v > (G.mode === 'car' ? 4 : 1.2) ? [w.vx / v, w.vz / v] : null), c = cue(g, G.mode === 'car'); X.guide.set({ way: g.way, d: dist(g.way === 'back' ? g.all : g.d), text: WAY[g.way], all: far(g.all), near: c === 'near' });
      const k = c && `${c}${g.way}${Math.round((g.all - g.d) / 20)}`; if (k && k !== said && G.mode === 'car') sound.blip(c === 'near' ? 1 : 0); if (k) said = k;
    },
  };
  return A;
}
