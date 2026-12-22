// 敵 14 種の形と絵を作る道具。手動で使う（ビルドでは動かない）。体は MakeHuman 公式素材（CC0）、傷・内臓・骨は自作の形。
//   使い方: 空のフォルダで `npm i meshoptimizer sharp watlas` を入れ、その中から
//     node <この道具> <makehuman-data の public/data> <targets を置くフォルダ> <出力 assets/zombies> [種類,種類…]
// 出力: 種類ごとの <名前>.json と、全部をまとめた zombies.json（全部を作り終えた時）
import fs from 'node:fs'
import path from 'node:path'
import { buildBody } from './zombie_body.mjs'
import { Sculpt } from './zombie_sculpt.mjs'
import { bake, photo } from './zombie_bake.mjs'
import { MATS } from './zombie_paint.mjs'
import { useMats } from './zombie_parts.mjs'
import { limb } from './zombie_variants.mjs'
import { VARIANTS } from './zombie_table.mjs'
const [DATA, TG, OUT, only] = process.argv.slice(2); useMats(MATS); fs.mkdirSync(OUT, { recursive: true })
for (const [name, z] of Object.entries(VARIANTS)) {
  if (only && !only.split(',').includes(name)) continue
  const body = await buildBody(z.body, DATA, TG); z.skin && typeof z.skin === 'string' && (z.skin = await photo(path.join(DATA, z.skin))); const S = new Sculpt(body, { tear: z.tear, ...(z.grid || {}) }); S.limb = z.limb || limb; for (const c of S.C) c.im = await photo(c.tex)
  z.sculpt(S); const r = await bake(S, { ...z, name }, { ...(z.lod || {}), size: +process.env.SIZE || z.tex || 512 }); fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(r.out))
}
const all = Object.keys(VARIANTS).filter((k) => fs.existsSync(path.join(OUT, k + '.json'))); console.log('できている種類', all.length, '/', Object.keys(VARIANTS).length, '合計', (all.reduce((a, k) => a + fs.statSync(path.join(OUT, k + '.json')).size, 0) / 1024).toFixed(0), 'KB')
