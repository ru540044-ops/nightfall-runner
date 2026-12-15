// localStorage セーブ。壊れたデータ・容量エラー・旧バージョンでも落ちない
export const SAVE_KEY = 'nightfall.save.v1';
export const SAVE_VERSION = 1;

export function newState() {
  return {
    v: SAVE_VERSION, chapter: 1, main: { idx: 0, p: 0 },
    flags: { faction: null, jin: null, kana: null, final: null },
    counters: { batteries: 0, gens: 0, supplies: 0, kills: 0 },
    side: { active: {}, done: {}, seen: {} }, logs: {}, used: {}, ended: null,
    cp: null, // チェックポイント [x,y,z]（章の途中再開位置。null なら章の開始地点）
  };
}
// 将来の互換用。バージョンごとに変換を追加する
const MIGRATIONS = {};
export function migrate(raw) {
  if (!raw || typeof raw !== 'object') return null;
  let s = raw, guard = 0;
  while (s.v !== SAVE_VERSION && guard++ < 20) { const f = MIGRATIONS[s.v]; if (!f) return null; s = f(s); }
  const base = newState();
  return {
    ...base, ...s,
    main: { ...base.main, ...(s.main || {}) }, flags: { ...base.flags, ...(s.flags || {}) },
    counters: { ...base.counters, ...(s.counters || {}) },
    side: { active: { ...(s.side?.active || {}) }, done: { ...(s.side?.done || {}) }, seen: { ...(s.side?.seen || {}) } },
    logs: { ...(s.logs || {}) }, used: { ...(s.used || {}) },
  };
}
export function createSaveStore(storage = globalThis.localStorage, key = SAVE_KEY) {
  const safe = (fn, fallback) => { try { return fn(); } catch { return fallback; } };
  return {
    has() { return safe(() => !!storage.getItem(key) && !!this.load(), false); },
    load() { return safe(() => { const t = storage.getItem(key); return t ? migrate(JSON.parse(t)) : null; }, null); },
    save(state) { return safe(() => { storage.setItem(key, JSON.stringify(state)); return true; }, false); },
    clear() { safe(() => storage.removeItem(key)); },
  };
}
