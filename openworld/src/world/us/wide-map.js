// 地図に塗る、アメリカの外側の土地の色と名前（純ロジック）。同じ種類がつづく街区は、1 枚にまとめる
import { BD, BW } from './plan.js';
import { CASINO, GHOST, HARBOR, TOWN, VEGAS, VIEW, WI0, WI1, WJ0, WJ1, outer } from './wide.js';

const COLOR = { estate: '#d4dcb4', harbor: '#c3c8d8', industry: '#cdd0d4', pines: '#b4cb9c', farm: '#dfe0a4', town: '#e4cdb8', desert: '#ead2a4', mesa: '#dfa988', vegas: '#e6d3c4', casino: '#e2b8d4', ghost: '#dcc09a', view: '#e8c8a8' };
const at = (name, [i0, i1, j0, j1]) => ({ color: '#0000', x0: i0 * BW, x1: (i1 + 1) * BW, z0: j0 * BD, z1: (j1 + 1) * BD, name });
export function usWideAreas() {
  const out = []; for (let j = WJ0; j <= WJ1; j++) { let from = 0, t = null; for (let i = WI0; i <= WI1 + 1; i++) { let q = i > WI1 ? null : outer(i, j); if (q === 'edge') q = i > 34 ? 'mesa' : 'pines'; if (q === t) continue; if (COLOR[t]) out.push({ color: COLOR[t], x0: from * BW, x1: i * BW, z0: j * BD, z1: (j + 1) * BD, name: '' }); from = i; t = q; } }
  return [...out, at('レッドロック砂漠', [14, 24, -12, 9]), at('グリーンヒルズ', [-8, 4, -33, -18]), at('サンゴ・ハーバー', HARBOR), at('ネオン・メサ', [VEGAS[0], VEGAS[1], CASINO[2], CASINO[3]]), at('メイプル・タウン', TOWN), at('ドライ・リバー', GHOST), at('赤い谷の見はらし台', VIEW), at('レッド・キャニオン', [50, 70, 6, 30]), at('グリーン平野の農場', [15, 35, 30, 42]), at('北の松の森', [-9, 12, -47, -36]), at('ノース・ヴァレー', [6, 16, -33, -19]), at('サウス・ベイ', [-9, 4, 28, 42]), at('工場の町', [6, 13, 13, 19])];
}
