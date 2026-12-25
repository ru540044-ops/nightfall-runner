// 駅のまとめ役（東京とニューヨーク）: 道の入口 → 改札 → ホーム → 電車に乗る・降りる、待つ人、案内の声と表示、線路への転落（accident.js）
import { createPlatformCrowd, floorOf } from '../../life/platform-crowd.js';
import { createStationBoards } from '../../render/station-boards.js';
import { BEND } from '../../world/bend.js';
import { buildRoom } from '../../world/home/build.js';
import { gateBoard, gatesOf } from '../../world/real/gate.js';
import { EVERY, STAIR, boardsOf, exitOf, layPlatforms, locate, spot } from '../../world/real/platform.js';
import { KIOSK, STATION_ROOMS } from '../../world/station/plans.js';
import { GAP } from '../../life/rail.js';
import { UP } from '../room.js';
import { spotAt } from '../spots.js';
import { eat } from '../wallet.js';
import { createRailAccident } from './accident.js';
import { VOICE, timeText } from './voice.js';

const act = (label, f) => ({ what: 'act', label, f }), Q = {}, O = {}, WANT = { low: 7, mid: 12, high: 18, ultra: 22 }, hyp = Math.hypot;
export function createStation(X, P) {
  const { G, save, hud, dialog, clock, sound, scene, tier } = X, R = P.rooms, S = sound.station, boards = createStationBoards(scene); let list = [], gates = [], inside = null, room = null, at = null, folk = [], here = null, near = [], look = 0, said = new Map(), crowd = null, of = null, full = 1;
  const us = () => G.land.base === 'us', V = () => VOICE[us() ? 'us' : 'jp'], talk = (who, text, picks) => dialog.show({ who, text, picks, near: { x: G.me.x, z: G.me.z } });
  /** 番線 = 同じ駅の中での順番 */
  const gateOf = (p) => gates.filter((g) => g.on.includes(p.i)).sort((a, b) => hyp(a.x - G.me.x, a.z - G.me.z) - hyp(b.x - G.me.x, b.z - G.me.z))[0], noOf = (p) => { const g = gates.find((q) => q.on.includes(p.i)); return g ? g.on.indexOf(p.i) + 1 : 1; };
  const stopsOn = (p) => G.rail.loops[p.k].stops, idx = (p) => stopsOn(p).findIndex((q) => q.plat === p.i), nextOf = (p) => stopsOn(p)[idx(p) + 1]?.name || '', prevOf = (p) => stopsOn(p)[idx(p) - 1]?.name || '', wayOf = (p) => { const L = stopsOn(p), i = idx(p); return (L[Math.min(L.length - 1, i + 3)] !== L[i] && L[Math.min(L.length - 1, i + 3)]?.name) || ''; };
  const words = (p) => ({ no: noOf(p), route: p.route, way: wayOf(p), name: p.name }), next = (p) => G.rail.next(p.i), held = (p) => G.rail.held(p.pts && G.rail.loops[p.k].route) > 0;
  /** ホームの a, d に立たせる。向き = 線路の方 */
  const put = (p, a, d) => { const o = spot(p, a, d, {}); G.place([o.x, o.y - BEND.high(o.x, o.z) + 0.02, o.z, Math.atan2(o.uz * p.side, -o.ux * p.side), 1]); here = p; };
  const T = {
    get on() { return !!list.length; }, get list() { return list; }, get gates() { return gates; }, get here() { return here; }, get count() { return crowd?.count || 0; }, get crowd() { return crowd; }, get inside() { return inside; }, /** 高架のホームにいる時の、床の高さ（夜の灯りのため） */ get lift() { return here && G.me.y > 5 ? G.me.y - 1.5 : 0; }, get boards() { return boards.count; }, put, next, floor: floorOf,
    /** 街が変わった時 */
    lay() { T.lost(); const L = G.land; if (!L.real || !L.railway || !G.rail?.real) { list = []; gates = []; return; } list = layPlatforms(L.id, L.railway); gates = gatesOf(L.id); for (const p of list) p.boards = boardsOf(p); if (of !== G.crowd) { of = G.crowd; crowd = createPlatformCrowd({ crowd: G.crowd, react: P.fight.react, fall: (p, q) => T.acc.fall(p, q) }); } },
    lost() { crowd?.lost(); boards.lost(); here = null; near = []; said.clear(); T.acc.lost(); },
    pins: () => gates.map((g) => ({ x: g.x, z: g.z, mark: '駅', color: '#9be08a' })),
    /** いま立っているホームの上の場所 → { a, d, w } */ where: (m) => here && locate(here, m.x, m.z, Q),
    /** ほかの物より先に出すボタン */
    first(m) {
      if (!here || G.room) return null; const q = locate(here, m.x, m.z, Q); if (!q) return null; if (T.acc.down(m)) return q.d > -2.6 && !q.off ? act('ホームに上がる', () => T.climb()) : null; const s = T.acc.near(m, here, q); if (s) return s;
      const t = next(here); if (t?.here && t.t.wait > 1.2 && q.d < 1.7 && t.t.cars.some((c) => hyp(c.x - m.x, c.z - m.z) < GAP * 0.55)) return act('電車に乗る', () => T.board(t.t)); const e = exitOf(here); return hyp(e.x - m.x, e.z - m.z) < 1.35 ? act(us() ? '改札へ降りる' : '改札へ', () => T.down(here)) : null;
    },
    /** 道から: 入口 */
    near(m) { if (m.y > 3 || !list.length) return null; const g = gates.find((q) => hyp(q.front[0] - m.x, q.front[1] - m.z) < 2.2); return g ? act(`${nameOf(g)}に入る`, () => (P.cops.level > 0 ? hud.say('警察に追われている間は、入れません。', 3) : T.enter(g))) : null; },
    enter(g) { R.from([g.front[0], 0.2, g.front[1], g.yaw]); P.fade(nameOf(g), '改札', 0.8, () => { T.open(g); hud.say(us() ? `${nameOf(g)}。奥の階段から、ホームへ行けます。` : `${nameOf(g)}です。改札の奥の階段から、ホームへ上がれます。`, 4); }); },
    open(g, up = false) {
      const L = STATION_ROOMS[us() ? 'us' : 'jp']; inside = g; at = [g.x - L.door[0], UP, g.z - L.door[1]]; full = bustle() > 0.35 ? 1 : 0; folk = [...L.staff.map((q) => [q, 0]), ...(full ? L.guests : []).map((q) => [q, 1])].map(([[kind, x, z, yaw, top, low], r]) => { G.people.kind(kind); return { kind, x: at[0] + x, y: UP, z: at[2] + z, yaw, home: yaw, clip: r ? (x % 2 > 1 ? 'phone' : 'idle2') : 'idle', t: x * 1.7 + z, fromT: 0, blend: 1, from: null, size: 1, skin: 1, top: r ? undefined : top, low: r ? undefined : low, hair: null, role: r }; });
      R.open(buildRoom(L, L.tone, at, 'sta' + g.i), { x: g.front[0], z: g.front[1], view: L.view, lit: 1, stand: 1.2, near: indoor, people: (people, D) => { for (const p of folk) people.add(p, D(p), p.from); }, step(dt) { const m = G.me; for (const p of folk) { p.t += dt; const w = !p.role && hyp(m.x - p.x, m.z - p.z) < 3.2 ? Math.atan2(m.x - p.x, m.z - p.z) : p.home; let q = w - p.yaw; q -= Math.round(q / 6.28319) * 6.28319; p.yaw += q * Math.min(1, dt * 4); } const z = m.z - at[2], line = us() ? 5.2 : 5.9; if (T.z !== undefined && (T.z - line) * (z - line) < 0) S.gate(); T.z = z; }, leave: () => { inside = null; folk = []; T.z = undefined; } });
      if (up) { const q = L.spots.find((s) => s[0] === 'up'), m = G.me; m.x = at[0] + q[1]; m.z = at[2] + q[2] + 0.3; m.yaw = 0; m.vx = m.vz = 0; G.cam.yaw = Math.PI; G.cam.snap(); } room = L;
    },
    /** ホームを選んで上がる */
    up() { const g = inside, L = g.on.map((i) => list[i]); if (L.length === 1) return T.rise(L[0]); talk(nameOf(g), 'どのホームへ行きますか？', [...L.slice(0, 12).map((p) => { const n = next(p); return { t: `${noOf(p)} 番線　${p.route}`, note: (wayOf(p) ? wayOf(p) + ' 方面・' : '') + timeText(n, false, held(p))[0], f: () => { dialog.close(); T.rise(p); } }; }), { t: 'やめる' }]); },
    rise(p) { P.fade('', '', 0.7, () => { R.drop(); const e = exitOf(p); put(p, e.a - (e.door ? 0 : 0.9), e.door ? e.d - 0.3 : Math.max(0.9, e.d - 0.6)); P.wait = 1; }); },
    down(p) { const g = gateOf(p); P.fade('', '', 0.6, () => { if (!g) { const o = spotAt(G.land, p.x, p.z); G.place([o.x, 0.2, o.z]); return; } here = null; R.from([g.front[0], 0.2, g.front[1], g.yaw]); T.open(g, true); }); },
    climb() { const m = G.me, q = locate(here, m.x, m.z, Q); if (!q) return; m.play('bow', 0.7); P.hold = 0.55; P.after = () => put(here, Math.max(1, Math.min(here.len - 1, q.a)), 0.75); },
    board(t) { if (!P.pay(180)) return hud.say('運賃の 180 円が足りません。', 3); here = null; G.train = t; G.mode = 'train'; hud.mode('train'); G.cam.snap(); hud.say(`${t.name}に乗りました。駅に止まったら降りられます。`, 4); },
    /** 電車 t から降りる所。ホームが無い駅は null */
    land(t) { const q = t.stops[t.last], p = q && list[q.plat]; if (!p) return null; const c = t.cars[Math.min(2, t.cars.length - 1)], w = locate(p, c.x, c.z, Q), a = Math.max(2, Math.min(p.len - 2, w ? w.a : p.len / 2)); put(p, a, 0.9); return true; },
    /** 駅の名前 → そのホームに着く。無ければ false */
    arrive(name, x, z) { const L = list.filter((p) => p.name === name && hyp(p.x - x, p.z - z) < 600); if (!L.length) return null; const p = L[Math.floor(L.length / 2)], e = exitOf(p), a = Math.max(3, Math.min(p.len - 3, e.a - 3)), o = spot(p, a, 1.1, {}); return { at: [o.x, o.y - BEND.high(o.x, o.z) + 0.02, o.z, Math.atan2(o.uz * p.side, -o.ux * p.side), 1], p }; },
    step(dt) {
      if (!list.length) return; const m = G.me, walk = G.mode === 'walk' && !G.room; if ((look -= dt) < 0) {
        look = 0.25; const c = G.tv || (G.mode === 'train' && G.train && !G.train.bus ? G.train.cars[Math.min(2, G.train.cars.length - 1)] : m); near = list.map((p) => [hyp(p.x - c.x, p.z - c.z) < p.r + 60 ? Math.max(0, hyp(p.x - c.x, p.z - c.z) - p.len / 2) : 1e9, p]).filter((q) => q[0] < 60).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
        if (walk) { let b = null, v = 1e9; for (const p of near) { const q = locate(p, m.x, m.z, Q); if (!q || q.off > 1 || q.d > q.w + 0.4 || q.d < -3.4) continue; const y = floorOf(p, q.a, Math.max(0.1, Math.min(q.w, q.d))); if (m.y > y + 3.2 || m.y < y - 2.2) continue; const e = q.d < 0 ? 0.5 - q.d : q.d > q.w ? 1 : 0; if (e < v) { v = e; b = p; } } here = b; } else if (G.mode !== 'walk') here = null;
        show(); if (here || G.mode === 'train') call();
      }
      if (walk && here) guard(m); if (crowd) { crowd.step(dt, m, here || (G.mode === 'train' && G.train && !G.train.bus) ? near.slice(0, 3) : [], here || G.mode === 'train' ? Math.round((WANT[tier.id] || 12) * Math.min(1.15, 0.2 + bustle())) : 0, next); if (here) for (const p of G.crowd.list) if (p.follow === m) pal(p, m); } T.acc.step(dt);
    },
  };
  T.acc = createRailAccident(X, P, T);
  const nameOf = (g) => (us() ? `${g.name} 駅` : `${g.name}駅`), bustle = () => { const h = clock.hour; return h < 5 || h > 23.5 ? 0.12 : (h > 7 && h < 9.6) || (h > 17 && h < 20) ? 1 : 0.62; };
  /** 付いて来る友だち: 同じホームの上に立たせる */
  const pal = (p, m) => { const q = locate(here, p.x, p.z, Q); if (!q || q.off || q.d < 0.3 || q.d > q.w || hyp(p.x - m.x, p.z - m.z) > 7) { const w = locate(here, m.x, m.z, Q); if (!w) return; const o = spot(here, Math.max(1, Math.min(here.len - 1, w.a - 1.3)), Math.max(0.9, Math.min(w.w - 0.6, w.d + 0.5)), O); p.x = o.x; p.z = o.z; } const v = locate(here, p.x, p.z, Q); if (v) p.y = floorOf(here, v.a, v.d); };
  /** 電車が横にいる時は、ふちより先へ出られない */
  function guard(m) {
    const q = locate(here, m.x, m.z, Q); if (!q || q.off || q.d < -0.1 || T.acc.down(m)) return; const s = q.a - here.stair * EVERY - STAIR.from, i = q.w - STAIR.back - q.d; if (here.stair >= 0 && s > 0.08 && s < 1 && i > 0.1 && i < STAIR.wide - 0.1 && !(P.hold > 0) && !P.fight.out) return T.down(here);   /* 階段に入ったら、改札へ */ const t = beside(here, q.a); if (t && q.d < 0.26) { const o = spot(here, q.a, 0.27, O); m.x = o.x; m.z = o.z; }
  }
  /** 線路 p.k の a の所に、いま電車の車体があるか */
  const beside = (T.beside = (p, a) => { const s = p.s0 + a, L = G.rail.loops[p.k]; return G.rail.trains.find((t) => t.L === L && t.near && s < t.s + 0.4 && s > t.s - t.long - 0.4) || null; });
  /** 看板の文字 */
  function show() { const c = G.me, L = (G.room || G.mode === 'fly' ? [] : near).map((p) => [Math.min(...p.boards.map((b) => hyp(b.x - c.x, b.z - c.z)), 1e9), p]).filter((q) => q[0] < 75).slice(0, 6).map(([, p]) => { const n = next(p), h = held(p), w = wayOf(p) || nextOf(p); return { i: p.i, name: p.name, prev: prevOf(p), next: nextOf(p), color: p.color, us: us(), boards: p.boards, rows: [[us() ? p.route : `${noOf(p)}番線 ${w || p.route}`, ...timeText(n, us(), h)], [h ? (us() ? 'Service change' : '人身事故のため') : us() ? w : p.route.replace(/^(.*?線).*$/, '$1') + '・' + (nextOf(p) ? '次は ' + nextOf(p) : '終点'), '']] }; }); const g = G.room ? null : gates.map((q) => [hyp(q.x - c.x, q.z - c.z), q]).sort((a, b) => a[0] - b[0])[0]; boards.set(L, g && g[0] < 90 ? { ...g[1], us: us(), color: list[g[1].on[0]].color, board: gateBoard(g[1], us()) } : null); }
  /** 案内の声: 来る前・着いた時・ドアが閉まる時 */
  function call() {
    const p = here || list[G.train?.stops?.[G.train.last]?.plat]; if (!p) return; const n = next(p); if (!n || held(p) || T.acc.fallen.length) return; const k = n.t.id + ':' + p.i, w = words(p), one = (e, f) => { if (said.get(k) === e) return; said.set(k, e); f(); }; if (n.here) { if (n.t.wait > 16) one('here', () => { S.doors(0.9, us()); if (here) hud.say('「' + V().here(w) + '」', 3.4); }); else if (n.t.wait < 7.5 && n.t.wait > 3) one('tune', () => { if (!us()) S.melody(p.i, 0.9); hud.say('「' + V().shut(w) + '」', 3); }); else if (n.t.wait < 2) one('shut', () => S.doors(0.8, us())); } else if (n.sec < 24 && here && !(n.t.halt > 0)) one('come', () => { S.chime(1, us()); hud.say('「' + V().come(w) + '」', 5); });
  }
  /** 改札の中のボタン */
  function indoor(m) {
    if (R.atDoor(m, 1)) return act('外に出る', () => P.fade('', '', 0.5, () => R.back())); let b = null, v = 1.6; for (const [k, x, z, t] of room.spots) { const q = hyp(at[0] + x - m.x, at[2] + z - m.z); if (q < v) { v = q; b = act(t, DO[k]); } } return b;
  }
  const DO = {
    up: () => T.up(), map: () => { const g = inside, S2 = P.transit.stops(), me = S2.find((q) => q.name === g.name) || { x: g.x, z: g.z, name: g.name }, L = S2.filter((q) => q.name !== g.name).map((q) => [hyp(q.x - g.x, q.z - g.z), q]).sort((a, b) => a[0] - b[0]).slice(0, 14); talk('路線図', '行きたい駅を選ぶと、その駅まで乗って行けます。', [...L.map(([, q]) => { const c = P.transit.trip(me, q); return { t: q.name, note: `${P.$(c.fare)}・約 ${c.min} 分`, off: !P.can(c.fare), f: () => { dialog.close(); R.drop(); P.transit.rail(q, { ...c, a: me }); } }; }), { t: 'やめる' }]); },
    ask: () => talk('駅員', G.rail.held(G.rail.loops[list[inside.on[0]].k].route) > 0 ? '申し訳ありません。いま、事故のため、電車が止まっています。' : us() ? 'どうしました？ ホームは、奥の階段の上です。' : 'どうされましたか？ ホームは、改札を通って、奥の階段の上です。', [{ t: '次の電車は？', f: () => talk('駅員', inside.on.slice(0, 6).map((i) => `${noOf(list[i])} 番線（${list[i].route}）: ${timeText(next(list[i]), false, held(list[i]))[0]}`).join('\n'), [{ t: 'ありがとう' }]) }, { t: '道を聞く', f: () => { dialog.close(); hud.say('地図を開くと、行きたい所をさがせます。', 3); } }, { t: 'やめる' }]),
    shop: () => talk('駅の売店', '「いらっしゃいませ。」', [...KIOSK[us() ? 'us' : 'jp'].map(([n, y, f, mood]) => ({ t: n, note: P.$(y), off: !P.can(y), f: () => { if (!P.pay(y)) return; dialog.close(); eat(save, { food: f, mood }); P.treat({ food: f, mood, yen: y, t: n }); hud.say(`${n}を買って、食べました。`, 3); } })), { t: 'やめる' }]),
  };
  return T;
}
