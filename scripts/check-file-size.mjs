// ファイル肥大化チェック: src/ 配下の js/css/html が上限行数を超えたら失敗
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
const LIMIT = 300;
const EXT = new Set(['.js', '.mjs', '.ts', '.css', '.html']);
let bad = 0;
const walk = (d) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (EXT.has(extname(p))) {
      const lines = readFileSync(p, 'utf8').split('\n').length;
      if (lines > LIMIT) { console.error(`NG ${p}: ${lines} lines (> ${LIMIT})`); bad++; }
    }
  }
};
try { walk('src'); } catch { /* src 未作成 */ }
if (bad) process.exit(1);
console.log(`OK: all files <= ${LIMIT} lines`);
