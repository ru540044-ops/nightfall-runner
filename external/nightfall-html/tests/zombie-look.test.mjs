import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { shapeOf, tintOf, decodeZombie, normals, maskOf } from '../addons/zombie-shape.js';
import { GAIT, gaitOf, gaitArray, beat } from '../addons/zombie-rig.js';
import { split, makePieces, stepCorpse, spin, fadeOf, LIFE } from '../addons/zombie-corpse.js';

const DIR = path.join(import.meta.dirname, '..', 'assets', 'zombies'), files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json'));
const data = Object.fromEntries(files.map((f) => [f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))]));
const TYPES = ['walker', 'runner', 'bloater', 'ripper', 'crawler', 'screamer', 'exploder', 'armored', 'spitter', 'leaper', 'shadow', 'giant', 'hunter', 'king'];

test('動きの表は 14 種そろっていて、シェーダーに渡す値は 32 個で全部数', () => {
  assert.deepEqual(Object.keys(GAIT).sort(), [...TYPES].sort());
  for (const k of TYPES) { const a = gaitArray(k); assert.equal(a.length, 32); assert.ok([...a].every(Number.isFinite), k); }
});
test('歩く速さは元のゲームと同じ', () => {
  const pace = { hunter: 11, runner: 11, leaper: 9, shadow: 9, crawler: 8, bloater: 4.5, giant: 3.8, king: 3.6, armored: 5, walker: 6.4, ripper: 6.4, screamer: 6.4, exploder: 6.4, spitter: 6.4 };
  for (const [k, v] of Object.entries(pace)) assert.equal(gaitOf(k).pace, v, k);
  const [p, c] = beat(6.4, 2, 0); assert.ok(Math.abs(p * p + c * c - 1) < 1e-9);
});
test('敵の種類 → 体。管理者ボスは借りる。形がない種類は null（元の描き方）', () => {
  const have = { walker: 1, ripper: 1, king: 1 };
  assert.equal(shapeOf(undefined, have), 'walker'); assert.equal(shapeOf('adm_petit', have), 'ripper'); assert.equal(shapeOf('adm_head', have), 'king');
  assert.equal(shapeOf('giant', have), null); assert.equal(shapeOf('lynel', have), null);
});
test('色: 同じ敵はいつも同じ。普通の敵はうすく、管理者ボスは強く染まる', () => {
  const a = tintOf({ phase: 4.62 }, {}), b = tintOf({ phase: 4.62 }, {}); assert.deepEqual(a, b);
  const spread = (c) => Math.max(...c) / Math.min(...c), adm = tintOf({ phase: 1 }, { __nrAdmin: true, skin: 0x3fa7c8, cloth: 0x10202a, eye: [2, 8, 12] });
  assert.ok(spread(a.skin) < 1.5); assert.ok(spread(adm.skin) > 2); assert.deepEqual(adm.eye, [2, 8, 12]);
});
test('形のデータ: 三角形・重み・部位・絵の量が決めた範囲', () => {
  for (const [k, e] of Object.entries(data)) {
    const d = decodeZombie(e); assert.equal(d.pos.length, e.n * 3, k); assert.ok(d.near.length / 3 <= 4000 && d.far.length / 3 <= 850, `${k} の三角形`); assert.ok(d.far.length < d.near.length * 0.4, k);
    assert.ok(Math.max(...d.near) < e.n && Math.max(...d.far) < e.n, k); assert.ok([...d.nor].every(Number.isFinite), k);
    for (let i = 0; i < e.n; i++) { const g = Math.round(d.k[i * 4 + 3] * 10); assert.ok(g >= 0 && g <= 5, `${k} 部位 ${g}`); }
    assert.ok(d.mid[0] && d.mid[1] && d.mid[2] && d.mid[4], `${k} 胴・頭・両腕がある`); assert.equal(!!d.mid[3], k !== 'crawler', `${k} の脚`);
    assert.ok(d.mid[2][0] < 0 && d.mid[4][0] > 0, `${k} 左右`); assert.ok(JSON.stringify(e).length < 260 * 1024, `${k} は 260KB まで`);
  }
});
test('法線: 同じ場所の頂点は同じ向き、長さ 1', () => {
  const n = normals(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1]), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual([...n.slice(0, 3)], [...n.slice(9, 12)]); assert.ok(Math.abs(Math.hypot(n[0], n[1], n[2]) - 1) < 1e-6);
});
test('死に方: 倒れる = 1 組、部位が取れる = 頭と片腕、ばらばら = 全部位。もう取れた部位は出ない', () => {
  const all = () => true; assert.deepEqual(split('topple', 0, null, all), [[0, 1, 2, 3, 4, 5]]);
  assert.deepEqual(split('dismember', 0.5, null, all), [[0, 3, 4, 5], [1], [2]]); assert.deepEqual(split('dismember', 1.5, { 1: true }, all), [[0, 2, 3, 5], [4]]);
  assert.equal(split('explode', 0, null, all).length, 6); assert.equal(split('explode', 0, { 2: true }, (g) => g !== 3).length, 4); assert.equal(maskOf({ 1: true, 4: true }), 18); assert.equal(maskOf(null), 0);
});
test('死体は 10 秒で消え、倒れた体は寝て、飛んだ部位は床で止まる', () => {
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), mid = (g) => ({ x: 0, y: 1 + g * 0.1, z: 0 });
  const c = { age: 0, floor: 0, pieces: makePieces({ groups: split('dismember', 0, null, () => true), kind: 'dismember', feet: { x: 0, y: 0, z: 0 }, dir: { x: 0, z: 1 }, force: 6, mid, rnd }) };
  assert.equal(c.pieces[0].mask, 2 + 4); assert.equal(c.pieces[1].mask, 63 - 2); assert.equal(c.pieces[1].only, 2);
  let t = 0; while (stepCorpse(c, 1 / 60, () => {}, rnd) && t < 20) { t += 1 / 60; if (Math.abs(t - 6) < 0.01) { assert.ok(Math.abs(c.pieces[0].angle - 1.52) < 0.03); assert.ok(c.pieces.slice(1).every((p) => p.p.y < 0.2)); } }
  assert.ok(Math.abs(t - LIFE) < 0.1); assert.equal(fadeOf(3), 0); assert.equal(fadeOf(10), 1);
  const q = spin([0, 0, 0, 1], 0, 1, 0, Math.PI); assert.ok(Math.abs(q[1] - 1) < 1e-9);
});
