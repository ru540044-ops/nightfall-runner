// 街のマス目。1 マス = 24 × 26 m（日本もアメリカも同じ）。区画 = 2 × 2 マス（48 × 52 m）。地面の高さは 0。
export const CX = 24, CZ = 26, GY = 0, CHUNK_W = CX * 2, CHUNK_D = CZ * 2;
/** 位置 → 区画の番号「n,t」と、区画の中心 */
export const chunkAt = (x, z) => [Math.floor(x / CHUNK_W), Math.floor(z / CHUNK_D)];
export const chunkCenter = (n, t) => [(n + 0.5) * CHUNK_W, (t + 0.5) * CHUNK_D];
export const chunkKey = (n, t) => n + ',' + t;
