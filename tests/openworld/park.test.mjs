// 遊園地・水族館・カジノ・ゴルフ: 線路の形と速さ、街の中の場所、賭けの決まり、球の飛び方
import assert from 'node:assert/strict';
import test from 'node:test';
import { COASTERS, buildCoaster, trackOf } from '../../openworld/src/world/fun/coaster.js';
import { FAIR_GATE, boardAt } from '../../openworld/src/world/fun/outside.js';
import { FUN_PINS } from '../../openworld/src/world/fun/pins.js';
import { CASINO_NAMES, casinoOf, funDoors } from '../../openworld/src/world/fun/sites.js';
import { blockType, rail2 } from '../../openworld/src/world/jp/wide.js';
import { kindOf as usKind, lotOf } from '../../openworld/src/world/us/plan.js';
import { kindOf as jpKind } from '../../openworld/src/world/jp/plan.js';
import { chargeAt } from '../../openworld/src/world/charge.js';
import { BETS, DAY_LIMIT, WHEEL, dealerHits, faces, natural, payout, record, settle, shoe, spin, stopped, total, winOf } from '../../openworld/src/play/fun/casino-rules.js';
import { CLUBS, course, fly, lieOf, nameOf, needOf, shoot } from '../../openworld/src/play/fun/golf-rules.js';

for (const land of ['jp', 'us']) test(`コースター ${land}: 輪がつながる・速さと坂がほどよい・線路どうしがぶつからない・土地からはみ出さない`, () => {
  const T = trackOf(land), { N, pt, dir, v, bank } = T, C = COASTERS[land]; let sec = 0, top = 0; for (let k = 0; k < N; k++) {
    for (const q of [...pt[k], ...dir[k], v[k], bank[k]]) assert.ok(Number.isFinite(q)); const b = pt[(k + 1) % N]; assert.ok(Math.hypot(b[0] - pt[k][0], b[1] - pt[k][1], b[2] - pt[k][2]) < 1.2, '線路が切れている'); assert.ok(pt[k][1] >= 1.3); assert.ok(v[k] >= 2.9); assert.ok(Math.abs(dir[k][1]) < 0.75); sec += T.L / N / v[k]; top = Math.max(top, v[k]);
    assert.ok(Math.abs(pt[k][0] - C.cx) < C.rx + 6 && Math.abs(pt[k][2] - C.cz) < C.rz + 6); for (let j = k + 16; j < N; j++) if (Math.min(j - k, N - j + k) >= 16) assert.ok(Math.hypot(pt[j][0] - pt[k][0], pt[j][1] - pt[k][1], pt[j][2] - pt[k][2]) > 2.6, `${k} と ${j} が近い`);
  } assert.ok(sec > 40 && sec < 90, String(sec)); assert.ok(top * 3.6 > 70 && top * 3.6 < 110); const a = T.pose(0.01, {}), z = T.pose(T.L - 0.01, {}); assert.ok(Math.hypot(a.x - z.x, a.y - z.y, a.z - z.z) < 0.6); assert.ok(Math.abs(a.roll) < 0.03, 'のりばは平ら'); for (const q of Object.values(T.pose(12345.6, {}))) assert.ok(Number.isFinite(q));
  let n = 0; const P = new Proxy({}, { get: () => (...q) => { n++; for (const e of q.flat(2)) if (typeof e === 'number') assert.ok(Number.isFinite(e)); return P; } }); buildCoaster(P, land, [1, 2, 3]); assert.ok(n > 300 && n < 2500, String(n)); const [x, y, w] = boardAt(land); assert.ok(y > 1 && y < 3.2 && Math.hypot(x - C.cx, w - C.cz) < 80);
});
test('街の中の場所: 線路・充電所と重ならない。地図の印は実物の近く', () => {
  assert.equal(blockType(17, 10), 'fair'); assert.equal(blockType(18, 9), 'aqua'); for (const [I, J] of [[17, 10], [18, 9]]) for (let a = I * 6; a < I * 6 + 6; a++) for (let b = 2 + J * 6; b < 8 + J * 6; b++) { assert.equal(rail2(a, b), null); assert.equal(jpKind(a, b), 'lot'); assert.equal(chargeAt('jp', a, b), undefined); }
  assert.equal(usKind(33, 0), 'luna'); assert.equal(chargeAt('us', 33, 0), undefined); const r = lotOf(33, 0).r, T = trackOf('us'); for (const p of T.pt) assert.ok(p[0] > r[0] && p[0] < r[1] && p[2] > r[2] && p[2] < r[3], '土地の外'); assert.deepEqual([FUN_PINS.jp[0], FUN_PINS.us[0]], [FAIR_GATE.jp, FAIR_GATE.us]);
  assert.equal(funDoors('jp').filter((d) => d.id === 'aqua').length, 1); assert.equal(CASINO_NAMES.length, 8); assert.equal(casinoOf(['b12', 100, 8.6, 50, 15, 4, 0]).name, CASINO_NAMES[0]); assert.ok(Math.abs(casinoOf(['b19', 100, 8.6, 50, 15, 4, Math.PI / 2]).x - 88.8) < 0.01); for (const s of [['b9', 0, 5, 0, 1, 1, 0], ['b12', 0, 20, 0, 8, 2, 0], ['b20', 0, 5, 0, 1, 1, 0], ['h12', 0, 5, 0, 1, 1, 0]]) assert.equal(casinoOf(s), null);
});
test('カジノ: 戻る割合・21・ルーレットの倍率・1 日の上限', () => {
  let back = 0; const n = 200_000; for (let i = 0; i < n; i++) back += payout(faces(spin())); assert.ok(back / n > 0.86 && back / n < 1.0, 'スロットの戻り ' + back / n); assert.equal(shoe().length % 52, 0);
  const c = (...v) => v.map((q) => ({ n: q, s: 0 })), D = shoe()[0]; assert.ok(D); void c; let y = 0; for (let k = 0; k < 40_000; k++) { const s = shoe(), me = [s.pop(), s.pop()], de = [s.pop(), s.pop()]; while (total(me).n < 17) me.push(s.pop()); while (dealerHits(de)) de.push(s.pop()); const x = settle(me, de); assert.ok([0, 1, 2, 2.5].includes(x)); if (total(me).n > 21) assert.equal(x, 0); if (natural(me) && !natural(de)) assert.equal(x, 2.5); y += x; if (k > 6000) break; } assert.ok(y / 6000 > 0.85 && y / 6000 < 1.02, 'ブラックジャック ' + y / 6000);
  assert.deepEqual([...WHEEL].sort((a, b) => a - b), Array.from({ length: 37 }, (_, i) => i)); let red = 0; for (let k = 0; k < 37; k++) { red += winOf('red', k); assert.equal(winOf(k, k), 36); assert.equal(winOf(k, (k + 1) % 37), 0); } assert.equal(red, 36);
  const s = { day: 3, net: 0 }; record(s, 3, -DAY_LIMIT); assert.ok(stopped(s, 3, BETS[0])); record(s, 4, -100); assert.equal(s.net, -100); assert.ok(!stopped(s, 4, BETS[0])); for (const b of BETS) assert.equal(b % 150, 0);
});
test('ゴルフ: 3 ホールとも、まっすぐ打てば数打で入る。球は必ず止まる', () => {
  const L = course(); assert.equal(L.length, 3); for (const H of L) {
    assert.ok(['fair', 'rough'].includes(lieOf(H, ...H.tee))); assert.equal(lieOf(H, ...H.pin), 'green'); const d = Math.hypot(H.pin[0] - H.tee[0], H.pin[1] - H.tee[1]); assert.ok(d > 70 && d < 150, String(d)); const B = { x: H.tee[0], z: H.tee[1], y: 0 }; let n = 0, e = ''; while (n < 9 && e !== 'in') { const q = Math.hypot(H.pin[0] - B.x, H.pin[1] - B.z), lie = lieOf(H, B.x, B.z), c = lie === 'green' ? CLUBS[2] : q > 62 ? CLUBS[0] : CLUBS[1], a = Math.atan2(H.pin[0] - B.x, -(H.pin[1] - B.z)); shoot(B, c, a, needOf(c, c.loft ? q * 0.93 : q + 0.5, lie), 0, lie); n++; let i = 0; e = ''; while (B.live && i++ < 3000) e = fly(B, H, [0, 0], 1 / 60) || e; assert.ok(!B.live, '止まらない'); } assert.equal(e, 'in'); assert.ok(n <= 4, String(n));
    for (let k = 0; k < 40; k++) { const Q = { x: H.tee[0], z: H.tee[1], y: 0 }; shoot(Q, CLUBS[k % 3], k * 0.4, (k % 10) / 9, (k % 7) / 3 - 1, 'fair'); let i = 0; while (Q.live && i++ < 4000) fly(Q, H, [3, -3], 1 / 30); assert.ok(!Q.live && Number.isFinite(Q.x + Q.z + Q.y)); }
  } assert.equal(nameOf(3, 3), 'パー'); assert.match(nameOf(1, 3), /ホールインワン/); assert.match(nameOf(7, 3), /4 オーバー/);
});
