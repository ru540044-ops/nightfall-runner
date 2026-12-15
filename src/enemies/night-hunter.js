import { Enemy } from './base.js';

// ナイトハンター: 夜のみ。非常に速く、壁・段差を登り、崖も飛び降りて執拗に追う
export class NightHunter extends Enemy {
  constructor(scene) { super('hunter', scene); this.canClimb = true; this.ignoreLedge = true; this.heavy = true; }
  spawn(x, y, z) { super.spawn(x, y, z); this.state = 'chase'; this.leaveT = 0; }
  think(dt, ctx) {
    if (this.state === 'chase') this.chase(dt, ctx);
    else if (this.state === 'leaving') {
      // チェイス解除: 後退して消える
      this.leaveT += dt; this.walkTo(dt, this.x + (this.x - ctx.player.x), this.z + (this.z - ctx.player.z), this.cfg.walk, ctx);
      if (this.leaveT > ctx.despawnDelay) this.deactivate();
      if (ctx.chaseActive) this.state = 'chase';
    }
  }
}
