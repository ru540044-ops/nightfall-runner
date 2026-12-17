// 調整値のスライダー（ゲームの SPEC から自動で作る）+ プリセット + 既定との差分
import { el, toast } from '../ui.js';
import { btn, row, slider } from './kit.js';
import { diffTune, pickTune, loadPresets, savePreset, deletePreset, applicable, cleanName } from './presets.js';

export function tunePanel(ctx, storage = localStorage) {
  const say = ctx.say, send = (c) => ctx.send(c); let spec = [], base = {}, cur = {}; const sliders = new Map();
  const box = el('div', { class: 'dv-sliders' }), diffBox = el('div', { class: 'dv-diff' }), sel = el('select', { 'aria-label': 'プリセット' }), nameIn = el('input', { placeholder: 'プリセット名', maxlength: 24, 'aria-label': 'プリセット名' });
  const refreshList = () => { const p = loadPresets(storage); sel.replaceChildren(el('option', { value: '', text: '（プリセットを選ぶ）' }), ...Object.keys(p).map((k) => el('option', { value: k, text: k }))); };
  const showDiff = () => { const d = diffTune(cur, base, spec); diffBox.replaceChildren(el('b', { text: d.length ? `既定との差 ${d.length} 件` : '既定と同じ' }), ...d.map((x) => el('div', { class: 'sub', text: `${x.label}: ${x.from} → ${x.to}` }))); };
  const apply = async (key, v) => { const r = await send({ cmd: 'set', key, value: v }); if (r.ok) { cur[key] = v; showDiff(); } else say(r.msg, true); };
  ctx.onHello((h) => {
    spec = h.spec; if (!Object.keys(base).length) base = pickTune(h.tune, spec); cur = pickTune(h.tune, spec); sliders.clear();
    const groups = {}; for (const s of spec) (groups[s[5]] ||= []).push(s);
    box.replaceChildren(...Object.entries(groups).map(([g, list]) => el('fieldset', {}, el('legend', { text: g }), ...list.map((s) => { const w = slider({ key: s[0], label: s[1], min: s[2], max: s[3], step: s[4], value: cur[s[0]] ?? s[2], onChange: (v) => apply(s[0], v) }); sliders.set(s[0], w); return w; }))));
    showDiff();
  });
  // 変わるものだけを、まとめて送る（1 件ずつ返事を待つと、重いゲームでは遅い）
  const applyAll = async (values) => { const list = applicable(values, spec).filter(([k, v]) => Math.abs((cur[k] ?? NaN) - v) > 1e-9 || cur[k] === undefined); await Promise.all(list.map(async ([k, v]) => { await apply(k, v); sliders.get(k)?.set(v); })); say(`${list.length} 件を適用しました`); };
  refreshList();
  return [
    row(sel, btn('呼び出す', () => { const v = loadPresets(storage)[sel.value]; if (v) applyAll(v); else say('プリセットを選んでください', true); }), btn('削除', () => { if (sel.value) { deletePreset(storage, sel.value); refreshList(); } })),
    row(nameIn, btn('今の値を保存', () => { const n = savePreset(storage, nameIn.value, cur); if (!n) return say('名前を入れてください', true); refreshList(); sel.value = cleanName(n); say(`「${n}」を保存しました`); })),
    row(btn('既定に戻す', () => applyAll(base)), btn('JSON をコピー', async () => { try { await navigator.clipboard.writeText(JSON.stringify(cur, null, 2)); toast('コピーしました'); } catch { toast('コピーできませんでした', true); } })),
    diffBox, box,
  ];
}
