// 飛行機: 席ごとの決まり・機内の形・空港の部屋
import assert from 'node:assert/strict';
import test from 'node:test';
import { CLASSES, CLASS_IDS, MEALS, createTrip } from '../../openworld/src/play/air.js';
import { LEN, MINE, SEATS, WID, buildCabin, trayOf } from '../../openworld/src/world/air/cabin.js';
import { AIR } from '../../openworld/src/world/air/plans.js';
import { buildRoom } from '../../openworld/src/world/home/build.js';
import { createKit } from '../../openworld/src/world/home/kit.js';
import { createMesher } from '../../openworld/src/world/jp/mesh.js';
import { createSolids } from '../../openworld/src/world/solids.js';
import { createFlight } from '../../openworld/src/play/flight.js';

/** (x0,z0) から (x1,z1) へ、壁の間を歩いて行けるか */
function reach(solids, from, to, r, box) {
  const S = createSolids(() => -99); S.add('r', solids); const step = 0.1, key = (i, j) => i + ',' + j, q = [[Math.round(from[0] / step), Math.round(from[1] / step)]], seen = new Set([key(...q[0])]);
  while (q.length) { const [i, j] = q.shift(), x = i * step, z = j * step; if (Math.hypot(x - to[0], z - to[1]) < (to[2] || 0.5)) return true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [i + a, j + b], k = key(...n), p = { x: n[0] * step, z: n[1] * step }; if (seen.has(k) || p.x < box[0] || p.x > box[1] || p.z < box[2] || p.z > box[3]) continue; seen.add(k); if (!S.push(p, r, 0.46, 1.74)) q.push(n); } } return false;
}
test('席の値段は 1 : 3.5 : 8 で、高い席ほど疲れない', () => {
  const y = CLASS_IDS.map((k) => CLASSES[k].yen); assert.deepEqual(y.map((v) => +(v / y[0]).toFixed(1)), [1, 3.5, 8]); const rest = CLASS_IDS.map((k) => { const t = createTrip(k, 10); t.sleep(); while (!t.done) t.film(); return t.arrive(); }); assert.ok(rest[0] < rest[1] && rest[1] < rest[2], rest.join()); assert.ok(rest[0] < 0 && rest[2] > 0);
  for (const k of CLASS_IDS) { assert.equal(MEALS[k].length, 2); for (const m of MEALS[k].flat()) assert.ok(m[1] > 0 && m[3]); } assert.ok(MEALS.eco[0][0][1] < MEALS.biz[0][0][1] && MEALS.biz[0][0][1] < MEALS.first[0][0][1]);
});
test('空の上の時間は、飛ぶ時間より長くならず、2 回目の食事は後半だけ', () => { const t = createTrip('biz', 10); assert.ok(t.menu); t.eat(); assert.equal(t.menu, null); assert.equal(t.sleep(), 7); assert.ok(t.menu); t.eat(); assert.equal(t.menu, null); assert.equal(+t.spend(5).toFixed(3), 1); assert.ok(t.done); });
test('機内: 席は重ならず壁の中にあり、入口から自分の席まで歩ける', () => {
  const h = buildCabin([0, 0, 0], 'eco'); assert.ok(h.solid.idx.length / 3 < 420000, 'tris ' + h.solid.idx.length / 3); for (const [k, gap] of [['eco', 0.44], ['biz', 0.66], ['first', 1.4]]) { const L = SEATS[k]; assert.ok(L.length > 4); L.forEach(([x, z], i) => { assert.ok(x > 0.2 && x < WID - 0.2 && z > 2 && z < LEN - 1.5, k + i); for (let j = 0; j < i; j++) assert.ok(Math.hypot(x - L[j][0], z - L[j][1]) >= gap - 1e-6, k + i + ',' + j); }); }
  for (const k of CLASS_IDS) { const s = SEATS[k][MINE[k]]; assert.ok(reach(buildCabin([0, 0, 0], k).solids, [h.door[0] + 0.6, h.door[2]], [s[0], s[1], 1.6], 0.2, [0, WID, 0, LEN]), k); }
});
test('食事のおぼんは、3 つのクラスで作れる', () => { for (const c of CLASS_IDS) for (const n of [0, 1]) { const M = createMesher(0, 0); M.at(0, 0, 0); trayOf(createKit(M, M, { wood: 1, dark: 1 }, () => 0.5), c, n); assert.ok(M.tris > 100 && M.tris < 14000, c + n + ' ' + M.tris); } });
test('保安検査とラウンジ: 入口から搭乗口まで歩ける', () => {
  for (const k of ['gate', 'lounge']) { const Q = AIR[k], h = buildRoom(Q, Q.tone, [0, 0, 0], k), box = [0, Q.w, 0, Q.d]; for (const p of [Q.go, Q.shop2, Q.food, Q.work, Q.shower, k === 'gate' ? [18.8, 4.6] : null].filter(Boolean)) assert.ok(reach(h.solids, [Q.door[0], Q.door[1] - 1.2], [p[0], p[1], 1.2], 0.3, box), k + ' ' + p); assert.ok(h.solid.idx.length / 3 < 330000, k + ' ' + h.solid.idx.length / 3); }
});
/** 部屋と画面のかわりに、呼ばれた事だけをおぼえる、にせ物 */
function rig(yen, land = 'jp', ticket = 0) {
  const log = [], save = { yen, mood: 60, food: 60, bag: {}, bags: [], stats: {}, wear: {}, ticket }, air = { name: '空港', desk: [100, -50], out: [100, 0.2, -30, 0], run: [100, -240, 700] }, G = { me: { x: 100, y: 0, z: -40, play() {}, act: null }, cam: { snap() {} }, land: { id: land, base: land, air }, travel: { start: () => log.push('離陸'), cross: () => log.push('着陸') }, people: { kind() {} }, seat: null, room: null };
  let at = null, clockH = 13, day = 4; const clock = { get hour() { return clockH; }, set hour(v) { clockH = ((v % 24) + 24) % 24; }, get day() { return day; }, addDays(n) { day += n; }, pass(h) { clockH += h; if (clockH >= 24) { clockH -= 24; day++; } } };
  const dialog = { open: false, at: null, show(o) { dialog.open = true; dialog.at = o; }, close() { dialog.open = false; }, pick(t) { const p = dialog.at.picks.find((q) => q.t.includes(t)); assert.ok(p && !p.off, t + ' / ' + dialog.at.picks.map((q) => q.t)); const was = dialog.at; p.f?.(); if (dialog.at === was) dialog.open = false; } };
  const P = { hold: 0, $: (v) => '¥' + v, work: { job: null }, pay(v) { if (save.yen < v) return false; save.yen -= v; return true; }, fade(a, b, s, f) { dialog.open = false; f(); }, desk(h, then) { clock.pass(3); then(); }, market: { event() {} }, sns: { event() {} }, rooms: { get data() { return at; }, from(p) { log.push('from'); void p; }, open(h) { at = h; G.room = P.rooms; [G.me.x, G.me.y, G.me.z] = h.door; }, drop() { G.room = null; G.seat = null; }, back() { log.push('外'); G.room = null; }, atDoor: (m, r) => Math.hypot(at.door[0] - m.x, at.door[2] - m.z) < r } };
  const X = { tier: { id: 'mid' }, G, save, dialog, clock, hud: { say() {}, mode() {} }, sound: { blip() {}, chime() {} }, veil: { set() {} }, interior: { fly() {}, again() {} }, prop: { show() {}, hide() {} } }; const F = createFlight(X, P); return { F, P, G, save, dialog, clock, log, at: () => at };
}
test('旅の流れ: 買う → 検査 → ラウンジ → 席 → 離陸 → 食事・睡眠・仕事 → 着陸', () => {
  const R = rig(300000), { F, G, save, dialog, clock, log } = R; F.desk(); dialog.pick('ビジネス'); dialog.pick('この席にする'); assert.equal(save.yen, 300000 - 86800); assert.equal(save.ticket, 86800); assert.equal(F.stage, 'gate'); const O = () => R.at().at, go = (x, z) => { G.me.x = O()[0] + x; G.me.z = O()[2] + z; F.step(0.016); return F.near(G.me); };
  assert.equal(go(...AIR.gate.go)?.label, '飛行機に乗る'); go(18.8, 4.6).f(); assert.equal(F.stage, 'lounge'); go(...AIR.lounge.go).f(); assert.equal(F.stage, 'cabin'); F.sit(); assert.equal(F.near(G.me).label, '出発する'); F.near(G.me).f(); assert.ok(log.includes('離陸')); assert.equal(F.cruise(), true); assert.equal(F.stage, 'fly'); assert.ok(G.seat);
  const d = clock.day; F.menu(); dialog.pick('食事をする'); dialog.pick('和食'); assert.ok(save.food > 60); F.menu(); dialog.pick('仕事'); assert.equal(+F.trip.left.toFixed(2), 6); F.menu(); dialog.pick('ベッド'); assert.ok(F.trip.done); assert.equal(clock.day, d); F.menu(); assert.ok(log.includes('着陸')); assert.equal(clock.hour, 13); const mood = save.mood; assert.ok(F.arrive().length > 4); assert.equal(save.ticket, 0); assert.ok(save.mood <= mood + 2); assert.equal(F.on, false);
});
test('乗る前にやめると、お金が全部もどる。途中で閉じても、次に開いた時にもどる', () => { const R = rig(30000); R.F.desk(); assert.ok(R.dialog.at.picks[1].off); R.dialog.pick('エコノミー'); R.dialog.pick('この席にする'); assert.equal(R.save.yen, 5200); const h = R.at(); R.G.me.x = h.door[0]; R.G.me.z = h.door[2]; R.F.near(R.G.me).f(); R.dialog.pick('外に出る'); assert.equal(R.save.yen, 30000); assert.ok(R.log.includes('外')); const Q = rig(100, 'us', 24800); assert.equal(Q.save.yen, 24900); assert.equal(Q.save.ticket, 0); });
