// 矢の雨・火・煙・土ぼこり・火花
import * as THREE from 'three';
const MAX_ARROW = 420, MAX_PUFF = 520;
function puffTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 34, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, k = 16 + ((i * 7) % 11), q = g.createRadialGradient(x, y, 0, x, y, k); q.addColorStop(0, 'rgba(255,255,255,.34)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
  const t = new THREE.CanvasTexture(c); return t;
}
export function createEffects(scene, ground, arrowGeometry, material) {
  const arrows = new THREE.InstancedMesh(arrowGeometry, material, MAX_ARROW);
  arrows.frustumCulled = false; arrows.count = 0; scene.add(arrows);
  const fly = [], seen = new WeakSet(), o = new THREE.Object3D(), to = new THREE.Vector3();
  // 煙と火は 1 回で描く。色に不透明度を掛けてあるので、火は足し算・煙は重ね塗りになる
  const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
  const spot = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PUFF * 4), 4), tone = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PUFF * 4), 4), turn = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PUFF), 1);
  g.setAttribute('aSpot', spot); g.setAttribute('aTone', tone); g.setAttribute('aTurn', turn);
  const puffMat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: puffTexture() } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec4 aSpot; attribute vec4 aTone; attribute float aTurn; varying vec2 vUv; varying vec4 vTone; void main() { vUv = uv; vTone = aTone; float c = cos(aTurn), s = sin(aTurn); vec4 p = viewMatrix * vec4(aSpot.xyz, 1.0); p.xy += mat2(c, s, -s, c) * position.xy * aSpot.w; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; varying vec4 vTone; void main() { float a = texture2D(uMap, vUv).a; gl_FragColor = vec4(vTone.rgb * a, a * vTone.a); }',
  });
  const puffs = new THREE.Mesh(g, puffMat); puffs.frustumCulled = false; puffs.renderOrder = 5; scene.add(puffs);
  const P = [];
  const add = (kind, x, y, z, size, life, vy = 0.3) => { if (P.length < MAX_PUFF) P.push({ kind, x, y, z, size, life, t: 0, vy, vx: (Math.random() - 0.5) * 0.12 + 0.07, vz: (Math.random() - 0.5) * 0.12, a: Math.random() * 6.28, w: (Math.random() - 0.5) * 0.8 }); };
  /** 1 秒に n 個くらい */
  const often = (n, dt) => Math.random() < n * dt;
  const COLOR = { smoke: (k) => { const a = 0.5 * Math.min(1, k * 6) * (1 - k); return [0.075 * a, 0.07 * a, 0.065 * a, a]; }, dust: (k) => { const a = 0.34 * Math.min(1, k * 5) * (1 - k); return [0.42 * a, 0.34 * a, 0.24 * a, a]; }, fire: (k) => { const a = Math.min(1, k * 8) * (1 - k) * 1.3; return [2.1 * a, (0.95 - k * 0.6) * a, 0.2 * (1 - k) * a, 0.12 * a]; }, spark: (k) => { const a = 1 - k; return [2.4 * a, 1.9 * a, 1.0 * a, 0]; } };
  const burn = (x, y, z, w, k, dt) => { if (often(16 * k, dt)) add('fire', x + (Math.random() - 0.5) * w, y + Math.random() * 0.15, z + (Math.random() - 0.5) * w, 0.24 + Math.random() * 0.2, 0.55 + Math.random() * 0.4, 0.7); if (often(6 * k, dt)) add('smoke', x + (Math.random() - 0.5) * w, y + 0.35, z + (Math.random() - 0.5) * w, 0.5 + Math.random() * 0.4, 3 + Math.random() * 1.5, 0.55); };
  return {
    arrows, puffs, add,
    burst(x, z, n = 26) { const y = ground.y(x, z); for (let i = 0; i < n; i++) add(i % 3 ? 'dust' : 'smoke', x + (Math.random() - 0.5) * 1.4, y + Math.random() * 0.5, z + (Math.random() - 0.5) * 1.4, 0.8 + Math.random() * 0.7, 1.6 + Math.random(), 0.25); },
    update(s, crowd, dt) {
      for (const a of s.shots) if (!seen.has(a)) {
        seen.add(a);
        for (let i = 0; i < Math.min(18, a.n) && fly.length < MAX_ARROW; i++) { const r = () => Math.random() - 0.5; fly.push({ x: a.x + r() * 0.9, y: ground.y(a.x, a.z) + a.h, z: a.z + r() * 0.7, X: a.tx + r() * 1.3, Z: a.tz + r() * 1.1, t: -Math.random() * 0.45, d: 0.55 + Math.hypot(a.tx - a.x, a.tz - a.z) * 0.075 }); }
      }
      let n = 0;
      for (let i = fly.length - 1; i >= 0; i--) {
        const f = fly[i]; f.t += dt;
        if (f.t < 0) continue;
        if (f.t > f.d + 3.5) { fly.splice(i, 1); continue; }
        const k = Math.min(1, f.t / f.d), Y = ground.y(f.X, f.Z), dist = Math.hypot(f.X - f.x, f.Z - f.z), arc = 0.35 + dist * 0.2, h = (q) => f.y + (Y - f.y) * q + arc * 4 * q * (1 - q);
        const q2 = Math.max(0.03, k), x = f.x + (f.X - f.x) * k, z = f.z + (f.Z - f.z) * k;
        o.position.set(x, h(k), z); to.set(f.x + (f.X - f.x) * (q2 + 0.02), h(k) + (h(Math.min(1, q2)) - h(q2 - 0.03)) * 0.67, f.z + (f.Z - f.z) * (q2 + 0.02)); to.x = x + (f.X - f.x) * 0.02; to.z = z + (f.Z - f.z) * 0.02;
        o.lookAt(to); o.updateMatrix(); arrows.setMatrixAt(n++, o.matrix);
      }
      arrows.count = n; arrows.instanceMatrix.needsUpdate = true;
      for (const b of s.buildings) { const r = b.hp / b.maxHp; if (r < 0.6) burn(b.x, (b.type === 'honjin' ? [0.7, 1, 2.6][s.level] : 0.4) + ground.y(b.x, b.z), b.z, b.type === 'honjin' ? 1.8 : 0.5, (0.7 - r) * (b.type === 'honjin' ? 3 : 1.4), dt); }
      if (s.camp) { burn(s.camp.x + 0.05, 0.06 + ground.y(s.camp.x, s.camp.z), s.camp.z + 0.1, 0.12, 0.9, dt); if (s.camp.hp < s.camp.maxHp * 0.6) burn(s.camp.x, 0.3, s.camp.z, 2, 2, dt); }
      if (s.level === 0) burn(s.buildings[0].x + 0.8, 0.1, s.buildings[0].z + 0.85, 0.1, 0.5, dt);
      for (const list of [s.units, s.foes]) for (const u of list) {
        const q = crowd.squads.get(u.id);
        if (!q || !q.n) continue;
        const i = Math.floor(Math.random() * q.n), y = ground.y(q.x[i], q.z[i]);
        if (q.speed > 0.4 && often(q.n * 0.35, dt)) add('dust', q.x[i], y + 0.06, q.z[i], 0.34 + Math.random() * 0.3, 1.1, 0.12);
        if (u.target && often(q.n * 0.28, dt)) { add('dust', q.x[i], y + 0.08, q.z[i], 0.45, 1, 0.15); if (Math.random() < 0.5) add('spark', q.x[i] + Math.sin(q.head) * 0.3, y + 0.32, q.z[i] + Math.cos(q.head) * 0.3, 0.1, 0.16, 0.2); }
        if (u.wall && often(3, dt)) add('dust', u.wall.x, y + 0.25, u.wall.z, 0.7, 1.1, 0.2);
      }
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t >= p.life) { P[i] = P.at(-1); P.pop(); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.w * dt; }
      P.forEach((p, i) => { const k = p.t / p.life, c = COLOR[p.kind](k); spot.setXYZW(i, p.x, p.y, p.z, p.size * (p.kind === 'fire' ? 1 - k * 0.5 : 0.6 + k * 1.3)); tone.setXYZW(i, c[0], c[1], c[2], c[3]); turn.setX(i, p.a); });
      g.instanceCount = P.length; spot.needsUpdate = tone.needsUpdate = turn.needsUpdate = true;
    },
  };
}
