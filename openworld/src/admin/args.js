// コマンドの引数を調べる道具（純ロジック）
export const num = (s, a, b, whole = false) => { if (!/^-?\d+(\.\d+)?$/.test(String(s ?? ''))) return null; const v = Number(s); return v >= a && v <= b && (!whole || Number.isInteger(v)) ? v : null; };
export const onoff = (s) => (s === 'on' ? true : s === 'off' ? false : null), man = (n) => n * 10000;
/** 0〜1 個の引数がオン・オフのコマンドの形 */
export const toggle = (f) => ([a], A) => { const v = onoff(a); return v === null ? null : A[f](v); };
/** 引数が数 1 つのコマンドの形。none = 省いた時の数 */
export const number = (f, a, b, { whole = false, none } = {}) => ([q], A) => { const v = q === undefined && none !== undefined ? none : num(q, a, b, whole); return v === null ? null : A[f](v); };
/** 引数の無いコマンドの形 */
export const plain = (f) => (a, A) => A[f]();
