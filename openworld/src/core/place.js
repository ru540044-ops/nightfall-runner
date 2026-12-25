/** 今いる場所の名前（純ロジック） */
export function placeOf(land, m) { if (land.spotAt) return land.spotAt(m.x, m.z) || land.name; for (const z of land.areas) if (z.name && m.x > z.x0 && m.x < z.x1 && m.z > z.z0 && m.z < z.z1) return z.name; return land.name; }
