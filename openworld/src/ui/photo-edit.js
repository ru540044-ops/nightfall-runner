// 写真の加工: フィルター 8 種と、文字入れ。色の計算は、点ごとの決まり（Safari の canvas には filter が無いため）
/** [名前, こさ, あざやかさ, 明るさ, 赤, 緑, 青, 黒のうすさ, ふちの暗さ, ざらつき] */
export const FILTERS = { none: ['そのまま', 1, 1, 0, 1, 1, 1, 0, 0, 0], vivid: ['あざやか', 1.14, 1.42, 4, 1.02, 1, 1, 0, 0, 0], film: ['フィルム', 0.94, 0.88, 6, 1.06, 1, 0.92, 14, 0.18, 9], mono: ['白黒', 1.22, 0, 0, 1, 1, 1, 0, 0.16, 6], dusk: ['夕ぐれ', 1.04, 1.18, 2, 1.18, 1, 0.8, 6, 0.12, 0], night: ['青い夜', 1.1, 0.9, -2, 0.84, 0.97, 1.22, 4, 0.24, 0], soft: ['ふんわり', 0.8, 0.96, 24, 1.03, 1, 1.02, 18, 0, 0], retro: ['レトロ', 0.96, 0.62, 4, 1.16, 1.03, 0.76, 22, 0.3, 14], crisp: ['くっきり', 1.32, 1.08, -2, 1, 1, 1, 0, 0.1, 0] };
/** 点の並び d（RGBA）を、その場で変える */
export function tone(d, w, h, key) {
  const f = FILTERS[key]; if (!f || key === 'none') return d; const [, con, sat, up, R, G, B, fade, vig, grain] = f, cx = w / 2, cy = h / 2, far = 1 / (cx * cx + cy * cy); let n = 1234567;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    let r = d[i] * R, g = d[i + 1] * G, b = d[i + 2] * B; const l = r * 0.299 + g * 0.587 + b * 0.114; r = (l + (r - l) * sat - 128) * con + 128 + up; g = (l + (g - l) * sat - 128) * con + 128 + up; b = (l + (b - l) * sat - 128) * con + 128 + up; if (fade) { const k = 1 - fade / 255; r = fade + r * k; g = fade + g * k; b = fade + b * k; }
    let v = 1; if (vig) { const dx = x - cx, dy = y - cy, q = (dx * dx + dy * dy) * far; v = 1 - vig * q * q * 1.6; } let e = 0; if (grain) { n = (Math.imul(n, 1103515245) + 12345) & 0x7fffffff; e = ((n >> 16) / 32768 - 0.5) * grain * 2; } d[i] = r * v + e; d[i + 1] = g * v + e; d[i + 2] = b * v + e;
  } return d;
}
export const SPOTS = [['top', '上'], ['mid', 'まん中'], ['low', '下']], INKS = [['white', '白'], ['black', '黒'], ['band', '帯']];
/** 文字を、幅に入るように折る。measure(文) → 幅 */
export function wrap(text, max, measure, lines = 3) { const out = []; let s = ''; for (const c of [...text]) { if (measure(s + c) > max && s) { out.push(s); s = c; if (out.length === lines) return out; } else s += c; } if (s) out.push(s); return out.slice(0, lines); }
function write(g, w, h, o) { const t = o.text.trim(); if (!t) return; const size = Math.round(w * 0.082), pad = size * 0.55; g.font = `800 ${size}px "Hiragino Sans", "Noto Sans JP", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = wrap(t, w * 0.86, (s) => g.measureText(s).width), H = L.length * size * 1.3, y0 = o.spot === 'top' ? h * 0.07 : o.spot === 'mid' ? (h - H) / 2 : h * 0.93 - H; if (o.ink === 'band') { g.fillStyle = 'rgba(12,16,22,0.72)'; g.fillRect(0, y0 - pad * 0.6, w, H + pad * 1.2); } g.lineJoin = 'round'; g.lineWidth = size * 0.17; L.forEach((s, i) => { const y = y0 + size * 1.3 * (i + 0.5); if (o.ink !== 'band') { g.strokeStyle = o.ink === 'black' ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.72)'; g.strokeText(s, w / 2, y); } g.fillStyle = o.ink === 'black' ? '#14181d' : '#fff'; g.fillText(s, w / 2, y); }); }
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
function paint(im, w, h, o) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); if (o.filter !== 'none') { const d = g.getImageData(0, 0, w, h); tone(d.data, w, h, o.filter); g.putImageData(d, 0, 0); } write(g, w, h, o); return c; }
/** 写真 s = { url, small } を加工して、新しい { url, small } にする */
export async function develop(s, o) { const [a, b] = await Promise.all([load(s.url), load(s.small)]), A = paint(a, a.naturalWidth, a.naturalHeight, o), B = paint(b, b.naturalWidth, b.naturalHeight, o); return { ...s, url: A.toDataURL('image/jpeg', 0.9), small: B.toDataURL('image/jpeg', 0.72) }; }
/** 加工の板（DOM）。done(新しい写真 | null) */
export function createEditor(s, done) {
  const el = (t, cls, x = '') => { const e = document.createElement(t); if (cls) e.className = cls; if (x) e.textContent = x; return e; }, btn = (cls, x, f) => { const b = el('button', cls, x); b.type = 'button'; b.addEventListener('pointerdown', (e) => e.stopPropagation()); b.addEventListener('click', f); return b; };
  const o = { filter: 'none', text: '', spot: 'low', ink: 'white' }, img = el('img'), side = el('div', 'after edit'), row = el('div', 'films'), text = el('input'), look = el('div', 'looks'); img.src = s.small; img.alt = '加工中の写真'; let base = null, wait = 0, busy = false;
  const show = () => { clearTimeout(wait); wait = setTimeout(() => { if (base) img.src = paint(base, base.naturalWidth, base.naturalHeight, o).toDataURL('image/jpeg', 0.8); }, 60); };
  const films = Object.entries(FILTERS).map(([k, f]) => { const c = el('canvas'), b = btn('', '', () => { o.filter = k; mark(); show(); }); c.width = 60; c.height = 75; b.append(c, el('span', '', f[0])); b.k = k; b.c = c; return b; }), mark = () => { for (const b of films) b.setAttribute('aria-pressed', b.k === o.filter); }; mark(); row.append(...films);
  load(s.small).then((im) => { base = im; for (const b of films) b.c.getContext('2d').drawImage(paint(im, 60, 75, { ...o, text: '', filter: b.k }), 0, 0); }).catch(() => {});
  text.type = 'text'; text.maxLength = 36; text.placeholder = '写真にのせる文字'; text.setAttribute('aria-label', '写真にのせる文字'); text.addEventListener('pointerdown', (e) => e.stopPropagation()); text.addEventListener('input', () => { o.text = text.value; show(); });
  const pills = (L, key) => L.map(([k, n]) => { const b = btn('', n, () => { o[key] = k; for (const q of look.children) if (q.key === key) q.setAttribute('aria-pressed', q.k === k); show(); }); b.key = key; b.k = k; b.setAttribute('aria-pressed', o[key] === k); return b; }); look.append(...pills(SPOTS, 'spot'), ...pills(INKS, 'ink'));
  side.append(row, text, look, btn('wide', 'やめる', () => done(null)), btn('main', 'できた', async () => { if (busy) return; busy = true; try { done(o.filter === 'none' && !o.text.trim() ? s : await develop(s, o)); } catch { done(null); } })); return [img, side];
}
