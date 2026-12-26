// 保存と読み込み（localStorage）。項目は足すだけ
export const KEY = 'shogun-save-v1';
export function save(s, store = globalThis.localStorage) {
  const data = { ...s, events: [], shots: [], map: { tiles: Array.from(s.map.tiles), amount: Array.from(s.map.amount), version: s.map.version },
    units: s.units.map(({ target, ...u }) => u), foes: s.foes.map(({ target, wall, ...f }) => f) };
  try { store.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
}
export function load(store = globalThis.localStorage) {
  try {
    const d = JSON.parse(store.getItem(KEY));
    if (!d?.map?.tiles || !d.res || !d.buildings || d.over) return null;
    d.map.tiles = Uint8Array.from(d.map.tiles); d.map.amount = Uint8Array.from(d.map.amount);
    // 前の版の保存には、敵の陣が無い
    d.camp ??= null; d.campTimer ??= 5; d.shots = []; d.events = [];
    return d;
  } catch { return null; }
}
export const clear = (store = globalThis.localStorage) => { try { store.removeItem(KEY); } catch { /* 保存できない端末 */ } };
