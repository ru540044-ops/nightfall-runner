// 手続き生成テクスチャを Canvas に描いて CanvasTexture にする。種類ごとに 1 回だけ作って使い回す。
import { rustSet, grimeSet } from './gfx-noise.js'

// 種類: rust=錆の強い金属 / worn=傷の多い金属（錆は弱め）/ grime=木・ゴム・布の汚れ
export const KINDS = {
  rust: (n, s) => rustSet(n, s, { rust: 1, scratch: 0.6 }),
  worn: (n, s) => rustSet(n, s, { rust: 0.3, scratch: 1 }),
  grime: (n, s) => grimeSet(n, s),
}
const SEEDS = { rust: 1103, worn: 2207, grime: 3301 }

/** makeTexture(canvas) は CanvasTexture を返す関数。doc は document。size は 2 のべき乗 */
export function createTextures({ makeTexture, doc, size = 256 }) {
  const cache = new Map()
  let bytes = 0
  const draw = (rgba, srgb) => {
    const c = doc.createElement('canvas'); c.width = c.height = size
    const ctx = c.getContext('2d'), img = ctx.createImageData(size, size)
    img.data.set(rgba); ctx.putImageData(img, 0, 0)
    const t = makeTexture(c)
    t.wrapS = t.wrapT = 1000          // RepeatWrapping
    t.anisotropy = 2
    if (srgb) t.colorSpace = 'srgb'
    bytes += Math.round(size * size * 4 * 1.34)   // ミップマップ込み
    return t
  }
  function get(kind) {
    if (!KINDS[kind]) throw new Error('unknown texture kind: ' + kind)
    let s = cache.get(kind)
    if (!s) {
      const raw = KINDS[kind](size, SEEDS[kind])
      s = { map: draw(raw.albedo, true), rough: draw(raw.rough, false), bump: draw(raw.bump, false) }
      cache.set(kind, s)
    }
    return s
  }
  return {
    get, size,
    stats: () => ({ sets: cache.size, textures: cache.size * 3, bytes }),
    dispose() { for (const s of cache.values()) { s.map.dispose(); s.rough.dispose(); s.bump.dispose() } cache.clear(); bytes = 0 },
  }
}
