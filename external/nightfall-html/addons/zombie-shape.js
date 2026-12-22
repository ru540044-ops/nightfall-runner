// 敵の「どの体を使うか・何色か」と、形のデータの読み方（three に依存しない純ロジック）。
//  - shapeOf: 敵の種類 → 体の種類（管理者ボスとライネルは、近い体を借りる）
//  - tintOf : 1 体ごとの肌・服・目の色。同じ敵はいつも同じ色
//  - decodeZombie: assets/zombies/*.json（base64）→ 位置・法線・UV・重み・添字・部位の中心
import { bytesOf } from './people-shape.js';

const BORROW = { adm_petit: 'ripper', adm_normal: 'armored', adm_full: 'hunter', adm_head: 'king', lynel: 'giant' };
/** もう無い部位。ライネルの脚は馬の体が代わり（いつも描かない） */
export const lostOf = (it) => (it.type === 'lynel' ? { ...it.lost, 3: true, 5: true } : it.lost);
export const shapeOf = (type, have) => { const t = type || 'walker', k = have[t] ? t : BORROW[t]; return k && have[k] ? k : null; };

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), rgb = (h) => [lin((h >> 16) / 255), lin(((h >> 8) & 255) / 255), lin((h & 255) / 255)];
const even = (c, k) => { const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 || 1; return c.map((v) => 1 + (v / l - 1) * k); };   // 明るさはそのまま、色みだけ k の強さで
const SKINS = [0x8d8f84, 0x9a857a, 0x7d8a6e, 0x949082], CLOTHS = [0x5e3b3f, 0x49433f, 0x344658, 0x42393b, 0x564739, 0x3b4a3a, 0x6a6257];
/** 掛け算する色（絵そのものに色があるので、普通の敵はうすく、管理者ボスは強く染める） */
export function tintOf(it, row = {}) {
  const ph = Math.abs(it.phase || 0), pick = (a, k) => a[Math.floor(ph * k) % a.length], adm = !!row.__nrAdmin, br = 0.86 + ((ph * 7.31) % 1) * 0.26;
  const skin = adm ? even(rgb(row.skin), 0.9).map((v) => v * 1.15) : even(rgb(pick(SKINS, 3)), 0.45).map((v) => v * br);
  const cloth = adm ? rgb(row.cloth).map((v) => v * 5 + 0.05) : rgb(pick(CLOTHS, 1)).map((v) => v * 5.2);
  return { skin, cloth, eye: row.eye || [14, 2, 0.04] };
}

export function decodeZombie(e, atobFn) {
  const by = (k) => bytesOf(e[k], atobFn), v = new Int16Array(by('v').buffer), t = new Uint16Array(by('t').buffer), w = new Int8Array(by('w').buffer), k = new Int8Array(by('k').buffer);
  const near = new Uint16Array(by('i').buffer), far = new Uint16Array(by('j').buffer), pos = Float32Array.from(v, (x) => (x / 32767) * e.ext), K = Float32Array.from(k, (x) => x / 127), nor = normals(pos, near);
  const mid = Array.from({ length: 6 }, () => [0, 0, 0, 0]); for (let i = 0; i < e.n; i++) { const m = mid[Math.min(5, Math.round(K[i * 4 + 3] * 10))]; for (let a = 0; a < 3; a++) m[a] += pos[i * 3 + a]; m[3]++; }
  return { pos, nor, uv: Float32Array.from(t, (x) => x / 65535), w: Float32Array.from(w, (x) => x / 127), k: K, near, far, mid: mid.map((m) => (m[3] ? [m[0] / m[3], m[1] / m[3], m[2] / m[3]] : null)) };
}
/** 法線は、同じ場所の頂点（絵の継ぎ目）をまとめて、面の向きから計算する（データを軽くするため持たない） */
export function normals(pos, idx) {
  const n = pos.length / 3, map = new Map(), id = new Uint32Array(n), acc = []; for (let i = 0; i < n; i++) { const q = `${Math.round(pos[i * 3] * 5000)},${Math.round(pos[i * 3 + 1] * 5000)},${Math.round(pos[i * 3 + 2] * 5000)}`; let g = map.get(q); if (g === undefined) { g = acc.length / 3; map.set(q, g); acc.push(0, 0, 0); } id[i] = g; }
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], N = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const q of [a, b, c]) for (let k = 0; k < 3; k++) acc[id[q / 3] * 3 + k] += N[k];
  }
  const out = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const g = id[i] * 3, l = Math.hypot(acc[g], acc[g + 1], acc[g + 2]) || 1; for (let k = 0; k < 3; k++) out[i * 3 + k] = acc[g + k] / l; } return out;
}
/** 取れた部位 { 1: true, 4: true } → 番号の足し算（シェーダーで隠す） */
export const maskOf = (lost) => { let m = 0; if (lost) for (let g = 0; g < 6; g++) if (lost[g]) m += 2 ** g; return m; };
