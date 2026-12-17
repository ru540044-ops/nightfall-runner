// 2D グリッド描画とタップ/パン/ピンチ操作。DOM は canvas だけ（描画は変更時のみ）
const COLORS = { roof: [88, 97, 107], obstacle: [138, 106, 60], uv: '#a855ff', spawn: '#ff4d4d', item: '#ffc83d', start: '#4cd964' };
const ITEM_COL = { screw: '#ffc83d', bandage: '#f4f4f4', medkit: '#4cd964', uvcell: '#b06cff' };

export function createView(canvas, model, { onTap, onCursor } = {}) {
  const ctx = canvas.getContext('2d');
  const v = { cx: 0, cz: -8, scale: 16, w: 0, h: 0, dpr: 1, dirty: true, hover: null };
  const sx = (x) => v.w / 2 + (x - v.cx) * v.scale, sz = (z) => v.h / 2 + (z - v.cz) * v.scale;
  const wx = (px) => v.cx + (px - v.w / 2) / v.scale, wz = (py) => v.cz + (py - v.h / 2) / v.scale;
  const need = () => { v.dirty = true; };
  function resize() {
    v.dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = canvas.getBoundingClientRect(); v.w = r.width; v.h = r.height;
    canvas.width = Math.round(v.w * v.dpr); canvas.height = Math.round(v.h * v.dpr); need();
  }
  function grid() {
    const step = v.scale >= 24 ? 1 : v.scale >= 10 ? 5 : 10;
    ctx.lineWidth = 1;
    for (let x = Math.floor(wx(0) / step) * step; sx(x) < v.w; x += step) { ctx.strokeStyle = x === 0 ? '#3a4a5c' : x % (step * 5) === 0 ? '#27323f' : '#1b232d'; ctx.beginPath(); ctx.moveTo(sx(x), 0); ctx.lineTo(sx(x), v.h); ctx.stroke(); }
    for (let z = Math.floor(wz(0) / step) * step; sz(z) < v.h; z += step) { ctx.strokeStyle = z === 0 ? '#3a4a5c' : z % (step * 5) === 0 ? '#27323f' : '#1b232d'; ctx.beginPath(); ctx.moveTo(0, sz(z)); ctx.lineTo(v.w, sz(z)); ctx.stroke(); }
  }
  const shade = (c, top) => { const t = Math.min(1, Math.max(0, (top + 5) / 45)); return `rgb(${c.map((k) => Math.round(k * (0.7 + t * 0.9))).join(',')})`; };
  function dot(x, z, col, rad = 7) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sx(x), sz(z), rad, 0, 6.2832); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.stroke(); }
  function draw() {
    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); ctx.fillStyle = '#0d1218'; ctx.fillRect(0, 0, v.w, v.h); grid();
    const m = model.map, labels = v.scale >= 18;
    ctx.font = '11px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const kind of ['roof', 'obstacle']) for (const b of m.blocks) {
      if (b.kind !== kind) continue;
      const x = sx(b.x - b.w / 2), z = sz(b.z - b.d / 2), w = b.w * v.scale, d = b.d * v.scale;
      ctx.fillStyle = shade(COLORS[kind], b.top); ctx.fillRect(x, z, w, d);
      ctx.strokeStyle = kind === 'roof' ? '#9fb3c8' : '#e0b36a'; ctx.lineWidth = 1.5; ctx.strokeRect(x, z, w, d);
      if (labels) { ctx.fillStyle = '#fff'; ctx.fillText(`${b.top}m`, sx(b.x), sz(b.z)); }
    }
    for (const u of m.uv) { ctx.fillStyle = 'rgba(168,85,255,.25)'; ctx.strokeStyle = COLORS.uv; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx(u.x), sz(u.z), u.r * v.scale, 0, 6.2832); ctx.fill(); ctx.stroke(); dot(u.x, u.z, COLORS.uv, 4); }
    for (const s of m.spawns) { dot(s.x, s.z, COLORS.spawn); ctx.fillStyle = '#fff'; ctx.fillText(s.type[0].toUpperCase(), sx(s.x), sz(s.z)); }
    for (const i of m.items) { ctx.fillStyle = ITEM_COL[i.type] || COLORS.item; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.rect(sx(i.x) - 5, sz(i.z) - 5, 10, 10); ctx.fill(); ctx.stroke(); }
    dot(0, 6, COLORS.start, 9); ctx.fillStyle = '#04200c'; ctx.fillText('S', sx(0), sz(6));
    if (v.hover) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(sx(v.hover.x), sz(v.hover.z), 5, 0, 6.2832); ctx.stroke(); }
  }
  // ---- 入力: 1 本指タップ=配置 / 1 本指ドラッグ=パン / 2 本指=パン+ピンチ ----
  const ptr = new Map(); let moved = false, start = null, pinch = null;
  const local = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const dist2 = () => { const [a, b] = [...ptr.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const mid = () => { const [a, b] = [...ptr.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  const zoom = (k, px, py) => { const bx = wx(px), bz = wz(py); v.scale = Math.min(60, Math.max(4, v.scale * k)); v.cx = bx - (px - v.w / 2) / v.scale; v.cz = bz - (py - v.h / 2) / v.scale; need(); };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture?.(e.pointerId); ptr.set(e.pointerId, local(e)); if (ptr.size === 1) { moved = false; start = local(e); } else { moved = true; pinch = { d: dist2(), m: mid() }; } e.preventDefault(); });
  canvas.addEventListener('pointermove', (e) => {
    const p = local(e); const prev = ptr.get(e.pointerId);
    onCursor && onCursor(wx(p.x), wz(p.y));
    if (!prev) { v.hover = { x: wx(p.x), z: wz(p.y) }; need(); return; }
    ptr.set(e.pointerId, p);
    if (ptr.size === 1) {
      if (!moved && Math.hypot(p.x - start.x, p.y - start.y) < 8) return;
      moved = true; v.cx -= (p.x - prev.x) / v.scale; v.cz -= (p.y - prev.y) / v.scale; need();
    } else if (ptr.size === 2 && pinch) {
      const d = dist2(), m = mid(); v.cx -= (m.x - pinch.m.x) / v.scale; v.cz -= (m.y - pinch.m.y) / v.scale;
      zoom(d / pinch.d, m.x, m.y); pinch = { d, m };
    }
    e.preventDefault();
  });
  const up = (e) => {
    const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (ptr.size < 2) pinch = null;
    if (p && !moved && e.type === 'pointerup' && ptr.size === 0) { const q = local(e); v.hover = null; onTap && onTap(wx(q.x), wz(q.y)); need(); }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { const p = local(e); zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, p.x, p.y); e.preventDefault(); }, { passive: false });
  window.addEventListener('resize', resize); window.addEventListener('orientationchange', resize);
  (function loop() { if (v.dirty) { v.dirty = false; draw(); } requestAnimationFrame(loop); })();
  resize();
  return { need, resize, zoom: (k) => zoom(k, v.w / 2, v.h / 2), center: (x, z) => { v.cx = x; v.cz = z; need(); }, get scale() { return v.scale; } };
}
