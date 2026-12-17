// 調整値のプリセット（管理サイトのブラウザに保存）。純ロジック部分は Node でテストする
const KEY = 'nr-admin-presets';
export const diffTune = (cur, base, spec) => spec.filter((s) => cur[s[0]] !== undefined && base[s[0]] !== undefined && Math.abs(cur[s[0]] - base[s[0]]) > 1e-9).map((s) => ({ key: s[0], label: s[1], from: base[s[0]], to: cur[s[0]] }));
export const pickTune = (cur, spec) => Object.fromEntries(spec.filter((s) => typeof cur[s[0]] === 'number').map((s) => [s[0], cur[s[0]]]));
export const cleanName = (n) => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24);
export function loadPresets(storage) { try { const v = JSON.parse(storage.getItem(KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } }
export function savePreset(storage, name, values) { const n = cleanName(name); if (!n) return null; const all = loadPresets(storage); all[n] = values; if (Object.keys(all).length > 30) delete all[Object.keys(all)[0]]; storage.setItem(KEY, JSON.stringify(all)); return n; }
export function deletePreset(storage, name) { const all = loadPresets(storage); delete all[name]; storage.setItem(KEY, JSON.stringify(all)); }
// 保存値を、仕様の範囲に収めて適用できる形にする（壊れた値・知らないキーは捨てる）
export function applicable(values, spec) {
  const out = []; for (const s of spec) { const v = values && values[s[0]]; if (typeof v === 'number' && Number.isFinite(v)) out.push([s[0], Math.min(s[3], Math.max(s[2], v))]); } return out;
}
