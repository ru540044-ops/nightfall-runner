// 建物・兵・旗・体力の棒・矢。毎フレーム作り直さず、置き直すだけ
import * as THREE from 'three';
import { pool, material, box, merge } from './geo.js';
import { models, honjinModel, soldierModel, bannerModel } from './models.js';
import { UNIT, FOE } from '../core/config.js';
import { CENTER } from '../world/map.js';
const C = { ashigaru: new THREE.Color('#2f6fd6'), yumi: new THREE.Color('#35a3a8'), foe: new THREE.Color('#c4342b'), foeBow: new THREE.Color('#d8702c'), boss: new THREE.Color('#e8b62f'), convoy: new THREE.Color('#9a7b4f'), worker: new THREE.Color('#e9dfc4'), good: new THREE.Color('#6ee06a'), bad: new THREE.Color('#ff5a4a') };

export function createActors(scene) {
  const builds = Object.fromEntries(Object.entries(models).map(([k, make]) => [k, pool(scene, make(), 400)]));
  const honjins = [0, 1, 2].map((l) => { const m = new THREE.Mesh(honjinModel(l), material); m.position.set(CENTER, 0, CENTER); m.visible = false; scene.add(m); return m; });
  const soldiers = pool(scene, soldierModel(), 1200), banners = pool(scene, bannerModel(), 120);
  const flat = new THREE.MeshBasicMaterial();
  const bars = pool(scene, new THREE.BoxGeometry(1, 0.07, 0.07), 260, flat);
  const arrows = pool(scene, merge([box(0.04, 0.04, 0.45, '#f3e7b5', 0, 0, 0)]), 40);
  const carts = pool(scene, merge([box(0.6, 0.3, 0.45, '#8a6238', 0, 0.3, 0), box(0.5, 0.22, 0.4, '#d9c48a', 0, 0.56, 0), box(0.1, 0.3, 0.6, '#2e241c', 0, 0.15, 0)]), 8);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe27a' }));
  ring.visible = false; scene.add(ring);
  const bar = (x, y, z, ratio, color, w) => { if (ratio < 0.999) bars.add(x, y, z, 0, Math.max(0.05, ratio) * w, 1, 1, color); };
  const squad = (o, men, tint, t, moving) => {
    const cols = Math.ceil(Math.sqrt(men)), gap = 0.34;
    for (let i = 0; i < men; i++) {
      const x = o.x + ((i % cols) - (cols - 1) / 2) * gap, z = o.z + (Math.floor(i / cols) - (cols - 1) / 2) * gap;
      soldiers.add(x, moving ? Math.abs(Math.sin(t * 9 + i)) * 0.05 : 0, z, 0, 1.5, 1.5, 1.5, tint);
    }
    banners.add(o.x, 0, o.z, 0, 1.3, 1.3, 1.3, tint);
  };
  return (s, t, selected) => {
    for (const p of [...Object.values(builds), soldiers, banners, bars, arrows, carts]) p.begin();
    for (const b of s.buildings) {
      if (b.type !== 'honjin') { builds[b.type].add(b.x, 0, b.z); if (Number.isFinite(b.maxHp)) bar(b.x, 1.2, b.z, b.hp / b.maxHp, C.good, 0.9); } else bar(b.x, s.level === 2 ? 4.8 : 2.5, b.z, b.hp / b.maxHp, C.good, 2.6);
    }
    honjins.forEach((m, l) => { m.visible = l === s.level; });
    for (const w of s.workers) if (w.mode !== 'idle') soldiers.add(w.x, 0, w.z, 0, 1.1, 1.1, 1.1, C.worker);
    for (const u of s.units) {
      squad(u, Math.ceil((u.hp / u.maxHp) * UNIT[u.kind].men), C[u.kind], t, u.cmd !== 'hold');
      bar(u.x, 1.95, u.z, u.hp / u.maxHp, C.good, 1.1);
    }
    for (const f of s.foes) {
      const men = Math.ceil(f.hp / FOE[f.kind].hp);
      if (f.kind === 'nidatai') { carts.add(f.x, 0, f.z, Math.PI / 2); squad(f, Math.min(men, 4), C.convoy, t, true); } else squad(f, men, f.general ? C.boss : f.kind === 'yumi' ? C.foeBow : C.foe, t, !f.wall && !f.target);
      bar(f.x, 1.95, f.z, f.hp / f.maxHp, C.bad, 1.1);
    }
    for (const a of s.shots) {
      const k = 1 - a.t / 0.25;
      arrows.add(a.x + (a.tx - a.x) * k, 0.9 - k * 0.5, a.z + (a.tz - a.z) * k, Math.atan2(a.tx - a.x, a.tz - a.z));
    }
    for (const p of [...Object.values(builds), soldiers, banners, bars, arrows, carts]) p.end();
    const u = s.units.find((v) => v.id === selected);
    ring.visible = !!u;
    if (u) ring.position.set(u.x, 0.06, u.z);
  };
}
