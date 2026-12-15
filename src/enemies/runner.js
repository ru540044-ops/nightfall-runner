import { Enemy } from './base.js';

// ランナー: 音(ダッシュ・攻撃・着地)または視界に反応して全力で追う
export class Runner extends Enemy {
  constructor(scene) { super('runner', scene); }
  think(dt, ctx) {
    if (this.state === 'idle') {
      this.wander(dt, ctx, this.cfg.walk);
      this.sense(dt, ctx, this.cfg.sight, this.cfg.fov - 0.5);
      if (this.sees) { this.state = 'chase'; this.lostT = 0; }
    } else if (this.state === 'chase') this.chase(dt, ctx);
  }
}
