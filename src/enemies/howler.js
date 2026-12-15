import { Enemy } from './base.js';
import { bus } from '../core/events.js';

// ハウラー: 夜に立ち尽くして周囲を見回し、プレイヤーを視認すると叫んでチェイスを発生させる
export class Howler extends Enemy {
  constructor(scene) { super('howler', scene); this.screamT = 0; }
  spawn(x, y, z) { super.spawn(x, y, z); this.cd = 2; this.screamT = 0; }
  think(dt, ctx) {
    if (this.screamT > 0) {
      this.screamT -= dt; this.mesh.scale.setScalar(1 + Math.sin(this.phase * 40) * 0.04);
      const p = ctx.player; this.yaw = Math.atan2(p.x - this.x, p.z - this.z);
      return;
    }
    this.mesh.scale.setScalar(1);
    this.yaw += dt * 0.6; // 見回し
    this.sense(dt, ctx, this.cfg.sight, this.cfg.fov);
    if (this.sees && this.cd <= 0 && ctx.night && !ctx.inSafe) {
      this.cd = this.cfg.cd; this.screamT = 1.6;
      bus.emit('scream', { x: this.x, y: this.y, z: this.z });
    }
  }
}
