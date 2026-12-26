// 本物の街のビルの見た目: 色と飾りの表・段々の形・屋上の物・遠くの箱
import assert from 'node:assert/strict';
import test from 'node:test';
import { FACADE_FAR } from '../../openworld/src/render/facade-far.js';
import { FACADE_MAP, FACADE_PARS } from '../../openworld/src/render/facade.js';
import { daylight, WEATHER } from '../../openworld/src/render/daylight.js';
import { cornice, spireOf, starry, stepBack, steps } from '../../openworld/src/world/real/crown.js';
import { centerOf, chance, towerDice } from '../../openworld/src/world/real/dice.js';
import { buildHouses } from '../../openworld/src/world/real/houses.js';
import { area, inRing } from '../../openworld/src/world/real/poly.js';
import { ROOF, deckInfo, roofWork, yawOf } from '../../openworld/src/world/real/roof.js';
import { createShell } from '../../openworld/src/world/real/shell.js';
import { STYLES, STYLE_NAMES, look } from '../../openworld/src/world/real/styles.js';
import { LAYERS } from '../../openworld/src/world/jp/layers.js';

const box = (x, z, w, d, a = 0) => { const C = Math.cos(a), S = Math.sin(a); return [[-w, -d], [-w, d], [w, d], [w, -d]].flatMap(([u, v]) => [x + (u * C + v * S) / 2, z + (-u * S + v * C) / 2]); };
const house = (o) => ({ use: 0, piece: false, low: o.h, y0: 0, front: 0, near: 1, parts: null, ...o, rings: o.rings || [o.r] }), flat = () => 0;
test('見た目の表: 飾りの種類がどれにもあり、シェーダーの表と数が合う', () => {
  for (const n of STYLE_NAMES) { const t = STYLES[n]; assert.ok(t.length === 10 || (t.length === 11 && LAYERS[t[10]]), n); assert.ok([0, 1, 2, 3].includes(t[9]), n); } const N = STYLE_NAMES.length; for (const k of ['FWIN', 'FDIM', 'FZON']) assert.ok(FACADE_FAR.includes(`${k}[${N}]`), k); assert.ok(FACADE_PARS.includes(FACADE_FAR));
  assert.equal((FACADE_PARS.match(/float bx\(/g) || []).length, 1, '同じ道具を 2 回書かない'); assert.ok(FACADE_MAP.includes('facade('));
});
test('壁の色: どの戻り道でも、色を入れてから戻る（入れ忘れると真っ黒になる）', () => {
  const body = FACADE_PARS.slice(FACADE_PARS.indexOf('void facadeDay(')), bad = (t) => t.split('return;').slice(0, -1).filter((q) => !/col = [^;]+;/.test(q.slice(-560))).length; assert.ok(body.split('return;').length >= 6); assert.equal(bad(body), 0);
  assert.ok(bad(body.replaceAll('col = wall; return;', 'return;')) >= 2, 'この検査は、入れ忘れを見つけられる');
});
test('段々の形: 上ほど細く、足もとの形からはみ出さず、いちばん上の高さは変わらない', () => {
  let made = 0; for (let i = 0; i < 400; i++) { const x = i * 31.7, z = -i * 57.3, r = box(x, z, 24 + (i % 5) * 7, 26 + (i % 3) * 9, i * 0.37), h = 60 + (i * 13) % 200, b = house({ r, h }), s = stepBack(b); if (s === b) continue; made++; assert.equal(b.parts, null, '元のデータは書きかえない'); assert.equal(s.h, h); assert.ok(s.low > 14 && s.low < h); let a = Math.abs(area(r)), y = s.low; for (const p of s.parts) { const q = Math.abs(area(p.r)); assert.ok(q < a, '細くなる'); assert.ok(p.h > y); a = q; y = p.h; for (let k = 0; k < p.r.length; k += 2) assert.ok(inRing(r, p.r[k], p.r[k + 1]), 'はみ出さない'); } assert.ok(Math.abs(y + (s.spire || 0) - h) < 1e-6); }
  assert.ok(made > 90 && made < 400, `段のあるビル ${made}`);
  const L = [0, 0, 0, 60, 20, 60, 20, 20, 60, 20, 60, 0]; assert.equal(starry(L, 30, 30), false); const l = house({ r: L, h: 120 }); assert.equal(stepBack(l), l, 'へこんだ形は、そのまま'); for (const o of [{ h: 40 }, { h: 90, use: 10 }, { h: 90, y0: 5 }, { h: 90, parts: [{ r: box(0, 0, 9, 9), h: 90 }] }]) { const b = house({ r: box(0, 0, 40, 40), ...o }); assert.equal(stepBack(b), b); }
  assert.equal(steps('prewar', 50, 900, 0.1), null); assert.equal(spireOf('glass', 200, 900, 0.9), 0);
});
test('近くの建物と遠くの箱で、同じ見た目になる（まん中が少しずれても、ほとんど同じ）', () => {
  let same = 0; const n = 600; for (let i = 0; i < n; i++) { const x = i * 83.1 - 9000, z = i * 47.7 - 12000, a = look(true, { use: 0, h: 120, near: 0 }, 900, towerDice(x, z)), b = look(true, { use: 5, h: 120, near: 1 }, 900, towerDice(x + 0.9, z - 0.7)); if (a.s === b.s && a.c === b.c) same++; } assert.ok(same / n > 0.9, `${same}/${n}`);
  assert.deepEqual(centerOf(box(10, 20, 30, 30)).map(Math.round), [10, 20]);
});
test('屋上: 物は屋上の中だけに置き、床の下に落ちない。壊れた点が無い', () => {
  for (const us of [true, false]) for (let i = 0; i < 60; i++) {
    const x = i * 91, z = i * -53, r = box(x, z, 10 + (i % 7) * 6, 9 + (i % 4) * 8, i), a = Math.abs(area(r)), k = (q) => chance(x, z, q), S = createShell(x, z), put = (kind, u, y, v) => { assert.equal(kind, 'tank'); assert.ok(inRing(r, u, v)); assert.equal(y, 30); }; roofWork(S, put, r, 30, { b: { h: 12 + (i * 7) % 90 }, a, us, k, c: 0x8d5c47, near: true, s: 'tenement' }); const g = S.done(); for (const v of g.pos) assert.ok(Number.isFinite(v)); for (let p = 0; p < g.verts; p++) { assert.ok(g.pos[p * 3 + 1] >= 29.99); assert.ok(inRing(box(x, z, 11.2 + (i % 7) * 6, 10.2 + (i % 4) * 8, i), g.pos[p * 3] + x, g.pos[p * 3 + 2] + z), 'はみ出さない'); }
    const info = deckInfo(us, k, yawOf(r)); assert.ok(info.every((v) => Number.isInteger(v) && v >= 0 && v < 256));
  }
});
test('建物 1 つ: 壁・軒・屋上の床ができ、値が壊れない。三角形は、ふえすぎない', () => {
  let tris = 0, n = 0; for (const us of [true, false]) for (let i = 0; i < 120; i++) { const x = i * 71, z = i * 39, h = 6 + (i * 11) % 150, b0 = house({ r: box(x, z, 12 + (i % 6) * 5, 12 + (i % 5) * 6, i * 0.7), h }), b = us ? stepBack(b0) : b0, S = createShell(x, z); buildHouses(S, [b], us, flat, true, () => {}); const g = S.done(); tris += g.tris; n++; for (const v of g.pos) assert.ok(Number.isFinite(v)); for (const v of g.uv) assert.ok(Number.isFinite(v)); if (h > 11 && g.col.every((v, q) => q % 4 !== 3 || v !== ROOF)) assert.ok(h < 11 || b.spire || i < 0, '屋上の床'); const F = createShell(x, z); buildHouses(F, [b], us, flat, false, () => {}); assert.ok(F.done().tris <= g.tris); }
  assert.ok(tris / n < 330, `平均 ${Math.round(tris / n)}`);
  const S = createShell(0, 0); cornice(S, box(0, 0, 20, 20), { s: 'glass', front: 0, seed: 1, base: 0, G: 4, all: true }, 20, 20); assert.equal(S.verts, 0); cornice(S, box(0, 0, 20, 20), { s: 'tenement', front: 0, seed: 1, base: 0, G: 4, all: false }, 20, 20); assert.equal(S.tris, 20);
});
test('夕方の光: 昼と夜はほとんど変わらず、15 時から日の入りまで、あたたかい', () => {
  const at = (h, w = 'clear') => daylight(h, { ...WEATHER[w], wet: 0 }, 40.7), warm = (L) => L.color[0] / L.color[2]; assert.ok(at(12).gold < 0.05); assert.equal(at(0).gold, 0); assert.ok(at(15).gold > 0.6); assert.ok(at(17).gold > 0.95); assert.ok(warm(at(16)) > warm(at(12)) * 1.4); assert.ok(at(16).gold > at(16, 'rain').gold * 3, '雨の日は、あたたかくならない'); for (let h = 0; h < 24; h += 0.25) for (const w in WEATHER) { const L = at(h, w); for (const v of [...L.color, ...L.fill, L.gold, L.fog, L.key, L.expo]) assert.ok(Number.isFinite(v) && v >= 0, `${h} ${w}`); } assert.ok(at(0).fill.every((v) => v < 0.01), '夜は照り返しが無い');
});
