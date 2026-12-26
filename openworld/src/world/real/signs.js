// 本物の街の看板と、店の灯り（純ロジック）。店の名前は全部つくり物。[絵の番号, x, y, z, 幅, 高さ, 向き]
const LIGHT = [[1, 0.86, 0.66], [0.9, 0.96, 1], [1, 0.72, 0.5], [1, 0.9, 0.78]], TV = [[0.6, 0.8, 1], [1, 0.62, 0.86], [1, 0.8, 0.5]];
/** fronts = buildHouses が書きためた、店の表（busy = にぎやかさ、extra = 正面ではないが道に面した壁）。high = 地面の高さ */
const bill = (us, k) => { const n = us ? 10 : 6, i = Math.min(n - 1, Math.floor(k * n)); return i < 2 ? 'screen' + i : 'w' + (i - 2); };
export function buildSigns(fronts, us, high, light) {
  const arts = []; for (const f of fronts) {
    const B = f.busy || 0, yaw = Math.atan2(f.nx, f.nz), base = high(f.x, f.z), put = (id, along, out, y, w, h, turn = 0) => { const x = f.x - f.nz * along + f.nx * out, z = f.z + f.nx * along + f.nz * out; arts.push([id, x, y + base - high(x, z), z, w, h, yaw + turn]); };
    if (!f.extra && (f.door === 1 || f.door === 2)) for (let s = -f.len / 2 + 2; s < f.len / 2 - 1; s += 8) light(f.x + f.nz * -s + f.nx * 1.6, f.z + f.nx * s + f.nz * 1.6, LIGHT[Math.floor(f.k(50 + Math.round(s)) * 4)], 0.55, 7);
    if (f.ad) { put(bill(us, f.k(242)), 0, -1.52, f.h + 1.4 + f.ad / 2, f.ad, f.ad); light(f.x + f.nx, f.z + f.nz, TV[2], 0.25, 9); } const shop = f.door === 1 || B >= 1; if (!shop || f.len < 3.4) continue; const n = Math.max(1, Math.min(6, Math.floor(f.len / 9))), step = f.len / n;
    for (let i = 0; i < n; i++) { /* 1 階の店の名前は、壁の絵（facade-shop.js）が描く。ここは、その上に重ねる大きな看板 */ const own = f.door === 1 && !f.extra; if (f.k(60 + i) > (own ? (B >= 1 ? (us ? 0.3 : 0.55) : us ? 0.06 : 0.14) : B >= 1 ? 0.96 : us ? 0.8 : 0.86) || (own && f.h < f.G + 3)) continue; const w = Math.min(step * 0.86, us ? 5.6 : 5), h = w / 4; put('h' + Math.floor(f.k(70 + i) * 32), (i + 0.5) * step - f.len / 2, 0.16, own ? f.G + h * 0.5 + 0.12 : f.G - h * 0.5 + 0.22, w, h); }
    // 横に突き出した、たて長の看板（両面）。にぎやかな所は、両はしに、上まで重ねる
    const tall = (a, q, max) => { const h = us ? 3 : Math.min(4.4, (f.h - f.G) * 0.62), w = h / 4; if (h < 1.8) return; let y = f.G + 0.7 + h / 2; for (let i = 0; i < max && y + h / 2 < f.h - 0.4; i++, y += h + 0.35) { const id = 'v' + Math.floor(f.k(q + i) * 16); for (const t of [1, -1]) put(id, a + t * 0.04, w / 2 + 0.12, y, w, h, (t * Math.PI) / 2); } };
    const near = f.near > 1 || f.extra, up = f.h > f.G + 4.6, p = B >= 1 ? (us ? 0.45 : 0.9) : us ? 0.16 : near ? 0.62 : 0.34; if (up && f.k(80) < p) { tall(f.len / 2 - 0.5, 81, B >= 1.5 && !us ? 4 : f.k(82) < 0.6 && !us ? 2 : 1); if (B >= 1.2 && f.len > 9 && f.k(88) < 0.6) tall(-f.len / 2 + 0.5, 100, us ? 1 : 3); }
    // 階ごとの看板（雑居ビル）
    if (!us && B >= 1 && f.len < 17 && f.len > 5 && f.h > 9 && f.h < 45) { const w = Math.min(f.len * 0.46, 4.8), h = w / 4, e = f.k(110) < 0.5 ? 1 : -1; for (let y = f.G + f.fh * 0.5, i = 0; y < f.h - 1 && i < 8; y += f.fh, i++) if (f.k(111 + i) < 0.3 + B * 0.17) put('h' + Math.floor(f.k(120 + i) * 32), e * (f.len / 2 - w / 2 - 0.3), 0.1, y + f.fh * 0.28, w, h); }
    // 大きな画面
    if (B >= 2.5) screens(f, put, light, us); else if (f.h > 14 && f.a > 90 && near && f.len > 6 && f.k(90) < (B >= 1.4 ? 0.2 + B * 0.16 : us ? 0.03 : f.h > 20 && f.h < 60 && f.a > 180 ? 0.1 : 0)) { const w = Math.min(B >= 1.6 ? 15 : 9, f.len * 0.74, (f.h - f.G - 1.5) * 0.9), y = Math.min(f.h - w * 0.5 - 0.6, f.G + 2.5 + w * 0.5 + f.k(92) * 9); put(bill(us, f.k(91)), 0, 0.18, y, w, w); if (B >= 1.4) light(f.x + f.nx * 5, f.z + f.nz * 5, TV[Math.floor(f.k(93) * 3)], 0.7, 16); }
  } return arts;
}
/** タイムズスクエアの壁: 下から上まで、大きさのちがう画面を並べる */
function screens(f, put, light, us) {
  const top = Math.min(f.h - 1, 62); let y = f.G + 1.2, i = 0; while (y < top - 5 && i < 7) { const n = Math.max(1, Math.min(4, Math.round(f.len / (8 + f.k(130 + i) * 9)))), w = (f.len - 0.8) / n - 0.5, h = Math.min(w, top - y); if (h < 4) break; const s = Math.min(w, h); for (let j = 0; j < n; j++) if (f.k(140 + i * 5 + j) < 0.86) put(bill(us, f.k(170 + i * 5 + j)), (j + 0.5) * (w + 0.5) - (n * (w + 0.5)) / 2, 0.2 + (j % 2) * 0.12, y + s / 2, s, s); y += s + 0.7 + f.k(200 + i) * 5; i++; }
  for (let s = -f.len / 2 + 5; s < f.len / 2; s += 12) light(f.x - f.nz * s + f.nx * 5, f.z + f.nx * s + f.nz * 5, TV[Math.floor(f.k(210 + Math.round(s)) * 3)], 1, 18);
}
