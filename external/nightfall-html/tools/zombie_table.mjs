// 敵の種類をまとめた表（14 種）。種類を足す = zombie_variants*.mjs に 1 つ足す
import { V1 } from './zombie_variants.mjs'
import { V2 } from './zombie_variants2.mjs'
import { V3 } from './zombie_variants3.mjs'
export const VARIANTS = { ...V1, ...V2, ...V3 }
