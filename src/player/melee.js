import { Group, Mesh, CylinderGeometry, BoxGeometry, MeshBasicMaterial } from 'three';
import { MELEE, STAMINA } from '../config/player.js';
import { input } from '../input/input-state.js';
import { bus } from '../core/events.js';
import { game } from '../core/state.js';

// 鉄パイプ攻撃とキック。ビューモデルはカメラに追従する簡易ジオメトリ
export function createMelee(camera, getEnemies) {
  const vm = new Group();
  const pipe = new Mesh(new CylinderGeometry(0.028, 0.028, 0.95, 6), new MeshBasicMaterial({ color: 0x5d6368 }));
  const grip = new Mesh(new CylinderGeometry(0.032, 0.032, 0.25, 6), new MeshBasicMaterial({ color: 0x2a1e18 }));
  grip.position.y = -0.35; pipe.add(grip);
  const boot = new Mesh(new BoxGeometry(0.22, 0.14, 0.5), new MeshBasicMaterial({ color: 0x222226 }));
  vm.add(pipe, boot); camera.add(vm);
  boot.visible = false;
  let act = null; // {kind, t, hit}

  function strike(p, cfg) {
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    for (const e of getEnemies()) {
      const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz);
      if (d > cfg.range || Math.abs(e.y - p.y) > 2.2) continue;
      if (d > 0.01 && (dx * fx + dz * fz) / d < cfg.cone) continue;
      e.hurt(cfg.dmg * game.perks.meleeDmg, fx, fz, cfg.knock, cfg.stagger);
      bus.emit('hit', { kind: act.kind });
    }
  }
  function start(kind, p, stamina) {
    if (act || stamina.value <= 0) return;
    const cfg = MELEE[kind]; stamina.spend(kind === 'pipe' ? STAMINA.attack : STAMINA.kick);
    act = { kind, t: 0, hit: false, cfg };
    bus.emit(kind === 'pipe' ? 'attack' : 'kick', {}); bus.emit('noise', { x: p.x, y: p.y, z: p.z, r: cfg.noise });
  }
  return {
    update(dt, p, stamina) {
      if (input.take('attack')) start('pipe', p, stamina);
      if (input.take('kick')) start('kick', p, stamina);
      if (act) {
        act.t += dt;
        if (!act.hit && act.t >= act.cfg.hitAt) { act.hit = true; strike(p, act.cfg); }
        if (act.t >= act.cfg.time) act = null;
      }
      const k = act ? act.t / act.cfg.time : 0, s = Math.sin(k * Math.PI);
      const isPipe = !act || act.kind === 'pipe';
      pipe.visible = isPipe; boot.visible = !isPipe;
      // 待機: 右下に構える / 攻撃: 右上から左下へ振り下ろす
      pipe.position.set(0.3 - s * 0.45, -0.28 + s * 0.05, -0.55 - s * 0.1);
      pipe.rotation.set(-0.5 - s * 0.9, 0, 0.35 + (act ? (0.5 - k) * 2.2 : 0));
      boot.position.set(0.12, -0.62 + s * 0.4, -0.2 - s * 0.55); boot.rotation.set(-s * 0.6, 0, 0);
    },
    get busy() { return !!act; },
  };
}
