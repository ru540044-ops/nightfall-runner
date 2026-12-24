// 見た目の名前（CSS のクラス）が、別の画面とぶつかっていないか。ぶつかると、文字や吹き出しが消える事がある
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const SRC = new URL('../../openworld/src/', import.meta.url);
const files = ['ui', 'admin'].flatMap((d) => readdirSync(new URL(d + '/', SRC)).filter((f) => f.endsWith('.css')).map((f) => `${d}/${f}`));
/** 「.名前 { … }」と、名前 1 つだけで書いた決まり（どの画面にも効いてしまう物） */
function bare(css) {
  const out = new Set();
  for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|[{}])\s*([^{}@]+)\{/g)) for (const s of m[1].replace(/\([^)]*\)/g, '').split(',')) { const n = /^\.([\w-]+)$/.exec(s.trim()); if (n) out.add(n[1]); }
  return out;
}
test('CSS: 名前 1 つだけの決まりが、2 つのファイルに出てこない', () => {
  const seen = new Map(), bad = []; for (const f of files) for (const n of bare(readFileSync(new URL(f, SRC), 'utf8'))) { if (seen.has(n)) bad.push(`.${n}: ${seen.get(n)} と ${f}`); else seen.set(n, f); }
  assert.ok(files.length >= 8); assert.deepEqual(bad, []);
});
test('CSS: SNS のメッセージの吹き出しは、街の人の吹き出しと別の名前', () => {
  const read = (f) => readFileSync(new URL(f, SRC), 'utf8'); assert.ok(bare(read('ui/fight.css')).has('bub')); assert.ok(!/['.]bub\b/.test(read('ui/sns-extra.js'))); assert.ok(read('ui/sns.css').includes('.dmb')); assert.ok(read('ui/sns-extra.js').includes('p.dmb'));
});
test('CSS: 全部のファイルが、index.html から読みこまれている', () => { const html = readFileSync(new URL('../index.html', SRC), 'utf8'); for (const f of files) assert.ok(html.includes(`./src/${f}`), f); });
