// 本物の街のデータを取ってくる所: 一覧・土地の高さ・マス。画面のスレッドと Worker の両方で使う
import { gunzipSync } from 'three/addons/libs/fflate.module.js';
import { CELL, readCell } from './cell.js';
import { mend } from './ground.js';
import { setTerrain } from './terrain.js';

const W = 480, D = 520, KEEP = 10;
/** base = 街のデータのフォルダ（.../city/）。id = tokyo・newyork */
/** trim = 建物の表から、目印と重なる物をどける関数 */
export function createStore(base, id, get = (u) => fetch(u), trim = null) {
  const raw = async (f) => { const r = await get(`${base}${id}/${f}`); if (!r.ok) throw new Error(`街のデータが取れません（${f} ${r.status}）`); return new Uint8Array(await r.arrayBuffer()); }, unzip = async (f) => { const b = await raw(f); return b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b; }, words = (b) => new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.byteLength & ~1)));   // もう伸びて届いた時は、そのまま使う
  const cells = new Map(); let info = null, have = null, opened = null;
  const S = {
    get info() { return info; }, raw, unzip,
    /** 一覧と、土地の高さ */
    open() { return (opened ||= (async () => { const [a, b] = await Promise.all([get(`${base}${id}/index.json`).then((r) => { if (!r.ok) throw new Error('街の一覧が取れません'); return r.json(); }), unzip('relief.bin')]); info = a; have = new Set(a.cells); const { a0, b0, na, nb } = a.relief, d = words(b), h = new Float32Array(na * nb); for (let j = 0; j < nb; j++) { let v = 0; for (let i = 0; i < na; i++) h[j * na + i] = (v += d[j * na + i]) / 10; } setTerrain(id, { a0, b0, na, nb, h }); return info; })().catch((e) => { opened = null; throw e; })); },
    /** マス (i, j) の 100 区画。無い所は null */
    cell(i, j) { const k = i + '_' + j, c = cells.get(k); if (c) { cells.delete(k); cells.set(k, c); return c; } if (!have.has(i + ',' + j)) return Promise.resolve(null); const p = unzip(k + '.bin').then((b) => readCell(b, i * W, j * D)); p.catch(() => cells.delete(k)); cells.set(k, p); if (cells.size > KEEP) cells.delete(cells.keys().next().value); return p; },
    /** 区画 (n, t) */
    async chunk(n, t) { const i = Math.floor(n / CELL), j = Math.floor(t / CELL), c = await S.cell(i, j), q = c ? c[(t - j * CELL) * CELL + n - i * CELL] : null; if (q && !q.ok) { q.ok = 1; mend(q.g); if (trim) q.b = trim(q.b, n, t); } return q; },
  }; return S;
}
