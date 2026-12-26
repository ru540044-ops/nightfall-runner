// ビルを近くで見た時の物: 店の名前・壁の出っぱり・細長い建物・遠くの道の車
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { CAR, collectCars } from '../../openworld/src/world/real/far-cars.js';
import { readNet } from '../../openworld/src/world/real/net.js';
import { local } from '../../openworld/src/world/real/geo.js';
import { PER_KIND, SHOP_KINDS, SHOP_NAMES, packDoor, shopList, unpackDoor } from '../../openworld/src/world/real/shopfront.js';
import { slim, widthOf } from '../../openworld/src/world/real/slim.js';
import { STYLES, STYLE_NAMES } from '../../openworld/src/world/real/styles.js';
import { coverWalls } from '../../openworld/src/world/real/cover.js';
import { KIND, WALL, createTrimList, expandTrims, hash, shopSplit } from '../../openworld/src/world/real/trim.js';
import { layerOf } from '../../openworld/src/world/jp/layers.js';
import { FACADE_PARS } from '../../openworld/src/render/facade.js';

test('質感の名前: 街の部品が使う名前は、全部が表にある（無いと、店の窓がこわれる）', () => { for (const f of ['world/chunk.js', 'world/real/houses.js', 'world/real/roof.js', 'world/real/props.js']) { const t = readFileSync(new URL('../../openworld/src/' + f, import.meta.url), 'utf8'), L = [...t.matchAll(/\[((?:'[a-z]+'(?:, )?)+)\]\.map\((?:\(k\) => \[k, )?layerOf/g)].flatMap((m) => m[1].match(/[a-z]+/g)).concat([...t.matchAll(/layerOf\('([a-z]+)'\)/g)].map((m) => m[1])); assert.ok(L.length > 0, f); for (const k of L) assert.ok(layerOf(k) >= 0, `${f} ${k}`); } });
const wall = (o) => { const w = { ax: 0, az: 0, dx: 1, dz: 0, len: 21, y: 4, fh: 3.2, floors: 6, bays: 10, s: STYLE_NAMES.indexOf('tenement'), seed: 40, c: 0x8a5844, door: 0, G: 4, flags: 3, shut: 0, ...o }; return Float32Array.from([w.ax, w.az, w.dx, w.dz, w.len, w.y, w.fh, w.floors, w.bays, w.s, w.seed, w.c, w.door, w.G, w.flags, w.shut]); };
const run = (L, at = [10, 1.7, -8], R = 42, cap = 4000) => expandTrims(L, ...at, R, createTrimList(cap));
const kinds = (o, k) => { let n = 0; for (let i = 0; i < o.n; i++) if (o.d[i * 4 + 3] === k) n++; return n; };

test('店の名前: 種類ごとに同じ数、同じ名前は無く、本物の会社の名前は無い', () => {
  for (const base of ['jp', 'us']) { const L = shopList(base); assert.equal(L.length, SHOP_KINDS * PER_KIND); const names = SHOP_NAMES[base].flat(); assert.equal(new Set(names).size, names.length); assert.ok(!/starbucks|mcdonald|7-?eleven|gucci|apple store|ace hardware|blue note|スターバックス|マクドナルド|ローソン|ファミリーマート|ユニクロ/i.test(names.join('|'))); }
  for (let d = 0; d < 5; d++) for (const b of [0, 1, 7, 31]) assert.deepEqual([...Object.values(unpackDoor(packDoor(d, b)))].map(Number), [d, b]);
});
test('出っぱり: 窓の数だけ台が付き、全部が壁の外がわにあって、道へ出すぎない', () => {
  const S = STYLES.tenement, w = wall({}), o = run([w]); assert.ok(o.n > 60, `${o.n}`); let win = 0; for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) if (hash(i + 40 * 1.7, j + 40 * 1.7) >= S[8]) win++;
  let sills = 0; for (let i = 0; i < o.n; i++) { const [W, H, D, k] = o.d.subarray(i * 4, i * 4 + 4), z = o.m[i * 16 + 14], x = o.m[i * 16 + 12], y = o.m[i * 16 + 13]; for (const v of [W, H, D, x, y, z]) assert.ok(Number.isFinite(v)); assert.ok(W > 0 && H > 0 && D > 0 && D <= 1.8); assert.ok(z <= 1e-6, `外がわ（北がマイナス）${z}`); assert.ok(x - W / 2 > -0.3 && x + W / 2 < 21.3, `壁の横はば ${x} ${W}`); assert.ok(y > 0 && y + H < 4 + 6 * 3.2 + 1, `高さ ${y}`); if (k === KIND.stone && H < 0.11 && D > 0.14) sills++; } assert.equal(sills, win);
  assert.ok(kinds(o, KIND.window) > 4, '窓のエアコン');
});
test('出っぱり: 裏から見えない壁・遠い壁には作らず、上限を超えない', () => {
  assert.equal(run([wall({})], [10, 1.7, 12]).n, 0); assert.equal(run([wall({})], [10, 1.7, -80]).n, 0); assert.equal(run([wall({}), wall({ az: -1 })], [10, 1.7, -8], 42, 50).n, 50);
  const side = run([wall({ s: STYLE_NAMES.indexOf('plain'), bays: 6, flags: 0 })]); assert.ok(kinds(side, KIND.pipe) >= 1); assert.ok(kinds(side, KIND.unit) >= 1, '日本の横の壁に室外機');
  for (const n of STYLE_NAMES) for (const flags of [0, 1, 2, 3]) { const o = run([wall({ s: STYLE_NAMES.indexOf(n), bays: Math.max(1, Math.round(21 / STYLES[n][0])), flags, door: 1 })]); for (let i = 0; i < o.n * 16; i++) assert.ok(Number.isFinite(o.m[i]), n); }
});
test('外階段: 日本の横の壁の一部だけに付き、上の階へつながる', () => { let on = 0; for (let s = 0; s < 60; s++) { const o = run([wall({ s: STYLE_NAMES.indexOf('zakkyo'), bays: 8, flags: 0, seed: s })]), up = []; for (let i = 0; i < o.n; i++) if (Math.abs(o.m[i * 16 + 1]) > 1) up.push(o.m[i * 16 + 13]); if (up.length) { on++; assert.ok(up.length >= 8 && up.length <= 14, `${up.length}`); } assert.equal(run([wall({ s: STYLE_NAMES.indexOf('zakkyo'), bays: 8, flags: 1, seed: s })]).m.filter((v, i) => i % 16 === 1 && Math.abs(v) > 1).length, 0); } assert.ok(on > 8 && on < 36, `${on}`); for (let s = 0; s < 60; s++) assert.equal(run([wall({ s: STYLE_NAMES.indexOf('zakkyo'), bays: 8, flags: 16, seed: s })]).m.filter((v, i) => i % 16 === 1 && Math.abs(v) > 1).length, 0, '歩道に出る壁には付けない'); });
test('道の上をまたぐ建物: 壁の下のはしより下には、何も付けない', () => { for (const n of ['zakkyo', 'plain', 'mansion', 'ribbon', 'tenement', 'fins']) for (let s = 0; s < 12; s++) { const o = run([wall({ s: STYLE_NAMES.indexOf(n), bays: Math.round(21 / STYLES[n][0]), flags: 8, seed: s, shut: 9 })]); for (let i = 0; i < o.n; i++) assert.ok(o.m[i * 16 + 13] + o.d[i * 4 + 1] >= 9, n); for (let i = 0; i < o.n; i++) if (o.d[i * 4 + 1] > 3) assert.ok(o.m[i * 16 + 13] >= 9 - 1e-4, `${n} ${o.m[i * 16 + 13]}`); } });
test('壁の飾り: 高台でも消えない（目の高さは、地面からではなく本当の高さで渡す）', () => { const t = readFileSync(new URL('../../openworld/src/core/boot.js', import.meta.url), 'utf8'); assert.match(t, /trims\.update\(camera\.position,/); });
test('看板の裏: 室外機・窓の台・帯・柱は、看板から突き出ない', () => { for (const n of ['tenement', 'mansion', 'ribbon', 'fins', 'zakkyo']) for (const base of [0, 40]) { const w = [...wall({ s: STYLE_NAMES.indexOf(n), bays: Math.round(21 / STYLES[n][0]), y: base + 4 })], art = ['w1', 9, 11, -0.18, 8, 8, Math.PI], L = coverWalls(w, [art, ['v1', 3, 9, -0.9, 1, 4, Math.PI / 2]], () => base); assert.equal(L.length, 32, '平らな看板だけ'); const a = run([Float32Array.from(w)], [10, base + 1.7, -8]), o = run([Float32Array.from(L)], [10, base + 1.7, -8]); assert.ok(o.n > 0 && a.n > 0); let hit = 0; for (const [q, bad] of [[a, 0], [o, 1]]) for (let i = 0; i < q.n; i++) { const x = q.m[i * 16 + 12], y = q.m[i * 16 + 13], W = q.d[i * 4], h = q.d[i * 4 + 1], over = x + W / 2 > 5.001 && x - W / 2 < 12.999 && y + h > base + 7.001 && y < base + 14.999; if (over && !bad) hit++; if (bad) assert.ok(!over, `${n} ${x} ${y} ${W} ${h}`); } assert.ok(hit > 3, '看板が無ければ、そこに飾りがある'); } });
test('日よけ: 店の前だけに出て、入口のある所には出ない', () => {
  let a = 0, b = 0; for (let s = 0; s < 40; s++) { a += kinds(run([wall({ door: 1, seed: s })]), KIND.awning); b += kinds(run([wall({ door: 1, seed: s, shut: 0xffffff })]), KIND.awning); assert.equal(kinds(run([wall({ door: 0, seed: s })]), KIND.awning), 0); } assert.ok(a > 20, `${a}`); assert.equal(b, 0);
  const [n, w] = shopSplit(10, 2.1, 2.1); assert.equal(n, 4); assert.ok(Math.abs(w - 5.25) < 1e-9);
});
test('乱数: シェーダーと同じ式を使う', () => { assert.ok(FACADE_PARS.includes('step(P.w, hh(cell + seed * 1.7))')); assert.ok(FACADE_PARS.includes('hh(cell + seed + 9.)')); let s = 0; for (let i = 0; i < 2000; i++) { const v = hash(i % 37, Math.floor(i / 37) + 0.5); assert.ok(v >= 0 && v < 1); s += v; } assert.ok(Math.abs(s / 2000 - 0.5) < 0.05); });
test('細長い建物: 小さい足もとの塔だけ低くなり、ふつうの建物・鉄塔・部品は変わらない', () => {
  const b = (w, d, h, o = {}) => ({ use: 0, h, low: h, y0: 0, parts: null, rings: [[0, 0, 0, d, w, d, w, 0]], ...o }); assert.ok(Math.abs(widthOf([0, 0, 0, 5, 3, 5, 3, 0]) - 3) < 1e-9);
  assert.equal(slim(b(2.5, 2.5, 30)).h, 2.8); const t = slim(b(4, 5, 40)); assert.ok(t.h > 5 && t.h < 15, `${t.h}`); assert.equal(t.low, t.h); assert.equal(t.slim, 2); for (const q of [b(10, 10, 60), b(4, 5, 6), b(4, 4, 40, { y0: 5 }), b(4, 4, 40, { parts: [{}] })]) assert.equal(slim(q), q);
});
const CITY = new URL('../../external/nightfall-html/release/city/', import.meta.url), net = (id) => { const b = readFileSync(new URL(`${id}/graph.bin`, CITY)); return readNet(b[0] === 31 ? gunzipSync(b) : b); };
for (const [id, at, us] of [['tokyo', [139.7005, 35.6595], false], ['newyork', [-73.98545, 40.75785], true]]) test('遠くの車: 道の上にいて、国の決まりの側を走る ' + id, () => {
  const N = net(id), [x, z] = local(id, ...at), cap = 1100, { n, d } = collectCars(N, x, z, 760, cap, { high: () => 0, us }); assert.ok(n > 500 && n <= cap, `${n}`); let run = 0, ok = 0; for (let i = 0; i < n; i++) { const o = d.subarray(i * CAR, i * CAR + CAR); for (const v of o) assert.ok(Number.isFinite(v)); assert.ok(Math.abs(Math.hypot(o[4], o[5]) - 1) < 1e-3); assert.ok(o[8] >= 0 && o[8] < 1.01); if (o[7] <= 0) continue; run++; const q = N.nearest(o[0] + o[4] * o[3] * 0.5, o[1 + 1] + o[5] * o[3] * 0.5, (e) => N.rank[e] > 0, 30); if (q && q.d <= N.W[q.e] / 2 + 0.4) ok++; } assert.ok(run > 400); assert.ok(ok / run > 0.97, `道の上 ${ok}/${run}`);
});
