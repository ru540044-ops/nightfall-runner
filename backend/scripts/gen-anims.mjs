// アニメーション CSS とカタログ（public/js/anim-catalog.js）を生成する。`node backend/scripts/gen-anims.mjs`
import { writeFileSync } from 'node:fs';
import { CATEGORIES, ALL } from './anim-specs.mjs';

export function css(cat) {
  const lines = [`/* 生成ファイル（backend/scripts/gen-anims.mjs）。動かすのは transform / opacity だけ */`];
  for (const a of ALL.filter((x) => x.cat === cat)) {
    const frames = Object.entries(a.kf).map(([p, d]) => `${p}%{${d}}`).join('');
    lines.push(`@keyframes nr-${a.id}{${frames}}`);
    lines.push(`.anim-${a.id}{${a.origin ? `transform-origin:${a.origin};` : ''}animation:nr-${a.id} ${a.sec}s ${a.ease} ${a.iter === 'infinite' ? 'infinite' : '1'} ${a.fill}}`);
  }
  return lines.join('\n') + '\n';
}
export const catalog = () => `// 生成ファイル（backend/scripts/gen-anims.mjs）。アニメ図鑑の一覧\nexport const CATEGORIES = ${JSON.stringify(CATEGORIES)};\nexport const ANIMS = ${JSON.stringify(ALL.map((a) => ({ id: a.id, cat: a.cat, label: a.label, loop: a.iter === 'infinite', sec: a.sec })))};\n`;
if (process.argv[1] && process.argv[1].endsWith('gen-anims.mjs')) {
  const out = new URL('../admin/public/', import.meta.url).pathname;
  for (const [cat] of CATEGORIES) writeFileSync(`${out}css/anim-${cat}.css`, css(cat));
  writeFileSync(`${out}js/anim-catalog.js`, catalog());
  console.log(`生成: ${ALL.length} 個`);
}
