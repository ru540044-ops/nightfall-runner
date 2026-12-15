// 静的 AABB 衝突。座標は足元中心 (x,y,z) + 半径 r + 高さ h
const EPS = 0.001;
export class Collision {
  constructor() { this.boxes = []; }
  add(minX, minY, minZ, maxX, maxY, maxZ) {
    const b = { minX, minY, minZ, maxX, maxY, maxZ };
    this.boxes.push(b);
    return b;
  }
  // 重なり判定（辺接触は重ならない）
  overlaps(x, y, z, r, h) {
    for (const b of this.boxes) {
      if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ && y + h > b.minY && y < b.maxY) return b;
    }
    return null;
  }
  // 敵用: 足元から step 以上の高さにある壁
  blockedBox(x, y, z, r, h, step) { return this.overlaps(x, y + step, z, r, h - step); }
  // 敵用: 足元 (yMax 以下) の最も高い天面
  groundY(x, z, r, yMax) {
    let g = 0;
    for (const b of this.boxes) {
      if (b.maxY <= yMax && b.maxY > g && x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) g = b.maxY;
    }
    return g;
  }
  // プレイヤー移動（軸分離）。p: {x,y,z,vx,vy,vz}。戻り値 {ground, wall}
  move(p, dt, r, h) {
    const res = { ground: false, wall: false };
    const steps = Math.min(4, Math.ceil(dt * 90));
    const d = dt / steps;
    for (let i = 0; i < steps; i++) {
      p.x += p.vx * d;
      let b = this.overlaps(p.x, p.y, p.z, r, h);
      if (b) {
        if (b.maxY - p.y <= 0.36 && p.vy <= 0 && !this.overlaps(p.x, b.maxY + 0.01, p.z, r, h)) p.y = b.maxY + EPS;
        else { p.x = p.vx > 0 ? b.minX - r - EPS : b.maxX + r + EPS; p.vx = 0; res.wall = true; }
      }
      p.z += p.vz * d;
      b = this.overlaps(p.x, p.y, p.z, r, h);
      if (b) {
        if (b.maxY - p.y <= 0.36 && p.vy <= 0 && !this.overlaps(p.x, b.maxY + 0.01, p.z, r, h)) p.y = b.maxY + EPS;
        else { p.z = p.vz > 0 ? b.minZ - r - EPS : b.maxZ + r + EPS; p.vz = 0; res.wall = true; }
      }
      p.y += p.vy * d;
      b = this.overlaps(p.x, p.y, p.z, r, h);
      if (b) {
        if (p.vy <= 0) { p.y = b.maxY + EPS; res.ground = true; } else p.y = b.minY - h - EPS;
        p.vy = 0;
      }
      if (p.y <= 0) { p.y = 0; if (p.vy < 0) p.vy = 0; res.ground = true; }
    }
    // 接地判定の安定化: 足元すぐ下に天面があれば接地
    if (!res.ground && p.vy <= 0 && this.overlaps(p.x, p.y - 0.04, p.z, r, 0.04)) res.ground = true;
    return res;
  }
  // 線分が箱に遮られるか（視線判定）
  segmentBlocked(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    for (const b of this.boxes) {
      let t0 = 0, t1 = 1;
      for (let i = 0; i < 3; i++) {
        const o = i === 0 ? ax : i === 1 ? ay : az, d = i === 0 ? dx : i === 1 ? dy : dz;
        const lo = i === 0 ? b.minX : i === 1 ? b.minY : b.minZ, hi = i === 0 ? b.maxX : i === 1 ? b.maxY : b.maxZ;
        if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { t0 = 2; break; } continue; }
        let ta = (lo - o) / d, tb = (hi - o) / d;
        if (ta > tb) { const t = ta; ta = tb; tb = t; }
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
        if (t0 > t1) break;
      }
      if (t0 <= t1) return true;
    }
    return false;
  }
}
