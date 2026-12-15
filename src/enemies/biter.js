import { Enemy } from './base.js';

// バイター: 昼は徘徊、視界に入るとゆっくり追尾
export class Biter extends Enemy {
  constructor(scene) { super('biter', scene); }
  think(dt, ctx) {
    if (this.state === 'idle') {
      this.wander(dt, ctx, this.cfg.walk);
      this.sense(dt, ctx, this.cfg.sight * (ctx.night ? 0.8 : 1), this.cfg.fov);
      if (this.sees) { this.state = 'chase'; this.lostT = 0; }
    } else if (this.state === 'chase') this.chase(dt, ctx);
  }
}
