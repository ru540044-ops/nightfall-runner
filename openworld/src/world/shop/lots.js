// 街区の分け方（純ロジック）
/** アメリカの街区を 4 つに分けた土地 [[x0, x1, z0, z1], 向き] */
export function quarters([x0, x1, z0, z1], g = 6) { const x = (x0 + x1) / 2, z = (z0 + z1) / 2, h = g / 2; return [[[x0, x - h, z0, z - h], 3], [[x + h, x1, z0, z - h], 1], [[x0, x - h, z + h, z1], 3], [[x + h, x1, z + h, z1], 1]]; }
