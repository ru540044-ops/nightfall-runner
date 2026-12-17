// ゲームの HTML から武器一覧（種類キー・名前・強さ・耐久）を取り出して shared/weapon-catalog.js を作る
// 実行: node backend/scripts/gen-weapon-catalog.mjs   （ゲームに武器が増えたら再実行する）
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
export function extractWeapons(html) {
  const i = html.indexOf('Pv={'), j = html.indexOf('},gi={}', i);
  if (i < 0 || j < 0) throw new Error('武器表 (Pv) が見つかりません。ゲームの構成が変わった可能性があります');
  const out = {};
  const re = /[{,](\w+):\["([^"]+)",(\d),"(\w+)",[^,]+,[^,]+,[^,]+,[^,]+,[^,]+,([^,\]]+)/g;
  for (const m of html.slice(i + 2, j + 1).matchAll(re)) out[m[1]] = { name: m[2], tier: Number(m[3]), kind: m[4], dur: m[5] === '1/0' ? -1 : Number(m[5]) };
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const w = extractWeapons(readFileSync(root + 'external/nightfall-html/release/NIGHTFALL-RUNNER.html', 'utf8'));
  const n = Object.keys(w).length;
  if (n < 30) throw new Error(`武器が ${n} 種しか取れませんでした`);
  writeFileSync(root + 'backend/shared/weapon-catalog.js', `// 自動生成: node backend/scripts/gen-weapon-catalog.mjs（手で編集しない）\n// dur: -1 は耐久∞\nexport const WEAPONS = ${JSON.stringify(w, null, 1)};\n`);
  console.log(`武器 ${n} 種を書き出しました`);
}
