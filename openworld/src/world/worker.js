// 街の区画を、画面のスレッドの外で作る
import { farTile, nearChunk } from './chunk.js';
import { buildHorizon } from './horizon.js';
import { createJp } from './jp/index.js';
import { createUs } from './us/index.js';
import { setScans } from './jp/props.js';

const LANDS = { jp: createJp, us: createUs }; let land = null, id = '';
const bufs = (o) => { const out = []; for (const g of [o.solid, o.leaf]) if (g) out.push(g.pos.buffer, g.nor.buffer, g.uv.buffer, g.col.buffer, g.idx.buffer); if (o.solids) out.push(o.solids.buffer, o.lights.buffer); return out; };
self.onmessage = ({ data: d }) => {
  if (d.scans) setScans(d.scans); if (d.land && d.land !== id) { id = d.land; land = LANDS[id](); } if (!d.job) return;
  if (d.job === 'horizon') { const h = buildHorizon(id); return void self.postMessage({ job: 'horizon', key: '', land: id, ...h }, [h.pos, h.nor, h.kind, h.more, h.log, h.idx, h.box.at, h.box.size, h.box.info].map((a) => a.buffer)); }
  try { const r = d.job === 'near' ? nearChunk(land, d.a, d.b) : farTile(land, d.a, d.b); r.job = d.job; r.key = d.a + ',' + d.b; r.land = id; self.postMessage(r, bufs(r)); } catch (e) { self.postMessage({ job: d.job, key: d.a + ',' + d.b, land: id, error: String((e && e.stack) || e) }); }
};
