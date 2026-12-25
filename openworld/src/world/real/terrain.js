// 本物の土地の高さの表（マス目の角 24 × 26 m ごと）。BEND（bend.js）が、坂を付ける時に読む
const T = new Map();
export const setTerrain = (id, t) => T.set(id, t);
/** 角のあたりの高さ [m]。表の外は、はしの高さ。表が無い街は null */
export function terrain(id, x, z) { const t = T.get(id); if (!t) return null; const i = Math.max(0, Math.min(t.na - 1, Math.round(x / 24) - t.a0)), j = Math.max(0, Math.min(t.nb - 1, Math.round(z / 26) - t.b0)); return t.h[j * t.na + i]; }
export const hasTerrain = (id) => T.has(id);
