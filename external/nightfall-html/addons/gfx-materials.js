// 武器・乗り物・小物の共有材質（ay() の kit）に、PBR の質感（錆・傷・汚れ）を足す。
// 地面・壁の材質は元のシェーダーがひび割れ・汚れ・錆を描いているので触らない。
// 材質は元のものを使い回し、map / roughnessMap / bumpMap を足すだけ（新しい材質は作らない）。

// [テクスチャの種類, bumpScale]
export const PLAN = {
  rust: ['rust', 4e-4], iron: ['rust', 3e-4],
  steel: ['worn', 2.5e-4], chrome: ['worn', 1.5e-4], black: ['worn', 2e-4], gold: ['worn', 1.5e-4],
  red: ['worn', 2e-4], blue: ['worn', 2e-4], navy: ['worn', 2e-4], royal: ['worn', 2e-4], white: ['worn', 2e-4], green: ['worn', 2e-4],
  wood: ['grime', 3e-4], oak: ['grime', 3e-4], straw: ['grime', 2e-4], rubber: ['grime', 2e-4],
  leather: ['grime', 2.5e-4], rag: ['grime', 2e-4], rag2: ['grime', 2e-4], rag3: ['grime', 2e-4],
}

// 手に持つ武器の材質（元ゲームの Fh）用。光る材質（glow・zap・uv・gem・ice・venom）は触らない
export const PLAN_WEAPON = {
  rust: ['rust', 3e-4], steel: ['worn', 2e-4], alloy: ['worn', 2e-4], black: ['worn', 2e-4], dull: ['worn', 2e-4], gold: ['worn', 1.5e-4],
  red: ['worn', 2e-4], royal: ['worn', 2e-4], yellow: ['worn', 2e-4], green: ['worn', 2e-4],
  wood: ['grime', 3e-4], grip: ['grime', 2.5e-4], rot: ['grime', 3e-4], rag: ['grime', 2e-4], stone: ['grime', 3e-4], ivory: ['grime', 1.5e-4], bone: ['grime', 2e-4],
}

/** kit の材質に質感を足す。足した名前の一覧を返す。もう足してあれば何もしない（二重に足さない） */
export function applyKit(kit, tex, table = PLAN) {
  const done = []
  for (const name of Object.keys(table)) {
    const m = kit[name]
    if (!m || !m.isMeshStandardMaterial || m.userData.nrGfx) continue
    const [kind, bump] = table[name], set = tex.get(kind)
    m.map = set.map; m.roughnessMap = set.rough; m.bumpMap = set.bump; m.bumpScale = bump
    m.userData.nrGfx = kind; m.needsUpdate = true
    done.push(name)
  }
  return done
}
