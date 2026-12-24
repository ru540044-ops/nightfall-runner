// 料理を作る道具（純ロジック）: 皿・どんぶり・ごはん・めん・衣・汁・おはし。原点 = 机の面、手前 = +z、単位 m
export const WH = 0xf6f4ee, INK = 0x24262a, LAC = 0x3a120e, SILVER = 0xd8dadc;
/** (x, z) にずらして f を作る */
export const on = (K, x, z, f, y = 0) => { K.M.at2(x, y, z, () => f(K)); return K; };
export const plate = (K, r, c = WH) => K.l(0, 0, 0, [[r * 0.55, 0], [r * 0.6, 0.006], [r, 0.02], [r * 0.985, 0.025], [r * 0.6, 0.012], [0, 0.012]], c, 'gloss', 28);
/** 四角い皿 */
export const dish = (K, w, d, c = WH, l = 'gloss') => K.s(0, 0, 0, w, 0.012, d, c, 0.005, l).b(0, 0.012, d / 2 - 0.004, w, 0.005, 0.006, c, l).b(0, 0.012, -d / 2 + 0.004, w, 0.005, 0.006, c, l).b(w / 2 - 0.004, 0.012, 0, 0.006, 0.005, d, c, l).b(-w / 2 + 0.004, 0.012, 0, 0.006, 0.005, d, c, l);
/** どんぶり。top = 中身の面の高さの割合 */
export const bowl = (K, r, h, c, soup, top = 0.8, l = 'gloss') => K.l(0, 0, 0, [[r * 0.45, 0], [r * 0.46, 0.008], [r * 0.8, h * 0.45], [r, h], [r * 0.96, h], [r * 0.9, h * top]], c, 'gloss', 30).l(0, h * top, 0, [[r * 0.93, 0], [0, 0.0008]], soup, l, 30);
/** 湯のみ・コップ。liquid = 中の色 */
export const cup = (K, r, h, c, liquid, l = 'gloss') => K.l(0, 0, 0, [[r * 0.82, 0], [r * 0.9, h * 0.3], [r, h], [r * 0.92, h], [r * 0.9, h * 0.84]], c, l, 22).l(0, h * 0.85, 0, [[r * 0.91, 0], [0, 0.0006]], liquid, 'gloss', 22);
/** n 個を、うず巻きに散らす。f(x, z, i, a) */
export const scatter = (n, r, f) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * Math.sqrt((i + 0.3) / n); f(Math.sin(a) * q, Math.cos(a) * q, i, a); } };
export const leaf = (K, x, y, z, s, c, a) => K.b(x, y, z, 0.05 * s, 0.004, 0.028 * s, c, 'flat', [Math.sin(a * 3) * 0.6, a, Math.cos(a * 5) * 0.6]);
/** ごはんの山（粒つき） */
export const rice = (K, r, h, y = 0, c = 0xfdfaf0) => { K.l(0, y, 0, [[r * 0.94, 0], [r, h * 0.3], [r * 0.82, h * 0.7], [r * 0.45, h * 0.94], [0, h]], c, 'flat', 22); scatter(40, r * 0.86, (x, z, i, a) => K.b(x, y + h * (1 - 0.72 * ((x * x + z * z) / (r * r))) - 0.002, z, 0.003, 0.0026, 0.0072, c, 'flat', [0, a * 3, 0])); return K; };
/** めん。n 本を波の形に並べる */
export const noodles = (K, r, y, c, n = 14, t = 0.0024) => { for (let i = 0; i < n; i++) { const z = (i / (n - 1) - 0.5) * 2 * r * 0.84, w = Math.sqrt(Math.max(0.0001, r * r * 0.86 - z * z)), p = []; for (let k = 0; k <= 9; k++) p.push([-w + (k / 9) * 2 * w, y + Math.sin(k * 1.1 + i * 0.7) * t * 1.6, z + Math.sin(k * 0.8 + i) * t * 2.6]); K.t(p, t, c, 'gloss', 5); } return K; };
/** こんもり巻いためん（パスタ・焼きそば） */
export const nest = (K, r, h, c, n = 20, t = 0.0024, y = 0.012) => { K.l(0, y, 0, [[r * 0.86, 0], [r * 0.8, h * 0.4], [r * 0.4, h * 0.82], [0, h * 0.9]], c, 'gloss', 20); for (let i = 0; i < n; i++) { const u = i / n, q = r * (1 - u * 0.75), p = [], a0 = i * 1.9; for (let k = 0; k <= 9; k++) { const a = a0 + k * 0.42; p.push([Math.sin(a) * q * (0.9 + 0.12 * Math.sin(k * 1.7 + i)), y + h * (0.12 + u * 0.8) + Math.sin(k * 1.3 + i) * 0.003, Math.cos(a) * q * (0.9 + 0.12 * Math.cos(k * 1.3 + i))]); } K.t(p, t, c, 'gloss', 5); } return K; };
/** 衣のついた物（とんかつ・から揚げ・えびふらい） */
export const fry = (K, x, y, z, w, h, d, c = 0xc07a2e, r = 0.012) => { K.s(x, y, z, w, h, d, c, r, 'flat'); const n = Math.max(6, Math.round(w * d * 4200)); for (let i = 0; i < n; i++) K.b(x + Math.sin(i * 7.3) * w * 0.44, y + h * (0.9 + 0.08 * Math.sin(i * 3)), z + Math.cos(i * 4.1) * d * 0.44, 0.006, 0.004, 0.005, i % 3 ? 0xd8984a : 0xa8621e, 'flat', [i, i * 2, 0]); return K; };
/** せん切りの山（キャベツ・大根のつま） */
export const shred = (K, x, z, r, c, c2, y = 0.012, n = 26) => { scatter(n, r, (a, b, i) => K.b(x + a, y + (1 - (a * a + b * b) / (r * r)) * r * 0.7, z + b, 0.0024, 0.0024, 0.034, i % 3 ? c : c2, 'flat', [Math.sin(i) * 0.5, i * 1.3, 0])); return K; };
export const lemon = (K, x, y, z) => K.s(x, y, z, 0.034, 0.018, 0.018, 0xf4d83a, 0.008, 'gloss');
export const chops = (K, x, z, w = 0.22, turn = 0) => K.b(x, 0.004, z, turn ? 0.006 : w, 0.006, turn ? w : 0.006, 0x3a1a10, 'gloss').b(x + (turn ? 0.012 : 0), 0.004, z + (turn ? 0 : 0.012), turn ? 0.006 : w, 0.006, turn ? w : 0.006, 0x3a1a10, 'gloss');
export const fork = (K, x, z) => K.b(x, 0.002, z + 0.02, 0.012, 0.003, 0.14, SILVER, 'chrome').b(x, 0.002, z - 0.075, 0.024, 0.003, 0.05, SILVER, 'chrome');
export const spoon = (K, x, z) => K.b(x, 0.002, z + 0.02, 0.014, 0.003, 0.14, SILVER, 'chrome').s(x, 0.002, z - 0.07, 0.036, 0.006, 0.05, SILVER, 0.003, 'chrome');
/** 刺身 n 切れ（ななめに重ねる） */
export const slices = (K, x, y, z, c, n = 4, line = 0) => { for (let i = 0; i < n; i++) { K.b(x + i * 0.012, y, z, 0.007, 0.034, 0.05, c, 'gloss', [0, 0.12, -0.55]); if (line) for (let q = 0; q < 3; q++) K.b(x + i * 0.012 + 0.0035, y + 0.0015, z - 0.014 + q * 0.014, 0.0072, 0.032, 0.0022, line, 'flat', [0, 0.12, -0.55]); } return K; };
/** 焼き魚・塩焼き（丸ごと） */
export const fish = (K, x, y, z, len, c = 0xb07a4a, c2 = 0x6a4a34) => { const p = [], r = [], R = [0.25, 0.7, 0.95, 1, 0.9, 0.68, 0.42, 0.2]; for (let i = 0; i < 8; i++) { p.push([x - len / 2 + (i / 7) * len * 0.86, y + 0.016 + Math.sin(i * 0.9) * 0.003, z + Math.sin((i / 7) * Math.PI) * -0.012]); r.push(R[i] * len * 0.1); } K.t(p, r, c, 'gloss', 10); const e = x + len * 0.38; for (const s of [-1, 1]) K.b(e + 0.014, y + 0.012, z + s * 0.012, 0.036, 0.005, 0.016, c2, 'flat', [0, s * -0.5, 0]); for (let i = 0; i < 3; i++) K.b(x - len * 0.16 + i * len * 0.15, y + 0.016 + len * 0.093, z - 0.008, 0.006, 0.0024, len * 0.13, c2, 'flat', [0, 0.6, 0]); return K.s(x - len * 0.43, y + 0.018, z + 0.01, 0.007, 0.007, 0.005, 0xf4f0e0, 0.003, 'gloss'); };
/** ねぎ・ごま */
export const negi = (K, x, y, z, r = 0.024, n = 14) => { scatter(n, r, (a, b, i) => K.l(x + a, y + (i % 3) * 0.0026, z + b, [[0.0046, 0], [0.0046, 0.0036], [0.0026, 0.0036]], i % 3 ? 0x6ab04a : 0xd8f0b0, 'flat', 7)); return K; };
/** 木のおぼん・ぬりのおぼん */
export const tray = (K, w, d, c = LAC) => { K.b(0, 0, 0, w, 0.008, d, c, 'gloss'); for (const s of [-1, 1]) K.b(0, 0.008, (s * (d - 0.01)) / 2, w, 0.012, 0.01, c, 'gloss').b((s * (w - 0.01)) / 2, 0.008, 0, 0.01, 0.012, d, c, 'gloss'); return K; };
export const gohan = (K) => bowl(K, 0.058, 0.055, 0x2f4a6a, 0xfdfaf0, 0.8, 'flat') && rice(K, 0.05, 0.026, 0.042);
export const miso = (K) => { bowl(K, 0.056, 0.058, 0x5a1812, 0xb07a3a); for (let i = 0; i < 4; i++) K.s(-0.018 + (i % 2) * 0.03, 0.044, -0.014 + Math.floor(i / 2) * 0.026, 0.014, 0.008, 0.014, 0xf8f2e0, 0.003, 'gloss'); return negi(K, 0, 0.047, 0, 0.026, 9); };
/** つけもの */
export const pickles = (K) => { plate(K, 0.042, 0xdce4e0); for (let i = 0; i < 3; i++) K.l(-0.014 + i * 0.011, 0.013 + i * 0.002, -0.006, [[0.013, 0], [0.013, 0.005], [0, 0.0055]], 0xf0cc2a, 'gloss', 14); return K.s(0.012, 0.013, 0.014, 0.022, 0.01, 0.014, 0xb83a6a, 0.004, 'gloss').s(-0.01, 0.013, 0.016, 0.02, 0.01, 0.012, 0x4a7a3a, 0.004, 'gloss'); };
/** 氷の入ったコップの飲み物。c = 飲み物の色 */
export const drink = (K, c, h = 0.13, r = 0.034, top = 0) => { K.l(0, 0, 0, [[r * 0.8, 0], [r * 0.86, 0.004], [r, h * 0.86]], c, 'gloss', 20).l(0, h * 0.85, 0, [[r, 0], [r * 1.02, h * 0.15], [r * 0.97, h * 0.15], [r * 0.96, 0.002], [0, 0.002]], 0xe4eef0, 'gloss', 20); if (top) return K.l(0, h * 0.85, 0, [[r * 0.94, 0], [r * 0.9, 0.012], [r * 0.4, 0.03], [0, 0.034]], top, 'flat', 18); for (const [x, z, a] of [[-0.011, 0.004, 0.3], [0.011, -0.008, 1], [0.004, 0.014, 0.6]]) K.s(x, h * 0.83, z, 0.016, 0.016, 0.016, 0xeef6f8, 0.003, 'gloss'); return K.t([[0.006, h * 0.5, 0], [0.02, h * 1.36, -0.012]], 0.0032, 0xd8402e, 'gloss', 7); };
