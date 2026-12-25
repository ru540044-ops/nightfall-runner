// 地図に塗る、外側の土地の色（純ロジック）。同じ種類がつづく街区は、1 枚にまとめる
import { CX, CZ } from './grid.js';
import { WA0, WA1, WB0, WB1, blockI, blockJ, blockType } from './wide.js';

const COLOR = { sea: '#9cc4dc', wood: '#b4cfa0', field: '#d3dfa8', farm: '#cfe0a0', tea: '#b8d490', solar: '#c4cfd8', golf: '#bfe08f', mall: '#f0d0c0', school: '#ecdcb4', danchi: '#dcdcd0', bigpark: '#bcdc9c', station: '#d8d0e4', factory: '#cdd0d4', tanks: '#cdd0d4', depot: '#cdd0d4', power: '#c4c8d4', quay: '#d0d4da', beach: '#f0e2b4', bayside: '#cfe4b8', expo: '#d4d4ea', fair: '#f6cfe0', aqua: '#bfe0f0', museum: '#e6e0d0', stadium: '#a8d68a', villa: '#e9dcc0', bay: '#cdd2e6', onsen: '#ecc8b8' };
/** 名前のある所 [名前, a0, a1, b0, b1] */
export const PLACES = [['ひかり台ニュータウン', -48, 113, -130, -77], ['みなと新都心', 84, 137, 14, 73], ['臨海工業地帯', 138, 197, 20, 79], ['湯けむり温泉', -138, -115, -124, -107], ['天狗峠', -70, -65, -190, -187], ['白浜ビーチ', -168, -31, 62, 73], ['里山', -150, -80, -10, 40], ['さくら台ゴルフ', 138, 161, -52, -29], ['山手町', 62, 110, -60, 10], ['みさき浜', -30, -1, 56, 61], ['ほしぞら遊園地', 102, 107, 62, 67], ['星渡アクアリウム', 108, 113, 56, 61], ['山手の豪邸街', 78, 89, -28, -17]];
export function wideAreas() {
  const out = []; for (let J = blockJ(WB0); J <= blockJ(WB1); J++) { let from = null, t = null; const put = (I) => { if (t && t !== 'core' && COLOR[t]) out.push({ color: COLOR[t], x0: Math.max(WA0, from * 6) * CX, x1: Math.min(WA1 + 1, I * 6) * CX, z0: Math.max(WB0, 2 + J * 6) * CZ, z1: Math.min(WB1 + 1, 8 + J * 6) * CZ, name: '' }); }; for (let I = blockI(WA0); I <= blockI(WA1) + 1; I++) { const q = I > blockI(WA1) ? null : blockType(I, J); if (q !== t) { put(I); from = I; t = q; } } }
  for (const [name, a0, a1, b0, b1] of PLACES) out.push({ color: '#0000', x0: a0 * CX, x1: (a1 + 1) * CX, z0: b0 * CZ, z1: (b1 + 1) * CZ, name }); return out;
}
