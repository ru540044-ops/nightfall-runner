// 36×36 のマス目の地図。まん中は建てるための草地
import { rand } from '../core/rng.js';
import { WORKER } from '../core/config.js';
export const SIZE = 36, CENTER = 18, CLEAR = 7;
export const GRASS = 0, FOREST = 1, ROCK = 2, RIVER = 3;
export const inMap = (x, z) => x >= 0 && z >= 0 && x < SIZE && z < SIZE;
export const tileAt = (s, x, z) => (inMap(x, z) ? s.map.tiles[z * SIZE + x] : RIVER);
export function setTile(s, x, z, type, amount = 0) {
  s.map.tiles[z * SIZE + x] = type; s.map.amount[z * SIZE + x] = amount; s.map.version++;
}
export function createMap(s) {
  s.map = { tiles: new Uint8Array(SIZE * SIZE), amount: new Uint8Array(SIZE * SIZE), version: 0 };
  const free = (x, z) => inMap(x, z) && Math.max(Math.abs(x - CENTER), Math.abs(z - CENTER)) > CLEAR;
  const blob = (type, amount, r) => {
    let x, z;
    do { x = Math.floor(rand(s) * SIZE); z = Math.floor(rand(s) * SIZE); } while (!free(x, z));
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dz * dz <= r * r * (0.6 + rand(s) * 0.6) && free(x + dx, z + dz) && tileAt(s, x + dx, z + dz) !== RIVER) setTile(s, x + dx, z + dz, type, amount);
    }
  };
  for (let z = 0; z < SIZE; z++) setTile(s, 5 + Math.round(Math.sin(z / 5) * 2), z, RIVER);
  for (let i = 0; i < 11; i++) blob(FOREST, WORKER.amount.forest, 3);
  for (let i = 0; i < 6; i++) blob(ROCK, WORKER.amount.rock, 2);
  // 近くの森と岩山は必ず 1 つずつ
  for (let d = 0; d < 3; d++) for (let e = 0; e < 3; e++) {
    setTile(s, CENTER + CLEAR + 1 + d, CENTER - 2 + e, FOREST, WORKER.amount.forest);
    setTile(s, CENTER - 2 + e, CENTER - CLEAR - 1 - d, ROCK, WORKER.amount.rock);
  }
}
