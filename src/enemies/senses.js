// 視覚: 距離 + 視野角(cos) + 遮蔽なし。fov=-1 なら全方位
export function canSee(e, ctx, range, fovCos) {
  const p = ctx.player, dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
  if (d > range || Math.abs(p.y - e.y) > 30) return false;
  if (fovCos > -1 && d > 0.5 && (dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw)) / d < fovCos) return false;
  const ey = ctx.eye[1];
  return !ctx.collision.segmentBlocked(e.x, e.y + 1.6, e.z, p.x, ey, p.z);
}
