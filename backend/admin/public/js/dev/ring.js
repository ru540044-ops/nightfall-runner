// 固定長のリング（FPS の推移とログに使う）。古いものから順に捨てる
export function createRing(max) {
  const a = [];
  return { push(v) { a.push(v); if (a.length > max) a.shift(); return v; }, list: () => a.slice(), last: () => a[a.length - 1], clear() { a.length = 0; }, get size() { return a.length; } };
}
export const stats = (values) => { if (!values.length) return { min: 0, max: 0, avg: 0 }; let mn = Infinity, mx = -Infinity, s = 0; for (const v of values) { if (v < mn) mn = v; if (v > mx) mx = v; s += v; } return { min: mn, max: mx, avg: s / values.length }; };
