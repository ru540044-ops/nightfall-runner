// プレイヤーの服装の見本（管理サイトの画面用）。表はゲーム側（external/nightfall-html/addons/outfit-core.js）と同じもの。単体テストで一致を確かめる。
export const OUTFIT_TIERS = ['petit', 'normal', 'full', 'head', 'admin', 'super', 'grand', 'over', 'creator'];
export const PART_LABEL = { ring: '足元の光の輪', shoulders: '肩当て', cape: 'マント', halo: '頭の光輪', wings: '光の羽根', ring2: '足元の大きな輪', crown: '冠', orbs: '周りを回る光の玉', coat: '金と黒の長いコート', eyes: '光る目', bigHalo: '背中の大きな光輪' };
export const STEP = { petit: ['ring'], normal: ['shoulders'], full: ['cape'], head: ['halo'], admin: ['wings'], super: ['ring2'], grand: ['crown'], over: ['orbs'], creator: ['coat', 'eyes', 'bigHalo'] };
export const TIER_COLOR = { petit: '#7be0ff', normal: '#7dff9a', full: '#ffb347', head: '#ff4d6d', admin: '#c07bff', super: '#5fe8ff', grand: '#ff7bd5', over: '#ff8a3d', creator: '#ffe45e' };
export function partsOf(tier) {
  const n = OUTFIT_TIERS.indexOf(tier) + 1; if (n <= 0) return [];
  const all = OUTFIT_TIERS.slice(0, n).flatMap((t) => STEP[t]);
  return all.includes('coat') ? all.filter((p) => p !== 'cape') : all;
}
const NS = 'http://www.w3.org/2000/svg';
// 正面の人型を、部品ごとの図形で描く（見本）。DOM の作成だけを使う（innerHTML は使わない）
export function outfitSvg(tier, doc = document) {
  const c = TIER_COLOR[tier] || '#cfd8e3', has = new Set(partsOf(tier)), svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 120 190'); svg.setAttribute('width', '96'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `服装の見本: ${partsOf(tier).map((p) => PART_LABEL[p]).join('、') || 'なし'}`);
  const add = (tag, a) => { const e = doc.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); svg.append(e); return e; };
  if (has.has('bigHalo')) add('ellipse', { cx: 60, cy: 62, rx: 38, ry: 38, fill: 'none', stroke: '#ffe45e', 'stroke-width': 3 });
  if (has.has('wings')) { add('polygon', { points: '40,70 8,50 14,108 42,100', fill: c, opacity: 0.55 }); add('polygon', { points: '80,70 112,50 106,108 78,100', fill: c, opacity: 0.55 }); }
  if (has.has('cape')) add('rect', { x: 36, y: 66, width: 48, height: 92, fill: c, opacity: 0.4 });
  if (has.has('coat')) { add('polygon', { points: '42,66 78,66 92,176 28,176', fill: '#0b0b10', stroke: '#ffe45e', 'stroke-width': 2 }); }
  else add('rect', { x: 42, y: 66, width: 36, height: 80, rx: 6, fill: '#3a4756' });
  add('circle', { cx: 60, cy: 50, r: 16, fill: '#4b5a6b' });
  if (has.has('eyes')) { add('circle', { cx: 53, cy: 50, r: 2.5, fill: '#ffe45e' }); add('circle', { cx: 67, cy: 50, r: 2.5, fill: '#ffe45e' }); }
  if (has.has('shoulders')) { add('rect', { x: 28, y: 62, width: 18, height: 10, rx: 3, fill: c }); add('rect', { x: 74, y: 62, width: 18, height: 10, rx: 3, fill: c }); }
  if (has.has('halo')) add('ellipse', { cx: 60, cy: 22, rx: 20, ry: 5, fill: 'none', stroke: c, 'stroke-width': 3 });
  if (has.has('crown')) for (let i = 0; i < 5; i++) add('polygon', { points: `${42 + i * 9},36 ${46 + i * 9},22 ${50 + i * 9},36`, fill: c });
  if (has.has('orbs')) for (const [x, y] of [[20, 90], [100, 100], [60, 130]]) add('circle', { cx: x, cy: y, r: 5, fill: c });
  if (has.has('ring2')) add('ellipse', { cx: 60, cy: 178, rx: 50, ry: 7, fill: 'none', stroke: c, 'stroke-width': 2, opacity: 0.5 });
  if (has.has('ring')) add('ellipse', { cx: 60, cy: 178, rx: 34, ry: 5, fill: 'none', stroke: c, 'stroke-width': 3 });
  return svg;
}
// 見本のカード: 図と、着ている部品の一覧。階級を選び直したら setTier で描き直す
export function outfitBox(tier, doc = document) {
  const box = doc.createElement('div'); box.className = 'row'; const txt = doc.createElement('p'); txt.className = 'muted'; txt.style.flex = '1 1 200px';
  const set = (t) => { const parts = partsOf(t); box.replaceChildren(outfitSvg(t, doc), txt); txt.textContent = parts.length ? `服装: ${parts.map((p) => PART_LABEL[p]).join('、')}` : '服装: なし（階級がありません）'; };
  set(tier || ''); box.setTier = set; return box;
}
