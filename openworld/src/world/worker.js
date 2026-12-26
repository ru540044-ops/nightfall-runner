// 街の区画を、画面のスレッドの外で作る
import { farTile, nearChunk } from './chunk.js';
import { buildHorizon } from './horizon.js';
import { createJp } from './jp/index.js';
import { createUs } from './us/index.js';
import { setScans } from './jp/props.js';
import { createReal } from './real/build.js';

let city = ''; const LANDS = { jp: createJp, us: createUs, tokyo: () => createReal('tokyo', city, createJp().shapes), newyork: () => createReal('newyork', city, createUs().shapes) }; let land = null, id = '';
const bufs = (o) => { const out = []; for (const g of [o.solid, o.leaf]) if (g) { out.push(g.pos.buffer, g.nor.buffer, g.uv.buffer, g.col.buffer, g.idx.buffer); if (g.ext) out.push(g.ext.buffer); } if (o.raster) out.push(o.raster.buffer); if (o.solids) out.push(o.solids.buffer, o.lights.buffer); if (o.walls) out.push(o.walls.buffer); return out; };
const KEYED = new Set(['near', 'far', 'mark']);
/** 本物の街: データを取ってから作る */
async function real(d, src) { const r = await src[d.job](d.a, d.b); r.job = d.job; r.key = KEYED.has(d.job) ? d.a + ',' + d.b : ''; r.land = src.id; self.postMessage(r, d.job === 'horizon' ? sheet(r) : d.job === 'marks' ? r.marks.flatMap((m) => bufs({ solid: m.pack })) : d.job === 'mark' ? bufs({ solid: r.pack }) : bufs(r)); }
const sheet = (h) => [h.pos, h.nor, h.kind, h.more, h.log, h.idx, h.box.at, h.box.size, h.box.info].map((a) => a.buffer);
self.onmessage = ({ data: d }) => {
  if (d.scans) setScans(d.scans); if (d.city) city = d.city; if (d.land && d.land !== id) { id = d.land; land = LANDS[id](); } if (!d.job) return;
  if (land.real) { const src = land; return void real(d, src).catch((e) => setTimeout(() => self.postMessage({ job: d.job, key: KEYED.has(d.job) ? d.a + ',' + d.b : '', land: src.id, error: String((e && e.stack) || e), again: 1 }), 1500)); }
  if (d.job === 'horizon') { const h = buildHorizon(id); return void self.postMessage({ job: 'horizon', key: '', land: id, ...h }, sheet(h)); }
  try { const r = d.job === 'near' ? nearChunk(land, d.a, d.b) : farTile(land, d.a, d.b); r.job = d.job; r.key = d.a + ',' + d.b; r.land = id; self.postMessage(r, bufs(r)); } catch (e) { self.postMessage({ job: d.job, key: d.a + ',' + d.b, land: id, error: String((e && e.stack) || e) }); }
};
