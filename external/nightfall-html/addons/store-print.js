// スーパーの「印刷物」の絵（1024×1024 の 1 枚）。看板・売り場の札・チラシ・自動販売機・商品のパッケージを、文字と図形で描く。
// 商品名はすべて架空。CELLS = 名前 → [左, 上, 幅, 高さ]（0〜1。上が 0）
const S = 1024, cell = (x, y, w, h) => [x / S, y / S, w / S, h / S], PK = [84, 112];
// 商品: [名前, 地の色, 帯の色, 文字の色, 絵, 種類]。種類 b=箱 c=缶やボトル t=トレー
export const PACKS = [
  ['シリアル', '#e8b23c', '#c4391f', '#fff', 'bowl', 'b'], ['カレー', '#8c2f1b', '#f0c64a', '#fff', 'bowl', 'b'], ['クッキー', '#f3e3c3', '#7a4a2a', '#5b3318', 'round', 'b'], ['チョコ', '#4a2418', '#d9a441', '#f7e3c0', 'grid', 'b'],
  ['ポテチ', '#f2d22e', '#d8362a', '#b3201a', 'chips', 'b'], ['お米', '#f6f3ea', '#c8372d', '#222', 'sun', 'b'], ['牛乳', '#f7fafc', '#2f74c0', '#1c4f8f', 'drop', 'b'], ['オレンジ', '#f58a1f', '#fff3d6', '#fff', 'fruit', 'b'],
  ['緑茶', '#3f7d3a', '#d8e6b2', '#fff', 'leaf', 'b'], ['とうふ', '#eef5fa', '#6aa7d8', '#2a4a72', 'grid', 'b'], ['食パン', '#f4dcae', '#b5672c', '#7a3d14', 'loaf', 'b'], ['洗剤', '#2f8fd6', '#f4f8fb', '#fff', 'bubbles', 'b'],
  ['ティッシュ', '#f3b9c8', '#ffffff', '#b2466a', 'round', 'b'], ['せんべい', '#d9b98a', '#3b2a20', '#2c1d14', 'round', 'b'], ['パスタ', '#1f4f9a', '#f3d06a', '#fff', 'lines', 'b'], ['コーヒー', '#2b1a12', '#b98a4a', '#f2dfc0', 'bowl', 'b'],
  ['みそ', '#b8772f', '#f6ecd6', '#4a2a10', 'sun', 'b'], ['ヨーグルト', '#fbfbfb', '#e4679a', '#c03a72', 'fruit', 'b'], ['納豆', '#e9e2cf', '#4c7a34', '#3a2a18', 'grid', 'b'], ['ガム', '#36b39a', '#ffffff', '#fff', 'lines', 'b'],
  ['牛肉', '#f4f4f2', '#a32222', '#222', 'meat', 't'], ['鶏肉', '#f4f4f2', '#e59a80', '#222', 'meat', 't'], ['さけ', '#f4f4f2', '#ee7a4c', '#222', 'fish', 't'], ['サラダ', '#f4f4f2', '#58a43c', '#222', 'salad', 't'], ['弁当', '#222222', '#e9e2cf', '#fff', 'bento', 't'],
  ['ツナ', '#2f6fae', '#f5f5f5', '#fff', 'fish', 'c'], ['トマト', '#c9281f', '#f5e7c8', '#fff', 'fruit', 'c'], ['コーン', '#f1c62f', '#3f8a3a', '#2c5f28', 'grid', 'c'], ['カップ麺', '#f5efe4', '#d42f24', '#b8201a', 'bowl', 'c'], ['コーラ', '#a3161a', '#ffffff', '#fff', 'lines', 'c'], ['炭酸水', '#bfe3ee', '#2f7fb8', '#1f5f94', 'bubbles', 'c'], ['お茶', '#5b8f3a', '#eef3d8', '#fff', 'leaf', 'c'], ['水', '#dff1fa', '#4a9fd8', '#2a6fa8', 'drop', 'c'],
];
export const CELLS = {
  sign: cell(0, 0, 1024, 224), aisle0: cell(0, 226, 254, 94), aisle1: cell(256, 226, 254, 94), aisle2: cell(512, 226, 254, 94), aisle3: cell(768, 226, 254, 94), aisle4: cell(0, 322, 254, 94), aisle5: cell(256, 322, 254, 94), enter: cell(512, 322, 254, 94), reg: cell(768, 322, 254, 94),
  vend: cell(0, 418, 140, 252), flyer0: cell(144, 418, 178, 252), flyer1: cell(326, 418, 178, 252), flyer2: cell(508, 418, 178, 252), price: cell(690, 418, 120, 60), sale: cell(690, 482, 120, 60),
};
PACKS.forEach((p, i) => { CELLS['p' + i] = cell(2 + (i % 12) * 85, 674 + Math.floor(i / 12) * 114, PK[0], PK[1]); });
export const packsOf = (kind) => PACKS.map((p, i) => [p[5], i]).filter((x) => x[0] === kind).map((x) => x[1]);

const FONT = '"Hiragino Kaku Gothic ProN","Hiragino Sans","Noto Sans JP","Yu Gothic",Meiryo,sans-serif';
export function drawAtlas(c) {
  c.width = c.height = S; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d8d8d4'; g.fillRect(0, 0, S, S);
  const R = (n) => CELLS[n].map((v) => v * S), box = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); }, text = (s, x, y, size, f, max, w = 800) => { g.font = `${w} ${size}px ${FONT}`; g.fillStyle = f; g.fillText(s, x, y, max); }, disc = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  { // 屋上の看板
    const [x, y, w, h] = R('sign'); box(x, y, w, h, '#0f2a63'); box(x, y + h - 26, w, 26, '#e0262c'); box(x, y + h - 32, w, 6, '#ffffff'); disc(126, 98, 76, '#ffffff'); disc(126, 98, 66, '#e0262c'); text('S', 126, 104, 112, '#fff', 100, 900); text('SUPER', 500, 100, 158, '#ffffff', 560, 900); text('食料品', 898, 66, 56, '#ffe27a', 200); text('日用品', 898, 132, 56, '#ffe27a', 200);
  }
  [['青果', '#2f8f3f'], ['お肉・お魚', '#b52a2a'], ['牛乳・飲料', '#2b72b8'], ['お菓子', '#d97a1c'], ['お惣菜', '#8a4a9c'], ['日用品', '#3a8a8a']].forEach(([s, f], i) => { const [x, y, w, h] = R('aisle' + i); box(x, y, w, h, f); box(x, y + h - 10, w, 10, 'rgba(255,255,255,.75)'); text(s, x + w / 2, y + h / 2 - 3, 48, '#fff', w - 20); });
  { const [x, y, w, h] = R('enter'); box(x, y, w, h, '#ffffff'); text('入口', x + 88, y + h / 2, 56, '#1b7a3a', 150); text('→', x + 200, y + h / 2, 60, '#1b7a3a', 80); }
  { const [x, y, w, h] = R('reg'); box(x, y, w, h, '#e0262c'); text('レジ・お買い物', x + w / 2, y + h / 2, 36, '#fff', w - 16); }
  { // 自動販売機
    const [x, y, w, h] = R('vend'); box(x, y, w, h, '#d5292b'); box(x + 8, y + 10, w - 16, 142, '#eef6ff'); const col = ['#a3161a', '#5b8f3a', '#2f7fb8', '#f58a1f', '#2b1a12', '#e4679a', '#f1c62f'];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const a = x + 14 + i * 16.4, b = y + 18 + r * 46; g.fillStyle = col[(i * 3 + r * 2) % 7]; g.fillRect(a, b + 5, 11, 26); g.fillStyle = '#ddd'; g.fillRect(a + 2, b, 7, 5); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(a + 1, b + 14, 9, 6); box(a, b + 33, 11, 4, r === 2 && i > 3 ? '#e0262c' : '#2b72b8'); }
    box(x + 8, y + 160, w - 16, 26, '#fff'); text('つめた〜い', x + 48, y + 173, 15, '#2b72b8', 76); box(x + 98, y + 164, 28, 18, '#222'); box(x + 104, y + 192, 16, 6, '#111'); box(x + 14, y + 206, w - 28, 34, '#1a1a1c'); box(x + 18, y + 210, w - 36, 12, '#3a3a40');
  }
  [['本日の特売', '#e0262c', '#ffe27a', 'たまご'], ['新鮮やさい', '#2f8f3f', '#ffffff', '産地直送'], ['お買い得', '#f0b21c', '#c4201c', 'まとめ買い']].forEach(([t, f, k, s], i) => {
    const [x, y, w, h] = R('flyer' + i); box(x, y, w, h, '#fffdf4'); box(x, y, w, 66, f); text(t, x + w / 2, y + 34, 36, k, w - 12, 900); disc(x + 60, y + 126, 40, f); disc(x + 60, y + 126, 32, '#fff'); text('¥' + [98, 128, 298][i], x + 60, y + 128, 28, '#c4201c', 60, 900); disc(x + 132, y + 124, 26, ['#f3e0b8', '#7ab648', '#d9a441'][i]); disc(x + 118, y + 140, 20, ['#ecd09a', '#d4472f', '#a3161a'][i]);
    text(s, x + w / 2, y + 192, 30, '#333', w - 16); for (let r = 0; r < 2; r++) box(x + 18, y + 218 + r * 12, w - 36 - r * 40, 5, '#c9c2b0');
  });
  { const [x, y, w, h] = R('price'); box(x, y, w, h, '#fff'); text('¥128', x + w / 2, y + 32, 40, '#c4201c', 100, 900); } { const [x, y, w, h] = R('sale'); box(x, y, w, h, '#ffe22e'); text('特価', x + w / 2, y + 32, 42, '#d2201c', 100, 900); }
  PACKS.forEach((p, i) => pack(g, R('p' + i), p, i, { box, text, disc }));
  return c;
}
// 商品 1 つの絵
function pack(g, [x, y, w, h], [name, base, band, ink, art, kind], i, { box, text, disc }) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); box(x, y, w, h, base); const cx = x + w / 2, ay = y + h * 0.66;
  if (kind === 't') {   // トレー: 上から見た中身とラップの光
    box(x + 5, y + 5, w - 10, h - 10, art === 'bento' ? '#b9252a' : '#e6e6e2');
    if (art === 'bento') { box(x + 9, y + 9, 34, h - 18, '#f7f5ee'); disc(x + 26, y + 56, 6, '#c4201c'); box(x + 47, y + 9, 28, 40, '#c98b3c'); box(x + 47, y + 53, 28, 24, '#5fa03c'); box(x + 47, y + 81, 28, 22, '#f1c62f'); }
    else for (let k = 0; k < 16; k++) { const a = x + 12 + ((k * 37 + i * 13) % (w - 24)), b = y + 14 + ((k * 53) % (h - 30)); g.fillStyle = art === 'salad' ? ['#6cb545', '#a8d060', '#d4472f', '#f5f0d8'][k % 4] : band; g.globalAlpha = 0.75; g.beginPath(); g.ellipse(a, b, 17, 9, k, 0, 7); g.fill(); if (art !== 'salad') { g.strokeStyle = 'rgba(255,240,230,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(a - 12, b - 3); g.lineTo(a + 12, b + 2); g.stroke(); } g.globalAlpha = 1; }
    box(x + 14, y + 74, 56, 24, '#fff'); text(name, cx, y + 86, 19, '#222', 52); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x, y + 30); g.lineTo(x + 50, y); g.lineTo(x + 66, y); g.lineTo(x, y + 44); g.fill(); g.restore(); return;
  }
  const n = kind === 'c' ? 2 : 1, W = w / n; box(x, y, w, h * 0.1, band); box(x, y + h * 0.93, w, h * 0.07, band);
  for (let k = 0; k < n; k++) {
    const mx = x + W * (k + 0.5), r = W * 0.3;
    if (art === 'bowl') { disc(mx, ay, r, '#fff'); disc(mx, ay, r * 0.8, band); disc(mx - r * 0.2, ay - r * 0.2, r * 0.25, 'rgba(255,255,255,.5)'); } else if (art === 'fruit') { disc(mx, ay, r, band); disc(mx, ay, r * 0.75, base === '#fbfbfb' ? '#e23b4e' : '#ffb347'); box(mx - 1, ay - r * 1.2, 3, r * 0.5, '#3f7d3a'); } else if (art === 'sun') disc(mx, ay, r, band);
    else if (art === 'leaf' || art === 'drop') { g.fillStyle = band; g.beginPath(); g.ellipse(mx, ay, r * 0.55, r, art === 'leaf' ? 0.7 : 0, 0, 7); g.fill(); } else if (art === 'lines') for (let q = 0; q < 5; q++) box(mx - r, ay - r + q * r * 0.45, r * 2, r * 0.2, band); else if (art === 'bubbles') for (let q = 0; q < 8; q++) disc(mx - r + ((q * 13) % (r * 2)), ay - r + ((q * 19) % (r * 2)), 3 + (q % 3) * 2, band);
    else if (art === 'loaf') { box(mx - r, ay - r * 0.5, r * 2, r * 1.3, band); box(mx - r * 0.8, ay - r * 0.3, r * 1.6, r * 0.95, '#fbeccb'); } else for (let q = 0; q < 6; q++) disc(mx - r * 0.6 + (q % 3) * r * 0.6, ay - r * 0.4 + Math.floor(q / 3) * r * 0.8, r * 0.34, band);
    text(name, mx, y + h * 0.27, kind === 'c' ? 15 : 22, ink, W - 6, 900);
  }
  box(x, y + h * 0.38, w, 2, band); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 4, y, 7, h); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + w - 6, y, 6, h); g.restore();
}
