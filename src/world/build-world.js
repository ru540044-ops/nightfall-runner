import { Mesh, PlaneGeometry, MeshLambertMaterial, AddOperation } from 'three';
import { RAIN } from '../config/atmosphere.js';
import { FacadeBuilder, kindFor } from './facade-builder.js';
import { getGroundTexture } from '../gfx/tex/ground-tex.js';
import { TIERS } from '../gfx/quality.js';
import { SolidBuilder } from './solid-builder.js';
import { Collision } from './collision.js';
import { reservedXZ } from './story-layout.js';
import { signPlacements, createNeonSigns } from '../gfx/lights/neon-signs.js';
import { createSpills } from '../gfx/lights/neon-spill.js';
import { BUILDINGS, BRIDGES, FIRE_ESCAPES, CARS, DUMPSTERS, BOUNDS, START, ZONES, BATTERIES } from './layout.js';

function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const CONCRETE = [0x4a4d4f, 0x55585a, 0x3f4244, 0x4f4a46];
const PROPS = [[2.2, 1.2, 1.6, 0x6a6e70], [1.5, 1.5, 1.5, 0x6b5a3f], [2.4, 3, 2.4, 0x4a3a30], [1, 2.6, 1, 0x35393b], [3.4, 1.0, 1.2, 0x5b6063]];

// 建物・屋上小物・橋・非常階段・車を生成し、衝突と描画メッシュを返す
export function buildWorld(scene, tier = TIERS.mid) {
  const col = new Collision(), s = new SolidBuilder(col), fb = new FacadeBuilder(col), rand = rng(7);
  const reserved = [[START.x, START.z], ...ZONES.map((z) => [z.x, z.z]), ...BATTERIES.map((b) => [b[0], b[2]]), ...reservedXZ()];
  BUILDINGS.forEach((b, i) => {
    fb.add(b, kindFor(i), s, CONCRETE[i % 4]);
    if (b.z < -19) fb.addShopFront(b, true); else if (b.z > 1) fb.addShopFront(b, false); // 路地(z -19..1)に面した側
    const n = 4;
    for (let k = 0; k < n; k++) {
      const [w, h, d, c] = PROPS[Math.floor(rand() * PROPS.length)];
      const px = b.x + (rand() - 0.5) * (b.w - 6), pz = b.z + (rand() - 0.5) * (b.d - 6);
      if (reserved.some(([rx, rz]) => Math.hypot(rx - px, rz - pz) < 3.5)) continue;
      if (BRIDGES.some((br) => Math.abs(br.x - px) < 3.5)) continue;
      s.boxC(px, b.h, pz, w, h, d, c);
    }
  });
  for (const br of BRIDGES) s.box(br.x - br.w / 2, br.y - 0.4, br.z0 - 0.5, br.x + br.w / 2, br.y, br.z1 + 0.5, 0x5a5348);
  for (const fe of FIRE_ESCAPES) {
    const b = BUILDINGS[fe.b], dir = fe.face === 's' ? 1 : -1, wall = fe.face === 's' ? b.z + b.d / 2 : b.z - b.d / 2;
    for (let i = 0, y = 1.6; y < b.h - 0.5; i++, y += 2.4) {
      const x0 = fe.x + (i % 2) * 2.5, z0 = dir > 0 ? wall : wall - 1.8;
      s.box(x0, y - 0.4, z0, x0 + 2.5, y, z0 + 1.8, 0x6b3b2a);
    }
  }
  for (const [x, z, w, d, h] of CARS) { s.boxC(x, 0, z, w, h, d, 0x3d4a58); s.boxC(x, h, z, w * 0.5 > d ? w * 0.5 : w, 0.6, d * 0.9, 0x242b33, false); }
  for (const [x, z] of DUMPSTERS) s.boxC(x, 0, z, 2.4, 1.5, 1.2, 0x2f4a38);
  // 範囲外の壁（見えない）
  const { x0, x1, z0, z1 } = BOUNDS;
  col.add(x0 - 2, 0, z0, x0, 80, z1); col.add(x1, 0, z0, x1 + 2, 80, z1);
  col.add(x0, 0, z0 - 2, x1, 80, z0); col.add(x0, 0, z1, x1, 80, z1 + 2);
  const solids = s.build();
  const gt = getGroundTexture(tier); gt.repeat.set((x1 - x0) / 16, (z1 - z0) / 16);
  const groundMat = new MeshLambertMaterial({ map: gt, combine: AddOperation, reflectivity: 0 });
  const ground = new Mesh(new PlaneGeometry(x1 - x0, z1 - z0), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const facades = fb.build(tier);
  const roofs = fb.buildRoofs();
  scene.add(solids, ground, roofs, ...facades);
  const signs = signPlacements(BUILDINGS, 5, reserved, FIRE_ESCAPES), neon = createNeonSigns(scene, signs), spills = createSpills(scene, signs);
  // 反射（環境マップ）と濡れ: 路面だけ。夜に反射が強まり、雨で更に強く暗くなる
  const setEnv = (tex) => { groundMat.envMap = tex; groundMat.needsUpdate = true; };
  const setWet = (wet, nf) => { groundMat.reflectivity = groundMat.envMap ? (RAIN.baseReflect * (0.4 + 0.6 * nf) + RAIN.wetReflect * wet * nf) : 0; groundMat.color.setScalar(1 - 0.4 * wet); };
  // 写真の質感（P1）。map の差し替えのみで、材質の再生成はしない（屋根は map の有無が変わるので一度だけ再コンパイル）
  const photo = {
    fb,
    setGround(tex, tile) { groundMat.map = tex || gt; (tex || gt).repeat.set((x1 - x0) / (tex ? tile : 16), (z1 - z0) / (tex ? tile : 16)); },
    setRoof(tex) { roofs.material.map = tex; roofs.material.color.setScalar(tex ? 2.1 : 1); roofs.material.needsUpdate = true; },
  };
  return { collision: col, photo, setEnv, setWet, setWindowGlow: (nf) => { fb.setGlow(nf); neon.setGlow(nf); spills.setGlow(nf); } };
}
