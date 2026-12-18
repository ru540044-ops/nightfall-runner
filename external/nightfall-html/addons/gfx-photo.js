// 実写の細部（Poly Haven の CC0 写真を加工した小さな掛け算マップ）を、路面・壁の材質に足す。
// 画像の読み込みは非同期。読み込めるまで強さ 0（＝元の見た目）。?nogfx（enabled=false）では読み込まない。
// 値は「100 = 1.0」で 8bit に入れてある（シェーダー側で 2.55 を掛ける）ので、色空間は変換しない（線形のまま使う）。
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

/** 強さ。読み込みが終わった分だけ（1 枚でも）効く。倍率 0 で 0。上限 2 */
export function photoAmount(loaded, user) { return loaded > 0 ? clamp(user, 0, 2) : 0 }

/**
 * data: { road: 'data:image/jpeg;base64,…', wall: … } / targets: { road: {value}, wall: {value} }（シェーダーの uniform。使い回しの入れ物）
 * amountU: {value}（強さの uniform）/ Texture: 本体の CanvasTexture / makeImage: テスト用の差し替え口
 */
export function createPhoto({ Texture, doc, data, targets, amountU, enabled = true, makeImage = () => new doc.defaultView.Image() }) {
  let loaded = 0
  const textures = []
  if (enabled) {
    for (const k of Object.keys(data)) {
      try {
        const img = makeImage()
        img.onload = () => {
          try {
            const c = doc.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0)
            const t = new Texture(c); t.wrapS = t.wrapT = 1000; t.anisotropy = 4; t.needsUpdate = true
            textures.push(t); targets[k].value = t; loaded++
          } catch (e) { console.warn('[gfx] 実写の細部を作れませんでした', k, e) }
        }
        img.onerror = () => console.warn('[gfx] 実写の細部を読み込めませんでした', k)
        img.src = data[k]
      } catch (e) { console.warn('[gfx] 実写の細部を始められませんでした', e) }
    }
  }
  return {
    update(tune) { amountU.value = enabled ? photoAmount(loaded, tune.photo) : 0 },
    loaded: () => loaded,
    dispose() { for (const t of textures) t.dispose(); textures.length = 0 },
  }
}
