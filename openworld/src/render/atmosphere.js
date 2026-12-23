// 空の色の計算（純ロジック）。空気の粒（青くちらす）と、ちり（白くにじむ）で日光がどう散るかを、光の道のりに沿って足し合わせる。
// 朝焼け・夕焼け・昼の青空・太陽の色が、太陽の高さだけから決まる。
const RG = 6360e3, RT = 6420e3, HR = 8000, HM = 1200, BR = [5.8e-6, 13.5e-6, 33.1e-6], OZ = [0.65e-6, 1.88e-6, 0.085e-6], G = 0.76;
const hit = (y, uy, R) => { const b = y * uy, d = b * b - y * y + R * R; return d < 0 ? -1 : -b + Math.sqrt(d); };

/** 高さ h（m）から、上向きの割合 uy の方へ抜ける光の残り [r, g, b]。地面にかくれる時は 0 */
export function transmit(h, uy, haze = 1, steps = 8) {
  const y = RG + h; if (uy < 0) { const m = y * Math.sqrt(1 - uy * uy); if (m < RG - 9000) return [0, 0, 0]; }
  const L = hit(y, uy, RT), ds = L / steps; let r = 0, m = 0; const ux = Math.sqrt(Math.max(0, 1 - uy * uy));
  for (let i = 0; i < steps; i++) { const s = (i + 0.5) * ds, k = Math.max(0, Math.hypot(ux * s, y + uy * s) - RG); r += Math.exp(-k / HR) * ds; m += Math.exp(-k / HM) * ds; }
  return [0, 1, 2].map((c) => Math.exp(-(BR[c] + OZ[c]) * r - 21e-6 * 1.1 * haze * m * 0.55));
}
/** 空の色。el = 見る高さ（ラジアン）、az = 太陽からの横の角度、sun = 太陽の高さ */
export function skyAt(el, az, sun, haze = 1, steps = 14) {
  const uy = Math.max(0.004, Math.sin(el)), uh = Math.sqrt(1 - uy * uy), sy = Math.sin(sun), sh = Math.cos(sun), mu = uh * sh * Math.cos(az) + uy * sy, y = RG + 30, L = hit(y, uy, RT);
  const pr = (3 / (16 * Math.PI)) * (1 + mu * mu), pm = ((3 / (8 * Math.PI)) * ((1 - G * G) * (1 + mu * mu))) / ((2 + G * G) * Math.pow(1 + G * G - 2 * G * mu, 1.5)), out = [0, 0, 0]; let or = 0, om = 0, prev = 0;
  for (let i = 0; i < steps; i++) {
    const e = ((i + 1) / steps) ** 2 * L, ds = e - prev, s = prev + ds * 0.5; prev = e; const px = uh * Math.cos(az) * s, pz = uh * Math.sin(az) * s, py = y + uy * s, R = Math.hypot(px, py, pz), h = Math.max(0, R - RG), dr = Math.exp(-h / HR) * ds, dm = Math.exp(-h / HM) * ds; or += dr * 0.5; om += dm * 0.5;
    const up = (px * sh + py * sy) / R, T = transmit(h, up, haze, 5);
    for (let c = 0; c < 3; c++) { const a = Math.exp(-(BR[c] + OZ[c]) * or - 21e-6 * haze * om * 0.6), ms = 0.055 * BR[c] * dr * Math.max(0, Math.min(1, (sun + 0.12) / 0.3)) + 0.02 * 21e-6 * haze * dm * Math.max(0, Math.min(1, (sun + 0.08) / 0.3)); out[c] += a * (T[c] * (BR[c] * dr * pr + 21e-6 * haze * dm * pm) + ms); }
    or += dr * 0.5; om += dm * 0.5;
  }
  return out.map((v) => v * 20);
}
/** 太陽の位置。hour 0..24、lat 緯度（度）、day 1 年の日 → { el 高さ, dir [x 東, y 上, z 南] } */
export function sunAt(hour, lat = 35.7, day = 105) {
  const dec = -0.4092 * Math.cos((6.28319 * (day + 10)) / 365), ha = ((hour - 12) / 24) * 6.28319, la = (lat * Math.PI) / 180, s = Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha);
  const e = -Math.cos(dec) * Math.sin(ha), n = Math.cos(la) * Math.sin(dec) - Math.sin(la) * Math.cos(dec) * Math.cos(ha); return { el: Math.asin(s), dir: [e, s, -n] };
}
/** 空の絵（横 = 太陽からの角度 0..180°、たて = 高さ 0..90°。地平線の近くを細かく）。Float32 RGBA */
export function skyTable(sun, haze = 1, W = 24, H = 28, out = new Float32Array(W * H * 4)) {
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const c = skyAt((j / (H - 1)) ** 2 * 1.5708, (i / (W - 1)) * Math.PI, sun, haze), o = (j * W + i) * 4; out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 1; }
  return out;
}
