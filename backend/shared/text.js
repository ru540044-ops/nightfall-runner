// 文字列の整形と検証（制御文字を落とし、長さを制限する）
// eslint-disable-next-line no-control-regex
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
export const clean = (v, max) => (typeof v === 'string' ? v.replace(CTRL, '').trim().slice(0, max) : '');
export const isId = (v) => typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v);
export const isToken = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{43}$/.test(v);
// 戻り値: { ok:true, value } | { ok:false, error }
export const ok = (value) => ({ ok: true, value });
export const bad = (error) => ({ ok: false, error });
export const asInt = (v, lo, hi) => { const n = Number(v); return Number.isInteger(n) && n >= lo && n <= hi ? n : null; };
