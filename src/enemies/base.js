import { Mesh } from 'three';
import { ENEMIES } from '../config/enemies.js';
import { buildHumanoid, bodyMaterial, eyeGeometry, eyeMaterial } from './models.js';
import { canSee } from './senses.js';
import { bus } from '../core/events.js';

const geoCache = {};
const lerpAngle = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };

// 全敵共通: 移動（壁・段差・崖）、ノックバック、被弾、攻撃、死亡。AI は think() をサブクラスで実装
export class Enemy {
  constructor(type, scene) {
    this.type = type; this.cfg = ENEMIES[type]; this.radius = 0.35; this.h = 1.8 * this.cfg.scale;
    geoCache[type] ||= buildHumanoid(type);
    this.mesh = new Mesh(geoCache[type], bodyMaterial); this.mesh.rotation.order = 'YXZ';
    if (type === 'hunter' || type === 'howler' || type === 'boss') this.mesh.add(new Mesh(eyeGeometry, eyeMaterial));
    this.mesh.visible = false; scene.add(this.mesh);
    this.active = false; this.state = 'dead'; this.x = this.y = this.z = 0;
    this.canClimb = false; this.ignoreLedge = false; this.heavy = false; this.hunt = false; this.calm = 0;
  }
  spawn(x, y, z) {
    this.x = x; this.y = y; this.z = z; this.vy = 0; this.kx = this.kz = 0; this.yaw = Math.random() * 6.28;
    this.hp = this.cfg.hp; this.state = 'idle'; this.active = true; this.mesh.visible = true; this.deadT = 0;
    this.stagger = 0; this.cd = 0.5; this.senseT = Math.random() * 0.3; this.sees = false; this.lostT = 0;
    this.home = [x, z]; this.wanderT = 0; this.wdx = this.wdz = 0; this.target = null; this.climbing = null;
    this.phase = Math.random() * 6; this.mesh.rotation.set(0, 0, 0); this.attackT = 0; this.hunt = false;
    this.calm = 0; this.stuckT = 0; this.blockT = 0; this.sideT = 0; this.sideDir = Math.random() < 0.5 ? -1 : 1;
  }
  deactivate() { this.active = false; this.state = 'dead'; this.mesh.visible = false; }
  get alive() { return this.active && this.state !== 'dead' && this.state !== 'dying'; }

  hurt(dmg, dx, dz, knock, stagger) {
    if (!this.alive) return;
    this.hp -= dmg; const kn = this.heavy ? (this.type === 'boss' ? 0.15 : 0.5) : 1; this.kx = dx * knock * kn; this.kz = dz * knock * kn;
    this.stagger = Math.max(this.stagger, this.heavy ? stagger * (this.type === 'boss' ? 0.15 : 0.4) : stagger);
    if (this.state === 'idle') { this.state = 'chase'; }
    if (this.hp <= 0) { this.state = 'dying'; this.deadT = 0; bus.emit('enemy:killed', { type: this.type }); }
  }
  hear(n, ctx) {
    if (!this.alive || this.cfg.hearMul <= 0 || this.state === 'chase' || this.calm > 0) return;
    const d = Math.hypot(n.x - this.x, n.z - this.z);
    if (d < n.r * this.cfg.hearMul && Math.abs(n.y - this.y) < 25) { this.state = 'chase'; this.lostT = 0; }
  }

  // 水平移動 1 ステップ（軸分離）。壁・UV・崖を考慮。戻り値: 動けたか
  tryMove(sx, sz, ctx) {
    const c = ctx.collision, r = this.radius; let moved = false;
    for (const [ax, az] of [[sx, 0], [0, sz]]) {
      if (!ax && !az) continue;
      const nx = this.x + ax, nz = this.z + az;
      if (ctx.safezones.contains(nx, nz, this.y, 1)) continue;
      const wall = c.blockedBox(nx, this.y, nz, r, this.h, 0.45);
      if (wall) {
        if (this.canClimb && !this.climbing && ctx.player.y > this.y + 0.8 && wall.maxY - this.y < this.cfg.climbMax) this.climbing = wall;
        continue;
      }
      if (!this.ignoreLedge && c.groundY(nx, nz, r, this.y + 0.5) < this.y - 2.2) continue;
      this.x = nx; this.z = nz; moved = true;
    }
    return moved;
  }
  walkTo(dt, tx, tz, speed, ctx) {
    const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz);
    if (d < 0.05) return false;
    this.yaw = lerpAngle(this.yaw, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
    return this.tryMove(dx / d * speed * dt, dz / d * speed * dt, ctx);
  }
  wander(dt, ctx, speed) {
    this.wanderT -= dt;
    if (this.wanderT <= 0) {
      this.wanderT = 2 + Math.random() * 4;
      const a = Math.random() * 6.28, still = Math.random() < 0.35;
      this.wdx = still ? 0 : this.home[0] + Math.cos(a) * 6 - this.x; this.wdz = still ? 0 : this.home[1] + Math.sin(a) * 6 - this.z;
    }
    if (this.wdx || this.wdz) { if (!this.walkTo(dt, this.x + this.wdx, this.z + this.wdz, speed, ctx)) this.wanderT = 0; }
  }
  sense(dt, ctx, range, fov) {
    this.senseT -= dt; if (this.senseT > 0) return;
    if (this.calm > 0) { this.calm -= 0.2; this.sees = false; this.senseT = 0.2; return; } // 追うのを諦めた直後は索敵しない
    this.senseT = 0.2; this.sees = canSee(this, ctx, range, fov);
  }
  attack(dt, ctx) {
    const p = ctx.player, d = Math.hypot(p.x - this.x, p.z - this.z);
    if (d < this.cfg.reach && Math.abs(p.y - this.y) < 1.6 && this.cd <= 0 && this.cfg.dmg > 0) {
      this.cd = this.cfg.cd; this.attackT = 0.3; ctx.hitPlayer(this.cfg.dmg, this.x, this.z);
    }
  }
  // 追跡の 1 歩。障害物で詰まったら壁沿いに回り込み（視線が通ったら直進に戻る）、登れない高さの相手の真下で粘り続けたら諦めて徘徊に戻る
  pursue(dt, ctx) {
    const p = ctx.player, c = this.cfg, dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz) || 1;
    if (this.sideT > 0) {
      this.sideT -= dt;
      if (!ctx.collision.segmentBlocked(this.x, this.y + 1, this.z, p.x, p.y + 1, p.z)) this.sideT = 0; // 視線が通った
      else {
        const sx = -dz / d * this.sideDir, sz = dx / d * this.sideDir; // 壁沿い + 少しだけ相手側へ
        if (!this.walkTo(dt, this.x + sx * 3 + dx / d, this.z + sz * 3 + dz / d, c.chase, ctx)) { this.sideDir = -this.sideDir; this.sideT = Math.max(this.sideT, 1); }
        return;
      }
    }
    const moved = this.walkTo(dt, p.x, p.z, c.chase, ctx);
    this.stuckT = moved ? Math.max(0, this.stuckT - dt) : this.stuckT + dt;
    if (this.stuckT > 0.35) { this.sideT = 4; this.stuckT = 0; }
    const unreachable = !this.canClimb && !this.hunt && Math.abs(p.y - this.y) > 3 && d < 14;
    this.blockT = unreachable ? this.blockT + dt : 0;
    if (this.blockT > 3.5) { this.state = 'idle'; this.calm = 12; this.blockT = 0; this.home = [this.x, this.z]; }
  }
  chase(dt, ctx) {
    const p = ctx.player, c = this.cfg;
    this.sense(dt, ctx, c.sight, c.fov);
    this.lostT = this.sees || this.sideT > 0 ? 0 : this.lostT + dt;
    const far = Math.hypot(p.x - this.x, p.z - this.z) > c.lose;
    if (!this.heavy && !this.hunt && (far || this.lostT > 6)) { this.state = 'idle'; return; }
    if (this.type === 'hunter' && !ctx.chaseActive) { this.state = 'leaving'; return; }
    if (Math.hypot(p.x - this.x, p.z - this.z) > c.reach * 0.8) this.pursue(dt, ctx);
    this.attack(dt, ctx);
  }

  update(dt, ctx) {
    this.phase += dt;
    if (this.state === 'dying') { this.deadT += dt; if (this.deadT > 3) this.deactivate(); this.mesh.rotation.x = -Math.min(1, this.deadT * 2.5) * 1.5; this.mesh.position.set(this.x, this.y, this.z); return; }
    this.cd -= dt; this.attackT -= dt;
    if (Math.abs(this.kx) + Math.abs(this.kz) > 0.2) { this.tryMove(this.kx * dt, this.kz * dt, ctx); const k = Math.exp(-6 * dt); this.kx *= k; this.kz *= k; }
    if (this.stagger > 0) this.stagger -= dt; else this.think(dt, ctx);
    // 縦方向: 壁登り or 重力
    if (this.climbing) {
      this.y += this.cfg.climb * dt;
      if (this.y >= this.climbing.maxY) { this.y = this.climbing.maxY + 0.01; const dx = ctx.player.x - this.x, dz = ctx.player.z - this.z, d = Math.hypot(dx, dz) || 1; this.x += dx / d * 0.7; this.z += dz / d * 0.7; this.climbing = null; }
    } else {
      this.vy = Math.max(-30, this.vy - 25 * dt);
      const gy = ctx.collision.groundY(this.x, this.z, this.radius, this.y + 0.5), ny = this.y + this.vy * dt;
      if (ny <= gy) { this.y = gy; this.vy = 0; } else this.y = ny;
    }
    const m = this.mesh, run = this.state === 'chase' ? 1 : 0.4;
    m.position.set(this.x, this.y + Math.abs(Math.sin(this.phase * 8 * run)) * 0.05 * run, this.z);
    m.rotation.set(this.stagger > 0 ? -0.35 : this.attackT > 0 ? 0.3 : 0.12 * run, this.yaw, Math.sin(this.phase * 6 * run) * 0.08);
  }
  think() {}
}
