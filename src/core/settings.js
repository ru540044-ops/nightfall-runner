import { bus } from './events.js';
import { DIFFICULTY } from '../config/difficulty.js';

// ユーザー設定（localStorage `nightfall.settings.v1`）。壊れたデータ・容量エラーでも既定値で動く
export const SETTINGS_KEY = 'nightfall.settings.v1';
export const DEFAULTS = { difficulty: 'normal', lookSens: 1, volume: 0.8, ambience: 1, hints: true, tutorialDone: false, quality: 'auto' };
export const QUALITY = ['auto', 'low', 'mid', 'high'];
const RANGE = { lookSens: [0.4, 2.5], volume: [0, 1], ambience: [0, 1] };

export function sanitize(raw) {
  const s = { ...DEFAULTS };
  if (!raw || typeof raw !== 'object') return s;
  if (DIFFICULTY[raw.difficulty]) s.difficulty = raw.difficulty;
  for (const k in RANGE) if (typeof raw[k] === 'number' && Number.isFinite(raw[k])) s[k] = Math.min(RANGE[k][1], Math.max(RANGE[k][0], raw[k]));
  if (QUALITY.includes(raw.quality)) s.quality = raw.quality;
  if (typeof raw.hints === 'boolean') s.hints = raw.hints;
  if (typeof raw.tutorialDone === 'boolean') s.tutorialDone = raw.tutorialDone;
  return s;
}
export function createSettings(storage = globalThis.localStorage, emit = () => {}) {
  const safe = (fn, fb) => { try { return fn(); } catch { return fb; } };
  const data = sanitize(safe(() => JSON.parse(storage.getItem(SETTINGS_KEY)), null));
  return {
    data,
    get(k) { return data[k]; },
    set(k, v) {
      const next = sanitize({ ...data, [k]: v });
      if (next[k] === data[k]) return false;
      data[k] = next[k]; safe(() => storage.setItem(SETTINGS_KEY, JSON.stringify(data)));
      emit('settings:changed', { key: k, value: data[k] }); return true;
    },
    reset() { Object.assign(data, DEFAULTS); safe(() => storage.removeItem(SETTINGS_KEY)); emit('settings:changed', { key: '*', value: null }); },
  };
}
export const settings = createSettings(globalThis.localStorage, (n, d) => bus.emit(n, d));
export const diff = () => DIFFICULTY[settings.get('difficulty')] || DIFFICULTY.normal;
