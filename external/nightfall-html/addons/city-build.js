// 広げた街を画面に出す: 区画（2 × 2 マス）が読み込まれる時に、道・外周の壁・新しい場所の部品を、本体の部品置き場（kit）へ渡す。
// 形と材質は本体のものを使い回す（まとめて描けるので、描画の回数が増えない）。水面・赤い灯・色つきの光（neon）だけ、材質を 1 つずつ足す。
import { CX, CZ, GY, NEW, PLACES, open, roadAt } from './city-bounds.js';
import { byChunk, createParts, seeded } from './city-parts.js';
import { gantries, roadCell, wallCell } from './city-road.js';
import { airport } from './city-airport.js';
import { port } from './city-port.js';
import { factory } from './city-factory.js';
import { hospital } from './city-hospital.js';
import { forest } from './city-forest.js';
import { amuse } from './city-amuse.js';
import { mall } from './city-mall.js';
import { school } from './city-school.js';
import { stadium } from './city-stadium.js';
import { prison } from './city-prison.js';
import { base } from './city-base.js';
import { station } from './city-station.js';
import { power } from './city-power.js';
import { lab } from './city-lab.js';
import { grave } from './city-grave.js';
import { depart } from './city-depart.js';
import { outlet } from './city-outlet.js';
import { arcade } from './city-arcade.js';
import { aqua } from './city-aqua.js';
import { hotel } from './city-hotel.js';
import { cinema } from './city-cinema.js';
import { zoo } from './city-zoo.js';
import { onsen } from './city-onsen.js';
import { siteStyles } from './site-style.js';
import { lowMat } from './jp-layers.js';
import { isFine } from './jp-shapes.js';
import { roadSpots } from './city-spots.js';

const MAKERS = { airport, port, factory, hospital, forest, amuse, mall, school, stadium, prison, base, station, power, lab, grave, depart, outlet, arcade, aqua, hotel, cinema, zoo, onsen };
/** 全部の場所と案内板の部品。1 回だけ作って、区画ごとに分けておく */
export function cityParts() {
  const P = createParts(); for (const p of PLACES) MAKERS[p.id](P);
  gantries(P); siteStyles(P); roadSpots(P); return P;
}

// 錆びた金属の材質は、色が明るく出るので少し沈める
const tone = (c, m) => (m !== 'metal' ? c : (((c >> 16) * 0.76) << 16) | ((((c >> 8) & 255) * 0.76) << 8) | ((c & 255) * 0.76));

/** 葉の色（木の種類ごと） */
const LEAF = { leaf: [0x57713a, 0x788f47, 0x4a6638], sakura: [0xf2bccb, 0xf7d3dc, 0xe8a3b8], maple: [0xb5452f, 0xc9682f, 0x8f3426], ginkgo: [0xb9a83a, 0x8f9a3c, 0xcdb845] };
/** 部品の色のまま光る材質（本体の電灯は、どの色でも黄色く光るため） */
function neonMat(m) { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance += vColor.rgb * 1.25;\n#endif'); }; m.customProgramCacheKey = () => 'nr-neon'; return m; }

export function createBuilder({ three }) {
  let all = null, chunks = null, own = null;
  const parts = () => { if (!all) { all = cityParts(); chunks = byChunk(all.list, CX, CZ); } return all; };
  const mats = () => own || (own = {
    water: new three.Std({ color: 0xffffff, roughness: 0.16, metalness: 0.55 }), red: new three.Std({ color: 0xff6a4a, emissive: 0xff2a10, emissiveIntensity: 3.2 }),
    neon: neonMat(new three.Std({ color: 0xffffff, roughness: 0.5 })),
    cyl: new three.Cyl(1, 1, 1, 14), cone: new three.Cone(1, 1, 7),
  });
  const pipeRot = (a, b) => {   // y 軸を a→b へ向ける回転（Euler XYZ）
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1;
    return [Math.atan2(dz / L, dy / L), 0, -Math.asin(Math.max(-1, Math.min(1, dx / L)))];
  };
  function tree(kit, o, t) {
    const r = seeded(t.seed + 7), { put, plain } = kit, y = GY + (t.y0 || 0), h = t.h;
    put(o.cyl, plain, t.kind === 'pine' ? 0x4a3a2c : 0x5d4a38, t.x, y + h * 0.3, t.z, 0.13 + h * 0.014, h * 0.6, 0.13 + h * 0.014);
    if (t.kind === 'pine') {
      const c = [0x27422c, 0x2f4d30, 0x213a2a][Math.floor(r() * 3)];
      for (let k = 0; k < 4; k++) { const s = 1 - k * 0.2; put(o.cone, plain, c, t.x + (r() - 0.5) * 0.2, y + h * (0.34 + k * 0.17), t.z + (r() - 0.5) * 0.2, h * 0.24 * s, h * 0.3, h * 0.24 * s, [(r() - 0.5) * 0.12, r() * 3, (r() - 0.5) * 0.12]); }
      return;
    }
    const leaf = LEAF[t.kind] || LEAF.leaf, n = t.kind === 'sakura' ? 40 : 26;
    for (let k = 0; k < n; k++) { const a = r() * 6.28, q = Math.sqrt(r()) * h * (n > 26 ? 0.36 : 0.26); put(...kit.twig, leaf[k % 3], t.x + Math.cos(a) * q, y + h * (0.55 + r() * 0.42), t.z + Math.sin(a) * q, 1.15, 1.2, 1.15, [r() * 3, k, 0]); }
  }
  /** fine = 細かい形（jp-shapes.js）が別に描かれる区画。そちらが受け持つ部品は、ここでは置かない */
  function place(kit, list, ladder, ladders, fine = false) {
    const o = mats(), { put, box, solid, tuft } = kit, M = { plain: kit.plain, concrete: kit.concrete, metal: kit.rust, glass: kit.glass, lit: kit.lit, street: kit.street, beacon: kit.beacon, stone: kit.plain, red: o.red, water: o.water, neon: o.neon };
    for (const p of list) {
      if (fine ? p.low || isFine(p) : p.fine) continue;
      if (p.t === 'box' && p.m === 'stone' && p.r && p.w < 3) put(kit.stone, M.stone, p.c, p.x, GY + p.y, p.z, p.w / 2, p.h / 2, p.d / 2, p.r);   // 岩
      else if (p.t === 'box') put(box, M[lowMat(p.m)], tone(p.c, p.m), p.x, GY + p.y, p.z, p.w, p.h, p.d, p.r || undefined);
      else if (p.t === 'hill') put(kit.stone, M.stone, p.c, p.x, GY + p.y, p.z, p.w / 2, p.h, p.d / 2, p.r);   // 丸い土の山
      else if (p.t === 'solid') solid(p.x, GY + p.y, p.z, p.w, p.h, p.d);
      else if (p.t === 'pipe') { const { a, b } = p, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); put(o.cyl, M[lowMat(p.m || 'metal')], tone(p.c, p.m || 'metal'), p.x, GY + (a[1] + b[1]) / 2, p.z, p.r, L, p.r, pipeRot(a, b)); }
      else if (p.t === 'ladder') ladder(ladders, p.x, p.z, p.nx, p.nz, GY + p.top);
      else if (p.t === 'weed') for (let k = 0; k < 2; k++) put(...tuft, p.a < 0.4 ? 0x9a8c54 : p.a < 0.75 ? 0x6b7a44 : 0x54663a, p.x + k * 0.3, GY + 0.24 * p.h + 0.03, p.z + k * 0.22, 0.3 + p.h * 0.2, p.h, 0.3 + p.h * 0.2, [p.a - 0.5, k * 1.7, (p.a - 0.5) * 1.2]);
      else if (p.t === 'bush') { const r = seeded(p.seed), c = Math.floor(r() * 3); for (let k = 0; k < 9; k++) { const a = k * 0.7, q = p.h * (0.2 + r() * 0.55); put(...kit.twig, [0x5a6e3c, 0x7d8248, 0x4b5f36][(c + (k & 1)) % 3], p.x + Math.cos(a) * q, GY + p.h * (0.25 + r() * 0.4), p.z + Math.sin(a) * q, p.h * 0.62, p.h * 0.62, p.h * 0.62, [r() * 3, k, 0]); } }
      else if (p.t === 'tree') { tree(kit, o, p); const r = seeded(p.seed + 3); for (let k = 0; k < 5; k++) put(...tuft, r() < 0.5 ? 0x5c7340 : 0x46602f, p.x + (r() - 0.5) * 7, GY + (p.y0 || 0) + 0.2, p.z + (r() - 0.5) * 7, 0.2, 0.5 + r() * 0.6, 0.2, [r() - 0.5, 0, r() * 1.6 - 0.8]); }
    }
  }
  return {
    parts, place,
    /** その区画の、集落の飾り（日本の町 4 つ） */
    extra: (n, t) => { parts(); return chunks.get(n + ',' + t) || []; },
    /** 区画 (n, t) を組み立てる。kit = 本体の部品置き場、ladder = はしごを作る関数、uv = UV 拠点の形を置く関数 */
    chunk(kit, n, t, { ladder, ladders, uv }) {
      if (Math.abs(n * 2 + 0.5) < 40 && Math.abs(t * 2 + 0.5) < 37) return 0;   // もとの街には何も足さない
      parts(); const list = [];
      for (let i = n * 2; i < n * 2 + 2; i++) for (let j = t * 2; j < t * 2 + 2; j++) {
        if (Math.abs(i) > NEW.i || Math.abs(j) > NEW.j) continue;
        const r = open(i, j) && roadAt(i, j) ? roadCell(i, j) : null; if (r) list.push(...r);
        if (Math.abs(i) === NEW.i || Math.abs(j) === NEW.j) list.push(...wallCell(i, j));
      }
      list.push(...(chunks.get(n + ',' + t) || [])); if (list.length) place(kit, list, ladder, ladders);
      for (const p of PLACES) if (Math.floor((p.pad[0] + 12) / 48) === n && Math.floor((p.pad[1] + 13) / 52) === t) uv(p.pad[0], GY, p.pad[1]);
      return list.length;
    },
  };
}
