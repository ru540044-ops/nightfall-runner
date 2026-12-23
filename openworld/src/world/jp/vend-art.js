// 自動販売機の印刷物の絵（1024 × 1024 の 1 枚）。会社・商品の名前は、全部この世界の架空のもの。
//   jh0-3 上の看板 512×72 ／ jp0-7 値札 512×28 ／ ja0-3 広告 256×168 ／ js0-3 横の大きな絵 256×594
export const VEND_ART = 1024;
export const VEND_MAKERS = [
  { name: 'ほむら炭酸', en: 'HOMURA SODA', a: '#e0202a', b: '#8c0c14', ink: '#ffffff', ad: ['しゅわっと、', '夜明けまで。'] },
  { name: 'しろくも乳業', en: 'SHIROKUMO MILK', a: '#ffffff', b: '#bfdcf0', ink: '#1f5fa8', ad: ['ひとくちで、', 'ふんわり。'] },
  { name: 'さざなみ水', en: 'SAZANAMI WATER', a: '#2a8ae0', b: '#0c3f86', ink: '#ffffff', ad: ['山の雪が、', '水になった。'] },
  { name: 'わかば茶房', en: 'WAKABA TEA', a: '#2f9a54', b: '#0c4a2c', ink: '#f6f0cc', ad: ['一番茶、', 'いかがです。'] },
];
const vpack = (x, y, w, h) => [x / VEND_ART, 1 - (y + h) / VEND_ART, w / VEND_ART, h / VEND_ART];
/** 絵の場所 [u, v, 幅, 高さ]（v は下から） */
export function vendRect(id) { const t = id[1], n = +id.slice(2); return t === 'h' ? vpack((n % 2) * 512, (n >> 1) * 72, 512, 72) : t === 'p' ? vpack((n % 2) * 512, 144 + (n >> 1) * 28, 512, 28) : t === 'a' ? vpack(n * 256, 258, 256, 168) : vpack(n * 256, 430, 256, 594); }
const FONT = (px, w = 900) => `${w} ${px}px "Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",sans-serif`;
/** 会社の印。(x, y) 中心、r 大きさ */
function emblem(c, n, x, y, r, ink) {
  c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = ink; c.strokeStyle = ink; c.lineWidth = 0.18; c.lineCap = 'round'; c.beginPath();
  if (n === 0) { c.moveTo(0, -1); c.bezierCurveTo(0.9, -0.2, 0.8, 0.9, 0, 0.95); c.bezierCurveTo(-0.9, 0.9, -0.8, 0.1, -0.3, -0.25); c.bezierCurveTo(-0.2, 0.05, -0.05, 0.1, 0.05, -0.1); c.bezierCurveTo(0.15, -0.4, 0.05, -0.7, 0, -1); c.fill(); }
  else if (n === 1) { for (const [a, b, q] of [[-0.45, 0.2, 0.42], [0.05, -0.12, 0.55], [0.55, 0.22, 0.38]]) { c.moveTo(a + q, b); c.arc(a, b, q, 0, 7); } c.rect(-0.5, 0.15, 1.1, 0.46); c.fill(); }
  else if (n === 2) { for (let k = 0; k < 3; k++) { const q = -0.5 + k * 0.5; c.moveTo(-0.9, q); c.bezierCurveTo(-0.5, q - 0.5, -0.2, q + 0.4, 0.1, q); c.bezierCurveTo(0.4, q - 0.4, 0.6, q + 0.2, 0.9, q - 0.05); } c.stroke(); }
  else { for (const s of [-1, 1]) { c.moveTo(0, 0.8); c.bezierCurveTo(s * 1.1, 0.5, s * 1.1, -0.5, s * 0.7, -0.9); c.bezierCurveTo(s * 0.2, -0.6, s * 0.05, 0, 0, 0.8); } c.fill(); }
  c.restore();
}
/** ペットボトルか缶の絵 */
function bottle(c, x, y, h, body, label, ink, text) {
  const w = h * 0.34, g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)');
  const path = () => { c.beginPath(); c.moveTo(x - w * 0.18, y - h * 0.96); c.lineTo(x + w * 0.18, y - h * 0.96); c.bezierCurveTo(x + w * 0.2, y - h * 0.82, x + w / 2, y - h * 0.8, x + w / 2, y - h * 0.66); c.lineTo(x + w / 2, y - h * 0.04); c.quadraticCurveTo(x + w / 2, y, x + w * 0.4, y); c.lineTo(x - w * 0.4, y); c.quadraticCurveTo(x - w / 2, y, x - w / 2, y - h * 0.04); c.lineTo(x - w / 2, y - h * 0.66); c.bezierCurveTo(x - w / 2, y - h * 0.8, x - w * 0.2, y - h * 0.82, x - w * 0.18, y - h * 0.96); c.closePath(); };
  c.save(); path(); c.fillStyle = body; c.fill(); c.clip(); c.fillStyle = label; c.fillRect(x - w, y - h * 0.62, w * 2, h * 0.36); c.fillStyle = ink; c.font = FONT(w * 0.36); c.save(); c.translate(x, y - h * 0.44); c.fillText(text, 0, 0); c.restore(); c.fillStyle = g; c.fillRect(x - w, y - h, w * 2, h); c.restore(); c.fillStyle = ink === '#ffffff' ? label : '#ffffff'; c.fillRect(x - w * 0.21, y - h * 1.02, w * 0.42, h * 0.07);
}
const LOOK = [['#5a1a0a', '#e0202a', '#ffffff', '炭酸'], ['#f4ead8', '#3f86c8', '#ffffff', 'ミルク'], ['#c8e8f4', '#1c6fc0', '#ffffff', '雪水'], ['#94a83c', '#0f5a34', '#f6f0cc', '一番茶']];
export function drawVendArt(c) {
  c.textAlign = 'center'; c.textBaseline = 'middle'; const grad = (x, y, w, h, a, b, side = 0) => { const g = side ? c.createLinearGradient(x, y, x + w, y) : c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y, w, h); };
  VEND_MAKERS.forEach((m, n) => {
    { const x = (n % 2) * 512, y = (n >> 1) * 72; grad(x, y, 512, 72, m.a, m.b); emblem(c, n, x + 64, y + 36, 25, m.ink); c.fillStyle = m.ink; c.font = FONT(43); c.fillText(m.name, x + 250, y + 38, 290); c.font = FONT(14, 700); c.fillText(m.en, x + 446, y + 28, 120); c.fillText('DRINKS', x + 446, y + 48, 120); }
    { // 広告
      const x = n * 256, y = 258; c.save(); c.beginPath(); c.rect(x, y, 256, 168); c.clip(); grad(x, y, 256, 168, m.a, m.b); c.globalAlpha = 0.16; c.fillStyle = n === 1 ? '#1f5fa8' : '#ffffff'; for (let k = 0; k < 12; k++) { c.beginPath(); c.moveTo(x + 196, y + 96); c.arc(x + 196, y + 96, 240, k * 0.5236, k * 0.5236 + 0.24); c.fill(); } c.globalAlpha = 1;
      c.fillStyle = 'rgba(255,255,255,.28)'; for (let k = 0; k < 16; k++) { c.beginPath(); c.arc(x + 140 + ((k * 53) % 112), y + 12 + ((k * 37) % 146), 2 + (k % 4), 0, 7); c.fill(); } const L = LOOK[n]; bottle(c, x + 222, y + 158, 118, L[0], L[1], L[2], ''); bottle(c, x + 184, y + 164, 144, ...L);
      c.fillStyle = m.ink; c.textAlign = 'left'; c.font = FONT(25); c.fillText(m.ad[0], x + 12, y + 38, 148); c.fillText(m.ad[1], x + 12, y + 70, 148); c.font = FONT(13, 700); c.fillText(m.name, x + 38, y + 145); emblem(c, n, x + 22, y + 145, 10, m.ink); c.textAlign = 'center'; c.fillStyle = '#ffde2a'; c.beginPath(); c.arc(x + 100, y + 106, 21, 0, 7); c.fill(); c.fillStyle = '#c01818'; c.font = FONT(12); c.fillText('新発売', x + 100, y + 101); c.fillText('130円', x + 100, y + 115); c.restore();
    }
    { // 横の大きな絵: たて書きの名前と、大きな瓶
      const x = n * 256, y = 430, L = LOOK[n]; c.save(); c.beginPath(); c.rect(x, y, 256, 594); c.clip(); grad(x, y, 256, 594, m.a, m.b); c.globalAlpha = 0.14; emblem(c, n, x + 170, y + 430, 210, n === 1 ? '#3f86c8' : '#ffffff'); c.globalAlpha = 1; const T = [...m.name], p = Math.min(82, 400 / T.length); c.fillStyle = m.ink; c.font = FONT(p * 0.92); T.forEach((q, i) => c.fillText(q, x + 62, y + 118 + i * p)); emblem(c, n, x + 62, y + 46, 30, m.ink); bottle(c, x + 176, y + 566, 330, ...L); c.save(); c.translate(x + 236, y + 130); c.rotate(Math.PI / 2); c.fillStyle = m.ink; c.font = FONT(19, 700); c.fillText(m.en, 0, 0); c.restore(); c.fillStyle = m.ink; c.font = FONT(15, 700); c.fillText('あきかんは リサイクルへ', x + 100, y + 578, 170); c.restore();
    }
  });
  for (let i = 0; i < 8; i++) for (let q = 0; q < 8; q++) { const x = (i % 2) * 512 + q * 64, y = 144 + (i >> 1) * 28, hot = (i >= 4 && q > 4) || i === 7, sold = (i * 5 + q * 3) % 17 === 0; c.fillStyle = '#f7f9f9'; c.fillRect(x, y, 64, 28); c.fillStyle = hot ? '#d8242a' : '#1c6fd0'; c.fillRect(x + 1, y, 62, 11); c.fillStyle = '#ffffff'; c.font = FONT(9, 700); c.fillText(hot ? 'あったか〜い' : 'つめた〜い', x + 32, y + 6, 58); c.fillStyle = '#17191b'; c.font = FONT(13); c.fillText([130, 160, 120, 140, 150][(i + q * 2) % 5] + '円', x + 21, y + 20, 38); c.fillStyle = sold ? '#d83a2a' : '#2a8ae8'; c.fillRect(x + 43, y + 14, 17, 11); c.fillStyle = sold ? '#ffd8d0' : '#d4ecff'; c.fillRect(x + 45, y + 16, 13, 3); }
  return c;
}
