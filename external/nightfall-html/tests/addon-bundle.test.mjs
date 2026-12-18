import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// patch.py が wrap_many でまとめるアドオンは、1 つの関数の中に連結される。同じ名前の const・function が重なると、ゲームが起動しない。
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const patch = fs.readFileSync(path.join(root, 'patch.py'), 'utf8');
const groups = [...patch.matchAll(/(\w+)\s*=\s*wrap_many\(\[([^\]]+)\]/g)].map((m) => ({ id: m[1], files: [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1]) }));

test('patch.py のアドオンのまとまりが見つかる', () => { assert.ok(groups.length >= 8); assert.ok(groups.some((g) => g.id === 'anim')); assert.ok(groups.some((g) => g.id === 'dis')); });
for (const g of groups) {
  test(`まとめて 1 つの関数にしても、名前が重ならず構文が通る: ${g.id}`, () => {
    let src = '';
    for (const f of g.files) src += fs.readFileSync(path.join(root, 'addons', f), 'utf8').replace(/^export\s+/gm, '').replace(/^import .*$/gm, '') + '\n';
    assert.doesNotThrow(() => new Function(src), g.id);
  });
}
