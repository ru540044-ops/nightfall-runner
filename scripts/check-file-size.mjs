// ファイル肥大化チェック: src/ と openworld/ 配下の js/css/html が上限行数を超えたら失敗
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
const LIMIT = 300;
const STORY_LIMIT = 400; // src/story/ のデータ/ロジックのみ 400 行
const EXT = new Set(['.js', '.mjs', '.ts', '.css', '.html']);
let bad = 0;
const walk = (d) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (EXT.has(extname(p))) {
      const lines = readFileSync(p, 'utf8').split('\n').length;
      const lim = p.replace(/\\/g, '/').startsWith('src/story/') ? STORY_LIMIT : LIMIT;
      if (lines > lim) { console.error(`NG ${p}: ${lines} lines (> ${lim})`); bad++; }
    }
  }
};
for (const d of ['src', 'openworld/src', 'openworld/tools', 'shogun/src']) { try { walk(d); } catch (e) { if (e.code !== 'ENOENT') throw e; } }
if (bad) process.exit(1);
console.log(`OK: all files within limits (src・openworld・shogun ${LIMIT} / src/story ${STORY_LIMIT})`);
