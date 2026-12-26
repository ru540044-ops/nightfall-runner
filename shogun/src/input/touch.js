// 1 本指でなぞる = 地図を動かす / 2 本指 = 拡大縮小 / ちょんと触る = タップ
export function bindTouch(canvas, stage, onTap) {
  const points = new Map();
  let moved = 0, many = false, pinch = 0, twist = 0;
  const gap = () => { const [a, b] = [...points.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const tilt = () => { const [a, b] = [...points.values()]; return Math.atan2(b.y - a.y, b.x - a.x); };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture?.(e.pointerId);
    if (!points.size) { moved = 0; many = false; }
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (points.size === 2) { many = true; pinch = gap(); twist = tilt(); }
    stage.stopFly();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = points.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    moved += Math.hypot(dx, dy);
    if (points.size === 1 && moved > 10) {
      const a = stage.pick(p.x, p.y), b = stage.pick(e.clientX, e.clientY);
      if (a && b) { stage.view.x += a.x - b.x; stage.view.z += a.z - b.z; }
    }
    p.x = e.clientX; p.y = e.clientY;
    if (points.size === 2) { const g = gap(); if (g > 0) stage.view.dist *= pinch / g; pinch = g; const a = tilt(); let d = a - twist; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; stage.view.yaw += d; twist = a; }
  });
  const up = (e) => {
    if (!points.delete(e.pointerId)) return;
    if (!points.size && !many && moved <= 10 && e.type === 'pointerup') { const at = stage.pick(e.clientX, e.clientY); if (at) onTap(at); }
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); stage.view.dist *= e.deltaY > 0 ? 1.1 : 0.9; }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
}
