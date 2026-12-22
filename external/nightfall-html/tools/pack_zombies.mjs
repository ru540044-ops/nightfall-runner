// 敵のデータを、ゲームに入れる大きさに整える（凹凸の絵を 384px に縮め、色の絵を軽くする。形はそのまま）。手動で使う道具。
//   使い方: sharp を入れたフォルダの中から  node <この道具> <焼いた JSON のフォルダ> <出力 assets/zombies>
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
const sharp = createRequire(path.join(process.cwd(), 'x.js'))('sharp'), [IN, OUT] = process.argv.slice(2), NRM = 384; let sum = 0
for (const f of fs.readdirSync(IN).filter((n) => n.endsWith('.json')).sort()) {
  const d = JSON.parse(fs.readFileSync(path.join(IN, f))), src = Buffer.from(d.nrm, 'base64'), w = (await sharp(src).metadata()).width
  if (w > NRM) d.nrm = (await sharp(src).resize(NRM, NRM, { kernel: 'lanczos3' }).webp({ quality: 62, effort: 6, smartSubsample: true }).toBuffer()).toString('base64')
  const s = JSON.stringify(d); fs.writeFileSync(path.join(OUT, f), s); sum += s.length; console.log(f.padEnd(15), (s.length / 1024).toFixed(0), 'KB', '凹凸', (d.nrm.length / 1024).toFixed(0))
}
console.log('合計', (sum / 1024).toFixed(0), 'KB')
