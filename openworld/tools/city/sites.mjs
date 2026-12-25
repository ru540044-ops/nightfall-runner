// 本物の街の、店・遊び場・公共の建物・家・充電器の場所を選ぶ道具。使い方: node openworld/tools/city/sites.mjs
//   行きたい所（経度・緯度）のまわりから、歩道に面した本物の壁を探して、src/world/real/sites.js を書き出す
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { WANT } from './sites-want.mjs';

const SRC = new URL('../../src/', import.meta.url), CITY = fileURLToPath(new URL('../../../external/nightfall-html/release/city/', import.meta.url)), use = (p) => import(new URL(p, SRC));
const open = async (u) => { const b = readFileSync(u); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), json: async () => JSON.parse(b) }; };
const { createStore } = await use('world/real/store.js'), { rasterOf, NW, STEP } = await use('world/real/ground.js'), { createBlock } = await use('world/real/front.js'), { local } = await use('world/real/geo.js'), { cutHouses } = await use('world/real/marks/index.js'), { readNet } = await use('world/real/net.js'), { createStreets } = await use('world/real/flow.js'), { createWay } = await use('world/real/way.js'), { curbPose } = await use('world/real/pilot.js'), { BEND } = await use('world/bend.js');
const W = 48, D = 52, r2 = (v) => Math.round(v * 100) / 100, out = {};
for (const id of ['tokyo', 'newyork']) {
  const st = createStore(CITY, id, open, (b) => cutHouses(id, b)); await st.open(); BEND.use(id); const cells = new Map(), used = [], res = { shop: [], fun: [], civic: [], home: [], air: [], charge: [] };
  const cell = async (n, t) => { const k = n + ',' + t; if (!cells.has(k)) { const c = await st.chunk(n, t); cells.set(k, c && { b: c.b, d: c.d, r: rasterOf(c.g, n * W, t * D) }); } return cells.get(k); };
  const kindAt = async (x, z) => { const n = Math.floor(x / W), t = Math.floor(z / D), c = await cell(n, t); return c ? c.r[Math.floor((z - t * D) / STEP) * NW + Math.floor((x - n * W) / STEP)] : -1; };
  /** 目当ての点から、いちばん近くて条件に合う壁 */
  async function front(x, z, o) {
    const n0 = Math.floor(x / W), t0 = Math.floor(z / D), q = Math.ceil((o.r || 90) / 48), L = []; for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) { const c = await cell(n0 + a, t0 + b); if (c) for (const h of c.b) if (h.y0 < 2) L.push(h); } let best = null;
    for (const h of L) {
      if (h.h < (o.h?.[0] ?? 7) || h.h > (o.h?.[1] ?? 400)) continue; const r = h.rings[0], N = r.length / 2; for (let i = 0; i < N; i++) {
        const e = (i + 1) % N, dx = r[e * 2] - r[i * 2], dz = r[e * 2 + 1] - r[i * 2 + 1], l = Math.hypot(dx, dz); if (l < (o.w?.[0] ?? 7)) continue; const nx = dz / l, nz = -dx / l, w = Math.min(l - 0.5, o.w?.[1] ?? 16), mx = (r[i * 2] + r[e * 2]) / 2, mz = (r[i * 2 + 1] + r[e * 2 + 1]) / 2, d = Math.hypot(mx - x, mz - z); if (d > (o.r || 90) || (best && d + 6 > best.d)) continue;
        if (used.some((u) => Math.hypot(u[0] - mx, u[1] - mz) < (o.gap ?? 26))) continue; let ok = true; const near = L.filter((p) => p !== h && Math.abs(p.rings[0][0] - mx) < 90 && Math.abs(p.rings[0][1] - mz) < 90), free = createBlock(near, mx - W / 2, mz - D / 2);
        for (const s of [-0.48, -0.24, 0, 0.24, 0.48]) for (const f of [0.8, 1.6, 2.4]) { const px = mx + (dx / l) * w * s + nx * f, pz = mz + (dz / l) * w * s + nz * f; if (free(px, pz)) ok = false; const k = await kindAt(px, pz); if (k === 1 && f < 2 || k === 5 || k === 4) ok = false; } if (!ok) continue; let walk = 0; for (let f = 1; f < 7; f += 0.5) if ((await kindAt(mx + nx * f, mz + nz * f)) === 2) walk++; if (walk < 3) continue;
        const up = (await Promise.all([-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => cell(Math.floor(mx / W) + a, Math.floor(mz / D) + b))))).filter(Boolean).some((c) => c.d.some((k) => k[2] && k[3].some((_, j) => j % 2 === 0 && Math.hypot(k[3][j] - mx - nx * 3, k[3][j + 1] - mz - nz * 3) < 7 && (k[4][j / 2] - BEND.high(mx, mz)) < 9))); if (up) continue; best = { d, x: mx, z: mz, yaw: Math.atan2(nx, nz), w, h: h.h };
      }
    } return best;
  }
  const net = readNet(await st.unzip('graph.bin')), S = createStreets(net, { us: id === 'newyork', high: BEND.high }); S.way = createWay(S, { high: BEND.high });
  for (const [kind, key, lon, lat, o = {}] of WANT[id]) {
    const [x, z] = local(id, lon, lat);
    if (kind === 'charge') { const bays = []; for (const s of [0, 1, 2, -1, 3, -2]) { if (bays.length >= 2) break; const p = curbPose(S, x, z, 0.95, s * 7.5); if (!p || (bays.length && Math.hypot(p.x - bays[0][0], p.z - bays[0][1]) < 6.5)) continue; if ((await kindAt(p.x, p.z)) !== 1) continue; bays.push([r2(p.x), r2(p.z), r2(p.yaw), r2(p.edge)]); } if (bays.length) res.charge.push([key, ...bays]); else console.log('無い', id, kind, key); continue; }
    if (kind === 'air') { let b = null; for (let r = 0; r < 60 && !b; r += 1) for (let a = 0; a < 24 && !b; a++) { const u = x + Math.cos(a * 0.2618) * r, v = z + Math.sin(a * 0.2618) * r; if ((await kindAt(u, v)) === 2 && (await kindAt(u + 1.6, v)) === 2 && (await kindAt(u - 1.6, v)) === 2 && (await kindAt(u, v + 1.6)) === 2 && (await kindAt(u, v - 1.6)) === 2) b = [u, v]; } used.push(b); res.air.push([key, r2(b[0]), r2(b[1]), o.yaw || 0]); continue; }
    const b = await front(x, z, o); if (!b) { console.log('無い', id, kind, key); continue; } used.push([b.x, b.z]); res[kind].push([key, r2(b.x), r2(b.z), r2(b.yaw), r2(b.w), r2(b.h), ...(o.name ? [o.name] : [])]); console.log(id, kind, key, 'ずれ', b.d.toFixed(0), '幅', b.w.toFixed(1), '高さ', b.h.toFixed(0));
  } out[id] = res;
}
const lines = Object.entries(out).map(([id, R]) => `  ${id}: {\n${Object.entries(R).map(([k, L]) => `    ${k}: [${L.map((q) => JSON.stringify(q).replaceAll('"', "'")).join(', ')}],`).join('\n')}\n  },`).join('\n');
writeFileSync(new URL('world/real/sites.js', SRC), `// 本物の街の、店・遊び場・公共の建物・家・空港行きの乗り場・充電器の場所（純データ）。道具 openworld/tools/city/sites.mjs が、本物の建物の壁と道から選んで書く。手で直さない\n//   shop fun civic home = [名前, x, z（壁のまん中）, 向き, 間口, 建物の高さ, 表に出す名前]　air = [名前, x, z, 向き]　charge = [名前, [x, z, 向き, 道のふちまで], …]\nexport const REAL_SITES = {\n${lines}\n};\n`);
