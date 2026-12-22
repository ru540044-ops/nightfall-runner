// 乗り物の形を作る道具。前が -z、上が +y、右が +x（元のゲームの乗り物と同じ向き）。長さは m。
//  - curve: 点を通るなめらかな線 / hull: 輪切りをつないだ車体（タイヤの上は丸くくり抜く） / wheel: 車輪 1 つ
//  - PAINTS: 色の名前 → [質感の組, 色]。同じ組は 1 回の描画にまとまる（ride-view.js）
import { Forge, lerp1, HP, P2 } from './weapon-forge.js';
export { Forge, lerp1, HP, P2 };

// 組: paint つやのある塗装 / metal 金属 / matte つや消し / cloth 布・革 / glass 黒っぽいガラス / glow 自分で光る（色は 1 より大きい）
export const PAINTS = {
  red: ['paint', 0xa80f12], redD: ['paint', 0x6d090c], gloss: ['paint', 0x0b0c0e], pearl: ['paint', 0xe9eaec], navy: ['paint', 0x16264a], goldP: ['paint', 0xc79a4b],
  sand: ['matte', 0x8a7a58], sandD: ['matte', 0x65583e], olive: ['matte', 0x4d5237], armor: ['matte', 0x3c4044], armorD: ['matte', 0x26292c], tyre: ['matte', 0x15161a], under: ['matte', 0x0c0d0f], carbon: ['matte', 0x1b1d20], rust: ['matte', 0x6d4128], canvas: ['cloth', 0x6f6a50],
  steel: ['metal', 0xa9adb1], chrome: ['metal', 0xe6e8ea], iron: ['metal', 0x4a4e53], rim: ['metal', 0x2a2c30], rimS: ['metal', 0xb8bcc2], disc: ['metal', 0x8b8f94], brass: ['metal', 0xb78a45],
  leather: ['cloth', 0x2b2523], tan: ['cloth', 0xa8743f], cream: ['cloth', 0xdfd3bd], hazard: ['matte', 0xc79212],
  glass: ['glass', 0x11161c], pane: ['glass', 0x27323c],
  lamp: ['glow', [5.2, 5.0, 4.4]], warm: ['glow', [2.6, 1.7, 0.8]], tail: ['glow', [4.2, 0.16, 0.1]], amber: ['glow', [3.4, 1.5, 0.15]], uv: ['glow', [1.6, 0.35, 4.6]], green: ['glow', [0.2, 2.6, 0.7]], cool: ['glow', [0.7, 1.5, 2.6]],
};

/** [[z, 値]…] を通るなめらかな線（行きすぎない 3 次補間） */
export function curve(K) {
  const n = K.length, s = K.map((k, i) => { if (!i || i === n - 1) return 0; const a = (k[1] - K[i - 1][1]) / (k[0] - K[i - 1][0]), b = (K[i + 1][1] - k[1]) / (K[i + 1][0] - k[0]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); });
  return (z) => { if (z <= K[0][0]) return K[0][1]; if (z >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (z > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], t = (z - K[i][0]) / h, u = t * t, v = u * t; return (2 * v - 3 * u + 1) * K[i][1] + (v - 2 * u + t) * h * s[i] + (3 * u - 2 * v) * K[i + 1][1] + (v - u) * h * s[i + 1]; };
}
/** 半分の輪切り sec(z) = [[x, y]…]（下のまん中 → 上のまん中）を左右対称につなぐ。mat(z, j) = 面の色、arches = [{ z, y, r, from, to }] タイヤのくり抜き */
export function hull(F, { zs, sec, mat, arches = [], caps = [null, null], shade = () => 1 }) {
  const all = [...zs]; for (const a of arches) for (let i = 0; i <= 12; i++) all.push(a.z - a.r * Math.cos((i / 12) * Math.PI)); for (const a of arches) all.push(a.z - a.r - 0.006, a.z + a.r + 0.006);
  const Z = [...new Set(all.map((v) => +v.toFixed(4)))].filter((z) => z >= zs[0] && z <= zs[zs.length - 1]).sort((a, b) => a - b);
  const half = (z) => { const P = sec(z).map((p) => [...p]); for (const a of arches) { const d = Math.abs(z - a.z); if (d > a.r) continue; const top = a.y + Math.sqrt(Math.max(0, a.r * a.r - d * d)), W = Math.max(...P.map((p) => p[0])); for (let i = a.from; i <= a.to; i++) if (P[i][1] < top) P[i] = [i === a.from ? P[i][0] : W * 0.992, top]; } return P; };
  const R = Z.map((z) => half(z).map(([x, y]) => [x, y, z])), M = (p) => [-p[0], p[1], p[2]], n = R[0].length;
  for (let i = 0; i + 1 < Z.length; i++) for (let j = 0; j + 1 < n; j++) { const zm = (Z[i] + Z[i + 1]) / 2, m = mat(zm, j); if (!m) continue; const a = R[i][j], b = R[i][j + 1], c = R[i + 1][j + 1], d = R[i + 1][j], s = shade(zm, j); F.quad(m, a, b, c, d, s); F.quad(m, M(d), M(c), M(b), M(a), s); }
  for (const [k, m] of caps.entries()) if (m) { const r = R[k ? Z.length - 1 : 0], full = [...r, ...r.slice(1, -1).reverse().map(M)], c = [0, full.reduce((q, p) => q + p[1], 0) / full.length, r[0][2]]; full.forEach((p, i) => { const q = full[(i + 1) % full.length]; k ? F.tri(m, c, p, q) : F.tri(m, c, q, p); }); }
  return half;
}
/** 車輪（中心が原点、車軸が x）。r = 半径, w = 幅, side = 外を向く側 */
export function wheel(F, r, w, { rim = 'rim', spokes = 10, side = 1, block = 0, lip = 'rimS', hub = 'red', deep = 0.62, seg = 28 } = {}) {
  F.at([0, 0, 0], [0, 0, -HP * side], () => {   // ろくろの軸を +x（外側）へ
    const R = r * deep, h = w / 2; F.lathe('tyre', [[R, -h * 0.8], [r * 0.9, -h, 0.9], [r * 0.985, -h * 0.82, 1.1], [r, -h * 0.4], [r, h * 0.4], [r * 0.985, h * 0.82, 1.1], [r * 0.9, h, 1.2], [R * 1.03, h * 0.92, 0.8], [R, h * 0.75, 0.6]], { seg, cap: [0, 0] });
    if (block) for (let i = 0; i < (seg > 24 ? 22 : 18); i++) F.at([0, 0, 0], [0, (i / (seg > 24 ? 22 : 18)) * P2, 0], () => { for (const s of [-1, 1]) F.box('tyre', [0, s * h * 0.52, r + 0.012], [r * 0.17, h * 0.8, 0.06], { b: 0.001, rot: [0, 0, s * 0.35], shade: 1.15 }); });
    F.lathe('rim', [[R, -h * 0.8, 0.4], [R * 0.93, -h * 0.5, 0.5], [R * 0.93, h * 0.6, 0.7]], { seg: Math.min(24, seg), cap: [1, 0] }); F.lathe(lip, [[R * 0.93, h * 0.62, 0.8], [R * 1.0, h * 0.86, 1.1], [R * 1.03, h * 0.93, 1.2], [R * 0.97, h * 0.96, 1.2], [R * 0.9, h * 0.72, 0.8]], { seg, cap: [0, 0] });
    F.lathe('disc', [[R * 0.72, h * 0.0], [R * 0.72, h * 0.06]], { seg: 20 });
    for (let i = 0; i < spokes; i++) F.at([0, 0, 0], [0, (i / spokes) * P2, 0], () => F.box(rim, [0, h * 0.6, R * 0.5], [R * (spokes > 7 ? 0.1 : 0.22), h * 0.22, R * 0.92], { b: 0.006, rot: [-0.12, 0, 0], edge: 1.5 }));
    F.lathe(rim, [[R * 0.2, h * 0.4], [R * 0.2, h * 0.78], [R * 0.13, h * 0.84, 1.3]], { seg: 14 }); F.lathe(hub, [[R * 0.1, h * 0.84], [R * 0.08, h * 0.9]], { seg: 10 });
  });
}
/** 細いすき間の線（ドアの線など）。pts は車体の表面の点 */
export const seam = (F, pts, r = 0.004, mat = 'under') => F.tube(mat, pts, r, { seg: 4 });
