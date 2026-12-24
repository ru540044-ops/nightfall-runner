// 描き方の安全: iPhone は「決まっていない計算」が壊れた値（NaN）になり、にじむ光が画面全体に広げて真っ黒になる
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { measure } from '../../openworld/src/admin/body.js';
import { dressOf } from '../../openworld/src/admin/dress.js';
import { TIERS } from '../../openworld/src/admin/tiers.js';

const SRC = new URL('../../openworld/src/', import.meta.url), PEOPLE = new URL('../../openworld/public/people/', import.meta.url);
/** 人の形を、ゲームと同じ並びで読む */
function bodyOf(kind, k) {
  const b = readFileSync(new URL(kind + '.bin', PEOPLE)), buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); let o = 0;
  const take = (T, n) => { const a = new T(buf, o, n), q = a.byteLength; o += q + ((4 - (q % 4)) % 4); return a; };
  const v = take(Int16Array, k.n * 3); take(Uint16Array, k.n * 2); for (const t of k.tris) take(Uint16Array, t * 3); take(Int8Array, k.n * 4);
  return measure(Float32Array.from(v, (q) => (q / 32767) * k.ext), take(Uint8Array, k.n * 4), k);
}
/** 式の中の name( … ) の中身を、かっこの対応を見て取り出す（Math.pow などは除く） */
function calls(text, name) {
  const out = []; for (const m of text.matchAll(new RegExp(`(?<![\\w.])${name}\\(`, 'g'))) { let i = m.index + m[0].length, d = 1; const a = i; while (d && i < text.length) { d += (text[i] === '(') - (text[i] === ')'); i++; } out.push(text.slice(a, i - 1)); } return out;
}
const first = (args) => { let d = 0; for (let i = 0; i < args.length; i++) { d += (args[i] === '(') - (args[i] === ')'); if (args[i] === ',' && !d) return args.slice(0, i).trim(); } return args.trim(); };

test('階級の服: どの点も、面の向きの長さが 1', () => {
  const info = JSON.parse(readFileSync(new URL('people.json', PEOPLE)));
  for (const kind of ['suit', 'ladyA', 'casual', 'sporty']) { const B = bodyOf(kind, info.kinds[kind]); for (const t of TIERS) { const n = dressOf(t, B).nor; let bad = 0; for (let i = 0; i < n.length; i += 3) if (!(Math.abs(Math.hypot(n[i], n[i + 1], n[i + 2]) - 1) < 0.01)) bad++; assert.equal(bad, 0, `${kind} ${t} 向きが無い点 ${bad}`); } }
});
test('描き方の式: 累乗の元の数が、マイナスにならない', () => {
  const ok = /^(max|clamp|abs|smoothstep)\(|^1\. - clamp\(|^aCol\.rgb$/, bad = [];   // aCol = 0〜1 の色
  for (const f of readdirSync(SRC, { recursive: true })) if (f.endsWith('.js')) for (const a of calls(readFileSync(new URL(f, SRC), 'utf8'), 'pow')) if (!ok.test(first(a))) bad.push(`${f}: pow(${a})`);
  assert.deepEqual(bad, []);
});
test('空の色の表は、どの iPhone でもなめらかに読める形（32 ビット小数にしない）', () => { const s = readFileSync(new URL('render/sky.js', SRC), 'utf8'); assert.ok(!/THREE\.FloatType/.test(s)); });
