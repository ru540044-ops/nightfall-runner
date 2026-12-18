// 発光まわり: 暖色の光源（ランプ・炎・燭台）の見つけ方と、ブルームの強さの決め方。
// ブルームのしきい値は元のゲームが昼夜で決めている（高いまま）。ここでは強さだけを少し足す。

/** 発光の色（HDR の Basic 材質）が「暖色の光源」か。ランプ(3,1.4,.2)・炎(7,2.4,.3)・窓の明かり(2.1,.6,.1)は含め、
 *  ゾンビの目(14,2,.04)・青白い光・赤いテールランプ(3,0,.1)は含めない */
export function isWarm(r, g, b) { return r >= 1.6 && r <= 9 && g >= 0.4 && g <= 2.6 && b <= 0.5 && g <= r * 0.75 }

/** 材質が暖色に光っているか。Basic は色が HDR、Standard は emissive × emissiveIntensity が光の色 */
function glowOf(m, tmp) {
  if (m.isMeshBasicMaterial) { if (m.transparent && m.blending !== 2) return null; tmp[0] = m.color.r; tmp[1] = m.color.g; tmp[2] = m.color.b }   // 半透明は、炎（加算合成）だけ光源にする
  else if (m.isMeshStandardMaterial && m.emissive && m.emissiveIntensity > 0.3) { const k = m.emissiveIntensity; tmp[0] = m.emissive.r * k; tmp[1] = m.emissive.g * k; tmp[2] = m.emissive.b * k }
  else return null
  return isWarm(tmp[0], tmp[1], tmp[2]) ? tmp : null
}

/**
 * scene の中の暖色の発光メッシュ（窓・ランプ・炎）の位置を out に書き込み、見つけた数を返す。
 * out の要素（{x,y,z}）は使い回す（毎回の生成を避ける）。有効なのは out[0..返り値) だけ。
 * まとめて描く（instanced）ものは、数が instMax 以下のものを 1 つずつ読む（窓だらけの大きなまとまりは重いので読まない）。
 */
const TMP = [0, 0, 0]
export function collectWarm(scene, out, limit = 1200, instMax = 192) {
  let n = 0
  const put = (x, y, z) => { const q = out[n] || (out[n] = { x: 0, y: 0, z: 0 }); q.x = x; q.y = y; q.z = z; n++ }
  scene.traverse((o) => {
    if (n >= limit || !(o.isMesh || o.isInstancedMesh)) return
    const m = Array.isArray(o.material) ? o.material[0] : o.material
    if (!m || !glowOf(m, TMP)) return
    for (let p = o; p; p = p.parent) if (!p.visible) return
    const e = o.matrixWorld.elements
    if (!o.isInstancedMesh) { put(e[12], e[13], e[14]); return }
    const a = o.instanceMatrix && o.instanceMatrix.array
    if (!a || o.count > instMax) return
    for (let i = 0; i < o.count && n < limit; i++) {
      const x = a[i * 16 + 12], y = a[i * 16 + 13], z = a[i * 16 + 14]
      put(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14])
    }
  })
  return n
}

/**
 * ブルーム強さの倍率。k は夜の強さ（0 昼〜1 夜）、user は DEV の倍率。
 * 夜は街灯・炎を少し強く、昼は白飛びを避けて少し弱く。スマホは控えめ（描画の負荷は変わらないが目に優しく）。
 */
export function bloomMul(k, user = 1, touch = false) {
  const base = 0.88 + 0.37 * Math.min(1, Math.max(0, k))
  return Math.max(0, base * user * (touch ? 0.95 : 1))
}

/** 昼夜値 day（1 昼〜0 夜）から、夜の強さ k（0〜1）。夕暮れから立ち上がる */
export function nightK(day) { return Math.min(1, Math.max(0, (0.7 - day) / 0.5)) }
