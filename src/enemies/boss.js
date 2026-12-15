import { NightHunter } from './night-hunter.js';
import { ENEMIES } from '../config/enemies.js';
import { bus } from '../core/events.js';

// ボス（アルファ・ハンター）: 巨大化したハンター。昼夜に関係なく追跡し続け、怯みにくい。HP は bus 'boss:hp' で HUD へ
export class Boss extends NightHunter {
  constructor(scene) {
    super(scene); this.type = 'boss'; this.cfg = ENEMIES.boss; this.radius = 0.5; this.h = 1.8 * 1.4; this.mesh.scale.setScalar(1.4);
  }
  spawn(x, y, z) { super.spawn(x, y, z); this.hp = this.cfg.hp; this.hunt = true; this.state = 'chase'; this.emitHp(); }
  hurt(dmg, dx, dz, knock, stagger) { super.hurt(dmg, dx, dz, knock, stagger); this.emitHp(); }
  deactivate() { super.deactivate(); bus.emit('boss:hp', { hp: 0, max: this.cfg.hp, show: false }); }
  emitHp() { bus.emit('boss:hp', { hp: Math.max(0, this.hp), max: this.cfg.hp, show: this.alive }); }
}
