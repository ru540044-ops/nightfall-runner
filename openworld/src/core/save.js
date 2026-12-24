// セーブ（端末の中だけ）。形を変える時は MIGRATE を足す
export const KEY = 'ow-save-v1', VERSION = 1;
export const fresh = () => ({ v: VERSION, land: 'jp', at: null, yen: 30000, hour: 9.2, day: 1, weather: 'fair', who: 'manA', wear: { top: null, low: null }, owned: [], homes: [], stats: { km: 0, drive: 0, jobs: 0 }, set: { sense: 1, sound: 0.8, music: 0.6, radio: 'pop', tier: '', real: false, first: false, blood: true } });
const MIGRATE = {};
export function parse(text) { const b = fresh(); if (!text) return b; try { let d = JSON.parse(text); if (!d || typeof d !== 'object') return b; while (d.v < VERSION && MIGRATE[d.v]) d = MIGRATE[d.v](d); if (d.v !== VERSION) return b; return { ...b, ...d, yen: Number.isFinite(d.yen) ? d.yen : b.yen, stats: { ...b.stats, ...d.stats }, set: { ...b.set, ...d.set }, wear: { ...b.wear, ...d.wear }, owned: Array.isArray(d.owned) ? d.owned : [], homes: Array.isArray(d.homes) ? d.homes : [] }; } catch { return b; } }
export const load = () => { try { return parse(localStorage.getItem(KEY)); } catch { return fresh(); } };
export const store = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
export const wipe = () => { try { localStorage.removeItem(KEY); localStorage.removeItem('ow-sns-v1'); localStorage.removeItem('ow-market-v1'); indexedDB.deleteDatabase('ow-clips-v1'); } catch { /* 使えない端末 */ } };
