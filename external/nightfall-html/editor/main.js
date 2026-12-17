// UI の配線。状態は model、描画・入力は view、ここは DOM とボタンだけ
import { createModel, TOOLS } from './model.js';
import { createView } from './view.js';
import { SAMPLE, SPAWN_TYPES, ITEM_TYPES, LIMITS } from '../addons/map-schema.js';

const $ = (id) => document.getElementById(id);
const LABEL = { roof: '屋上', obstacle: '障害物', uv: 'UV', spawn: '湧き', item: 'アイテム', erase: '消す' };
const NAMES = { walker: 'バイター', runner: 'ランナー', crawler: '這い', armored: '装甲', bloater: '大型', shadow: '影', screw: 'ネジ', bandage: '包帯', medkit: '救急', uvcell: 'UV電池' };
const KEY = 'nr-custommap', DRAFT = 'nr-editor-draft';
const model = createModel();
const st = { tool: 'roof', top: 0, w: 6, d: 6, h: 1.2, r: 6, spawn: 'walker', item: 'bandage' };
let view;

const msg = (t, bad) => { const m = $('msg'); m.textContent = t; m.style.color = bad ? '#ff8a80' : ''; };
const save = () => { try { localStorage.setItem(DRAFT, model.toJSON(false)); } catch { /* 容量不足などは無視 */ } };
function refresh() {
  const c = model.counts();
  $('cnt').textContent = `屋上/障害物 ${c.blocks} · UV ${c.uv} · 湧き ${c.spawns} · 物 ${c.items}`;
  $('undo').disabled = !model.canUndo(); $('redo').disabled = !model.canRedo();
  view && view.need(); save();
}
function stepper(label, key, step, min, max, fmt = (v) => v) {
  const w = document.createElement('label'); w.append(label);
  const box = document.createElement('div'); box.className = 'st';
  const val = document.createElement('span'), dn = document.createElement('button'), up = document.createElement('button');
  dn.textContent = '−'; up.textContent = '＋'; dn.setAttribute('aria-label', `${label}を減らす`); up.setAttribute('aria-label', `${label}を増やす`);
  const set = (d) => { st[key] = Math.round(Math.min(max, Math.max(min, st[key] + d)) * 10) / 10; val.textContent = fmt(st[key]); };
  dn.onclick = () => set(-step); up.onclick = () => set(step); set(0);
  box.append(dn, val, up); w.append(box); return w;
}
function select(key, list) {
  const s = document.createElement('select');
  for (const t of list) { const o = document.createElement('option'); o.value = t; o.textContent = NAMES[t]; s.append(o); }
  s.value = st[key]; s.onchange = () => { st[key] = s.value; }; return s;
}
function props() {
  const p = $('props'); p.replaceChildren();
  const t = st.tool;
  if (t === 'roof' || t === 'obstacle') p.append(stepper('高さ', 'top', t === 'roof' ? 1 : 0.5, -10, 80, (v) => `${v}m`), stepper('幅', 'w', t === 'roof' ? 1 : 0.5, 0.5, 40, (v) => `${v}`), stepper('奥行', 'd', t === 'roof' ? 1 : 0.5, 0.5, 40, (v) => `${v}`));
  if (t === 'obstacle') p.append(stepper('厚み', 'h', 0.3, 0.3, 10, (v) => `${v}m`));
  if (t === 'uv') p.append(stepper('半径', 'r', 1, 2, 30, (v) => `${v}m`));
  if (t === 'spawn') p.append(select('spawn', SPAWN_TYPES));
  if (t === 'item') p.append(select('item', ITEM_TYPES));
  if (t === 'erase') p.append(Object.assign(document.createElement('label'), { textContent: '消したい物をタップ（物→湧き→UV→障害物→屋上の順）' }));
}
function tools() {
  const bar = $('tools'); bar.replaceChildren();
  for (const t of TOOLS) {
    const b = document.createElement('button'); b.textContent = LABEL[t]; b.className = st.tool === t ? 'on' : ''; b.setAttribute('aria-pressed', st.tool === t);
    b.onclick = () => { st.tool = t; tools(); props(); }; bar.append(b);
  }
}
function tap(x, z) {
  if (st.tool === 'erase') { model.erase(x, z); refresh(); return; }
  const r = model.place(st.tool, x, z, { top: st.top, w: st.w, d: st.d, h: st.h, r: st.r, type: st.tool === 'spawn' ? st.spawn : st.item });
  if (!r.ok) { alert(r.reason); return; }
  refresh();
}
// ---- 書き出し・読み込み（iOS Safari フォールバック付き）----
function copy(text) {
  const box = $('box');
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(() => true, () => legacy());
  return Promise.resolve(legacy());
  function legacy() { box.focus(); box.setSelectionRange(0, box.value.length); try { return document.execCommand('copy'); } catch { return false; } }
}
function download(name, text) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function sheet(title, hint, btns) {
  $('sheetT').textContent = title; $('sheetP').textContent = hint; $('msg').textContent = '';
  const row = $('sheetB'); row.replaceChildren();
  for (const [t, fn] of btns) { const b = document.createElement('button'); b.textContent = t; b.onclick = fn; row.append(b); }
  $('sheet').hidden = false;
}
const closeSheet = () => { $('sheet').hidden = true; };
function openExport() {
  $('box').value = model.toJSON(); $('box').readOnly = false;
  sheet('書き出し', 'ゲームの DEV パネル →「カスタムマップ」に貼り付けるか、「ゲームに送る」で保存します。', [
    ['コピー', async () => { $('box').select(); msg((await copy($('box').value)) ? 'コピーしました' : '長押しで全選択してコピーしてください', false); }],
    ['ファイル保存', () => { download(`${model.map.name || 'nightfall-map'}.json`, $('box').value); msg('保存を開始しました'); }],
    ['ゲームに送る', () => { try { localStorage.setItem(KEY, model.toJSON(false)); msg('保存しました。同じ場所で開いたゲームを再読み込みすると反映されます'); } catch { msg('この環境では保存できません。コピーを使ってください', true); } }],
    ['閉じる', closeSheet]]);
}
function applyText(text) {
  const r = model.load(text);
  if (!r.ok) { msg(r.error, true); return; }
  refresh(); view.need(); msg(r.warnings.length ? `読み込みました（${r.warnings.join(' / ')}）` : '読み込みました');
}
function openImport() {
  $('box').value = ''; $('box').placeholder = 'ここに JSON を貼り付け';
  sheet('読み込み', `JSON を貼り付けるか、ファイルを選びます（上限: 屋上/障害物 ${LIMITS.blocks}・UV ${LIMITS.uv}・湧き ${LIMITS.spawns}・アイテム ${LIMITS.items}）。`, [
    ['貼り付けた内容を読み込む', () => applyText($('box').value)],
    ['ファイルを選ぶ', () => $('file').click()],
    ['ゲームの保存を読む', () => { const s = localStorage.getItem(KEY); s ? applyText(s) : msg('保存されたマップがありません', true); }],
    ['閉じる', closeSheet]]);
}
function boot() {
  view = createView($('cv'), model, { onTap: tap, onCursor: (x, z) => { $('cur').textContent = `x ${x.toFixed(0)} / z ${z.toFixed(0)}`; } });
  tools(); props();
  try { const d = localStorage.getItem(DRAFT); if (d) model.load(d); } catch { /* 壊れた下書きは無視 */ }
  $('undo').onclick = () => { model.undo(); refresh(); }; $('redo').onclick = () => { model.redo(); refresh(); };
  $('sample').onclick = () => { model.load(SAMPLE); refresh(); view.center(0, -12); };
  $('clear').onclick = () => { if (confirm('配置をすべて消しますか？（元に戻せます）')) { model.clearAll(); refresh(); } };
  $('exp').onclick = openExport; $('imp').onclick = openImport;
  $('zoomIn').onclick = () => view.zoom(1.3); $('zoomOut').onclick = () => view.zoom(1 / 1.3); $('home').onclick = () => view.center(0, -8);
  $('file').onchange = async (e) => { const f = e.target.files[0]; if (f) { openImport(); applyText(await f.text()); } e.target.value = ''; };
  $('sheet').addEventListener('pointerdown', (e) => { if (e.target === $('sheet')) closeSheet(); });
  // iOS: ダブルタップ拡大・ピンチによるページ拡大を止める
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, (e) => e.preventDefault());
  let last = 0; document.addEventListener('touchend', (e) => { const n = Date.now(); if (n - last < 350 && e.target.id === 'cv') e.preventDefault(); last = n; }, { passive: false });
  refresh();
}
boot();
