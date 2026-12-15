import { Mesh, BoxGeometry, MeshLambertMaterial } from 'three';
import { bus } from '../core/events.js';
import { ROUTES } from '../world/story-layout.js';

const SPEED = 2.8, FOLLOW_R = 9, FEAR_R = 7, MAX_HP = 100, RESPAWN = 3;
// 護衛 NPC（ミラ）: プレイヤーが近い間だけルートを進み、近くに追跡中の敵がいると立ち止まる。敵に触れられると HP が減る。
// 倒されると少し待って最初からやり直し。終点に着いたら arrived=true（objective-types.js の escort が参照）
export function createEscort({ scene, collision, player, spawner }) {
  const geo = new BoxGeometry(0.6, 1.7, 0.6); geo.translate(0, 0.85, 0);
  const mesh = new Mesh(geo, new MeshLambertMaterial({ color: 0x6ec6ff })); mesh.visible = false; scene.add(mesh);
  let run = null; // { objective, route, ambush, idx, x,y,z, hp, deadT, arrived }

  function place(r) { const [x, y, z] = r.route[r.idx]; r.x = x; r.y = y; r.z = z; r.hp = MAX_HP; r.deadT = 0; }
  bus.on('story:spawn', (d) => {
    if (d.kind === 'escort') {
      run = { objective: d.objective, route: ROUTES[d.route], ambush: d.ambush || {}, idx: 0, arrived: false }; place(run); mesh.visible = true;
    } else if (d.kind === 'clear' && run && d.objective === run.objective) { run = null; mesh.visible = false; bus.emit('escort:hp', { show: false }); }
  });
  function label(r) { return `${r.idx}/${r.route.length - 1}  HP ${Math.ceil(r.hp)}`; }

  return {
    get ctx() { return run ? { arrived: run.arrived, label: label(run), x: run.x, z: run.z } : null; },
    update(dt) {
      const r = run; if (!r) return;
      const p = player.p;
      if (r.hp <= 0) {
        r.deadT += dt; mesh.rotation.z = Math.min(1.4, r.deadT * 3);
        if (r.deadT > RESPAWN) { r.idx = 0; place(r); mesh.rotation.z = 0; bus.emit('story:radio', { key: 'escort.retry' }); }
        return;
      }
      const near = Math.hypot(p.x - r.x, p.z - r.z), enemies = spawner.alive();
      let threatened = false;
      for (const e of enemies) {
        const d = Math.hypot(e.x - r.x, e.z - r.z);
        if (Math.abs(e.y - r.y) > 2) continue;
        if (d < e.cfg.reach + 0.4) { r.hp -= e.cfg.dmg * 0.6 * dt; } // 触れた敵は絶えず削る
        if (e.state === 'chase' && d < FEAR_R) threatened = true;
      }
      if (r.hp <= 0) { bus.emit('story:radio', { key: 'escort.down' }); }
      const next = r.route[r.idx + 1];
      if (next && near < FOLLOW_R && !threatened) {
        const dx = next[0] - r.x, dz = next[2] - r.z, d = Math.hypot(dx, dz), step = Math.min(d, SPEED * dt);
        r.x += dx / d * step; r.z += dz / d * step;
        r.y = collision.groundY(r.x, r.z, 0.35, r.y + 0.6);
        if (step >= d - 1e-4) {
          r.idx++; const a = r.ambush[r.idx];
          if (a) { bus.emit('story:spawn', { kind: 'wave', center: [r.x, r.y, r.z], ...a }); bus.emit('story:radio', { key: 'escort.ambush' }); }
          if (r.idx >= r.route.length - 1) { r.arrived = true; bus.emit('story:radio', { key: 'escort.done' }); }
        }
      }
      mesh.position.set(r.x, r.y, r.z); mesh.rotation.y = Math.atan2(p.x - r.x, p.z - r.z);
      bus.emit('escort:hp', { show: true, hp: r.hp, max: MAX_HP });
    },
  };
}
